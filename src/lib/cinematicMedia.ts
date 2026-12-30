import type { AudioMeasurements, DirectorMedia, VisualSample } from "@/lib/cinematicDirector";

export const DIRECTOR_LIMITS = { files: 12, photo: 20 * 1024 * 1024, video: 150 * 1024 * 1024, audio: 30 * 1024 * 1024, total: 400 * 1024 * 1024 } as const;

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function formatMediaTime(seconds: number | null) {
  if (seconds == null || !Number.isFinite(seconds)) return "Duration unavailable";
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${(seconds % 60).toFixed(1).padStart(4, "0")}`;
}

export function mediaOrientation(width: number | null, height: number | null) {
  if (!width || !height) return "Orientation unavailable";
  return width > height ? "Landscape" : height > width ? "Portrait" : "Square";
}

export function validateDirectorFile(file: File, currentCount: number, currentBytes: number) {
  if (currentCount >= DIRECTOR_LIMITS.files) return `Use at most ${DIRECTOR_LIMITS.files} files in one Director workspace.`;
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const kind = file.type.startsWith("image/") || ["jpg", "jpeg", "png", "webp"].includes(extension) ? "photo"
    : file.type.startsWith("video/") || ["mp4", "webm", "mov"].includes(extension) ? "video"
      : file.type.startsWith("audio/") || ["mp3", "wav", "m4a", "aac", "ogg"].includes(extension) ? "audio" : null;
  if (!kind) return `${file.name}: choose a JPEG, PNG, WebP, MP4, WebM, MOV, MP3, WAV, M4A, AAC or OGG file.`;
  if (kind === "photo" && !/^(image\/(jpeg|png|webp)|)$/.test(file.type) && !["jpg", "jpeg", "png", "webp"].includes(extension)) return `${file.name}: this photo format is not supported.`;
  if (file.size > DIRECTOR_LIMITS[kind]) return `${file.name}: ${kind} files must be ${formatBytes(DIRECTOR_LIMITS[kind])} or smaller.`;
  if (currentBytes + file.size > DIRECTOR_LIMITS.total) return `The combined local selection must stay below ${formatBytes(DIRECTOR_LIMITS.total)}.`;
  if (file.size === 0) return `${file.name}: this file is empty.`;
  return null;
}

function abortError() { return new DOMException("Media reading cancelled.", "AbortError"); }
function throwIfAborted(signal?: AbortSignal) { if (signal?.aborted) throw abortError(); }

function canvasSample(source: CanvasImageSource, width: number, height: number) {
  const scale = Math.min(1, 960 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot prepare image samples.");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.76);
}

function once(target: EventTarget, name: string, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const failed = () => { cleanup(); reject(new Error("The browser could not decode this media. Try a standard H.264 MP4, AAC/MP3 audio, JPEG, PNG or WebP file.")); };
    const aborted = () => { cleanup(); reject(abortError()); };
    const cleanup = () => { target.removeEventListener(name, done); target.removeEventListener("error", failed); signal?.removeEventListener("abort", aborted); };
    target.addEventListener(name, done, { once: true }); target.addEventListener("error", failed, { once: true });
    signal?.addEventListener("abort", aborted, { once: true });
    throwIfAborted(signal);
  });
}

async function readPhoto(file: File, url: string, id: string, signal?: AbortSignal) {
  const image = new Image();
  image.src = url;
  await once(image, "load", signal);
  throwIfAborted(signal);
  const sample: VisualSample = { sourceId: id, timecodeSeconds: null, timecode: "Still photo", dataUrl: canvasSample(image, image.naturalWidth, image.naturalHeight) };
  return { duration: null, width: image.naturalWidth, height: image.naturalHeight, samples: [sample], audio: null };
}

async function seek(video: HTMLVideoElement, time: number, signal?: AbortSignal) {
  throwIfAborted(signal);
  const waiting = once(video, "seeked", signal);
  video.currentTime = time;
  await waiting;
}

async function readVideo(file: File, url: string, id: string, signal?: AbortSignal) {
  const video = document.createElement("video");
  video.preload = "auto"; video.muted = true; video.playsInline = true; video.src = url;
  await once(video, "loadedmetadata", signal);
  if (!Number.isFinite(video.duration) || video.duration <= 0 || !video.videoWidth || !video.videoHeight) throw new Error("Video duration or dimensions are unavailable. Try a standard H.264 MP4.");
  const times = [...new Set([0.05, video.duration * 0.5, Math.max(0.05, video.duration - 0.1)].map((time) => Math.min(Math.max(0, time), Math.max(0, video.duration - 0.05))))];
  const samples: VisualSample[] = [];
  for (const time of times) {
    throwIfAborted(signal);
    await seek(video, time, signal);
    samples.push({ sourceId: id, timecodeSeconds: time, timecode: formatMediaTime(time), dataUrl: canvasSample(video, video.videoWidth, video.videoHeight) });
  }
  const metadata = { duration: video.duration, width: video.videoWidth, height: video.videoHeight };
  video.removeAttribute("src"); video.load();
  return { ...metadata, samples, audio: null };
}

function measureAudio(buffer: AudioBuffer): AudioMeasurements {
  const channel = buffer.getChannelData(0);
  const block = 1024;
  const frameCount = Math.ceil(channel.length / block);
  const energies = new Float32Array(frameCount);
  let sumSquares = 0; let peak = 0;
  for (let frame = 0; frame < frameCount; frame++) {
    let frameSquares = 0;
    const end = Math.min(channel.length, (frame + 1) * block);
    for (let i = frame * block; i < end; i++) { const value = Math.abs(channel[i]); peak = Math.max(peak, value); frameSquares += value * value; }
    energies[frame] = Math.sqrt(frameSquares / Math.max(1, end - frame * block));
    sumSquares += frameSquares;
  }
  const rms = Math.sqrt(sumSquares / Math.max(1, channel.length));
  const waveform = Array.from({ length: 96 }, (_, bin) => {
    const start = Math.floor(bin * energies.length / 96); const end = Math.max(start + 1, Math.floor((bin + 1) * energies.length / 96));
    let total = 0; for (let i = start; i < end && i < energies.length; i++) total += energies[i];
    return Math.round((total / Math.max(1, end - start)) * 1000) / 1000;
  });
  const averageEnergy = energies.reduce((sum, value) => sum + value, 0) / Math.max(1, energies.length);
  const flux = new Float32Array(energies.length);
  for (let i = 1; i < energies.length; i++) flux[i] = Math.max(0, energies[i] - energies[i - 1]);
  const framesPerSecond = buffer.sampleRate / block;
  let bestBpm: number | null = null; let bestCorrelation = 0; let secondCorrelation = 0;
  for (let bpm = 60; bpm <= 180; bpm++) {
    const lag = Math.round(framesPerSecond * 60 / bpm);
    if (lag < 1 || lag >= flux.length / 2) continue;
    let correlation = 0; let count = 0;
    for (let i = lag; i < flux.length; i++) { correlation += flux[i] * flux[i - lag]; count++; }
    correlation /= Math.max(1, count);
    if (correlation > bestCorrelation) { secondCorrelation = bestCorrelation; bestCorrelation = correlation; bestBpm = bpm; }
    else if (correlation > secondCorrelation) secondCorrelation = correlation;
  }
  const confidence = bestBpm && bestCorrelation > 0 ? Math.min(1, Math.max(0, (bestCorrelation - secondCorrelation) / bestCorrelation)) : 0;
  const reliable = bestBpm != null && confidence >= 0.08 && averageEnergy > 0.005;
  let offset = 0; let strongest = 0;
  const onsetWindow = Math.min(flux.length - 1, Math.round(framesPerSecond * 2));
  for (let i = 0; i <= onsetWindow; i++) if (flux[i] > strongest) { strongest = flux[i]; offset = i / framesPerSecond; }
  const beatTimes = reliable ? Array.from({ length: Math.max(0, Math.floor((buffer.duration - offset) / (60 / bestBpm))) }, (_, index) => Math.round((offset + index * 60 / bestBpm) * 100) / 100) : [];
  const sections = Array.from({ length: 3 }, (_, index) => {
    const startEnergy = Math.floor(index * energies.length / 3); const endEnergy = Math.max(startEnergy + 1, Math.floor((index + 1) * energies.length / 3));
    let energy = 0; for (let i = startEnergy; i < endEnergy && i < energies.length; i++) energy += energies[i];
    energy /= Math.max(1, endEnergy - startEnergy);
    return { start: Math.round(buffer.duration * index / 3 * 10) / 10, end: Math.round(buffer.duration * (index + 1) / 3 * 10) / 10, energy: energy < averageEnergy * 0.75 ? "low" as const : energy > averageEnergy * 1.25 ? "high" as const : "medium" as const };
  });
  return { duration: buffer.duration, rms: Math.round(rms * 1000) / 1000, peak: Math.round(peak * 1000) / 1000, waveform, tempoBpm: reliable ? bestBpm : null, tempoConfidence: Math.round(confidence * 100) / 100, beatTimes, sections };
}

async function readAudio(file: File, signal?: AbortSignal) {
  const Context = window.AudioContext ?? (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) throw new Error("Web Audio is unavailable in this browser. You can still play the file and enter manual audio notes.");
  const context = new Context();
  try {
    throwIfAborted(signal);
    const bytes = await file.arrayBuffer(); throwIfAborted(signal);
    const buffer = await context.decodeAudioData(bytes.slice(0)); throwIfAborted(signal);
    return { duration: buffer.duration, width: null, height: null, samples: [], audio: measureAudio(buffer) };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new Error("This audio codec could not be decoded. You can still try native playback, or use WAV/MP3/AAC for measured analysis.");
  } finally { await context.close().catch(() => undefined); }
}

export async function readDirectorMedia(file: File, signal?: AbortSignal): Promise<DirectorMedia> {
  const id = `SRC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const url = URL.createObjectURL(file);
  const kind = file.type.startsWith("image/") || /\.(jpe?g|png|webp)$/i.test(file.name) ? "photo" : file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name) ? "video" : "audio";
  try {
    const result = kind === "photo" ? await readPhoto(file, url, id, signal) : kind === "video" ? await readVideo(file, url, id, signal) : await readAudio(file, signal);
    return { id, file, kind, url, manualNotes: "", analysis: null, error: "", ...result };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export function audioForPrompt(item: DirectorMedia) {
  if (!item.audio) return null;
  return { sourceId: item.id, name: item.file.name, durationMeasured: item.audio.duration, rmsMeasured: item.audio.rms, peakMeasured: item.audio.peak, tempoBpmEstimated: item.audio.tempoBpm, tempoConfidence: item.audio.tempoConfidence, sectionsMeasured: item.audio.sections, staffNotes: item.manualNotes };
}
