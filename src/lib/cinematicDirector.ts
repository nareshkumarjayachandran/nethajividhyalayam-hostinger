import { schoolUniformPrompt } from "@/lib/externalArtworkPrompt";

export type DirectorFormatId = "reels" | "feed" | "youtube" | "portrait4k" | "landscape4k";
export type ScenePhase = "opening" | "introduction" | "journey" | "highlights" | "climax" | "closing";
export type PromptTool = "flow" | "kling" | "universal" | "editor";

export const DIRECTOR_FORMATS = [
  { id: "reels", label: "Reels / Status · 9:16", platform: "Instagram Reels, Facebook Reels and WhatsApp Status", width: 1080, height: 1920 },
  { id: "feed", label: "Social Feed · 4:5", platform: "Instagram and Facebook feed", width: 1080, height: 1350 },
  { id: "youtube", label: "YouTube · 16:9", platform: "YouTube and school website", width: 1920, height: 1080 },
  { id: "portrait4k", label: "4K Portrait · 9:16", platform: "High-resolution vertical editing", width: 2160, height: 3840 },
  { id: "landscape4k", label: "4K Landscape · 16:9", platform: "High-resolution landscape editing", width: 3840, height: 2160 },
] as const;

export const SCENE_PHASES: { id: ScenePhase; label: string; purpose: string }[] = [
  { id: "opening", label: "Opening Hook", purpose: "Establish the real event with the strongest available opening moment." },
  { id: "introduction", label: "Introduction", purpose: "Introduce the setting and participants without changing identities." },
  { id: "journey", label: "Journey & Activities", purpose: "Follow the documented activities in chronological order." },
  { id: "highlights", label: "Highlights", purpose: "Present the clearest expressive moments found in the source media." },
  { id: "climax", label: "Climax", purpose: "Bring the actual event to its emotional or activity peak." },
  { id: "closing", label: "Closing Branding", purpose: "Close on the fixed school end card with readable contact details." },
];

export const STICKER_PACKS = [
  { id: "none", label: "No sticker", icons: [] as string[], suggestion: "Keep the documented moment unobstructed." },
  { id: "excursion", label: "Excursion · map, bus, compass", icons: ["map", "bus", "compass"], suggestion: "Small map route and postcard accents in a lower safe corner; never over faces." },
  { id: "sports", label: "Sports · medals, trophy, speed", icons: ["medal", "trophy", "zap"], suggestion: "Quick medal glint and restrained speed lines at frame edges, clear of athletes." },
  { id: "annual", label: "Annual Day · stars and applause", icons: ["star", "sparkles", "party"], suggestion: "Gold stars and light confetti around the border after the main performance beat." },
  { id: "classroom", label: "Classroom · books and pencils", icons: ["book", "pencil", "calculator"], suggestion: "Quiet book-page and pencil motion in an empty lower corner." },
  { id: "diwali", label: "Diwali · diya and rangoli", icons: ["flame", "sparkles", "sun"], suggestion: "Warm diya glow and geometric rangoli accents along the bottom safe area." },
  { id: "christmas", label: "Christmas · snow, stars, bells", icons: ["snowflake", "star", "bell"], suggestion: "Gentle edge snow and small stars; keep faces and performances clear." },
  { id: "patriotic", label: "Patriotic · respectful tricolour", icons: ["flag", "ribbon", "star"], suggestion: "Respectful tricolour ribbon at the border; no flag distortion or face coverage." },
  { id: "general", label: "School moment · light sweep", icons: ["sparkles", "star", "heart"], suggestion: "Subtle gold light sweep and tiny stars only in verified empty space." },
] as const;

export interface DirectorBrief {
  occasion: string;
  eventDate: string;
  goals: string;
  targetSeconds: number;
  formatId: DirectorFormatId;
}

export interface VisualSample {
  sourceId: string;
  timecodeSeconds: number | null;
  timecode: string;
  dataUrl: string;
}

export interface VisualObservation {
  sourceId: string;
  timecode: string;
  activities: string;
  expressions: string;
  background: string;
  lighting: string;
  strongestMoment: string;
  quality: string;
  continuity: string;
}

export interface MediaAnalysis {
  sourceId: string;
  status: "analyzed" | "manual" | "unavailable";
  observations: VisualObservation[];
  note: string;
}

export interface AudioSectionMeasurement {
  start: number;
  end: number;
  energy: "low" | "medium" | "high";
}

export interface AudioMeasurements {
  duration: number;
  rms: number;
  peak: number;
  waveform: number[];
  tempoBpm: number | null;
  tempoConfidence: number;
  beatTimes: number[];
  sections: AudioSectionMeasurement[];
  estimatedMood?: string;
}

export interface DirectorMedia {
  id: string;
  file: File;
  kind: "photo" | "video" | "audio";
  url: string;
  duration: number | null;
  width: number | null;
  height: number | null;
  samples: VisualSample[];
  manualNotes: string;
  analysis: MediaAnalysis | null;
  audio: AudioMeasurements | null;
  error: string;
}

export interface StoryboardScene {
  id: string;
  phase: ScenePhase;
  start: number;
  duration: number;
  sourceIds: string[];
  sourceIn: number;
  sourceOut: number;
  purpose: string;
  description: string;
  subjectsAction: string;
  cameraMotion: string;
  lightingGrade: string;
  backgroundMotion: string;
  stickerName: string;
  stickerPlacement: string;
  stickerTiming: string;
  motionGraphics: string;
  title: string;
  beatSync: string;
  entryTransition: string;
  exitTransition: string;
  preservation: string;
  negativePrompt: string;
  editorDirections: string;
}

export interface DirectorStoryboard {
  concept: string;
  caption: string;
  hashtags: string[];
  scenes: StoryboardScene[];
  audioMoodEstimate: string;
  createdAt: string;
}

export function directorFormat(id: DirectorFormatId) {
  return DIRECTOR_FORMATS.find((format) => format.id === id) ?? DIRECTOR_FORMATS[0];
}

export function schoolUniformForGeneration(now = new Date()) {
  const monday = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Kolkata", weekday: "long" }).format(now) === "Monday";
  return {
    monday,
    label: monday ? "Monday · Pure white #FFFFFF" : "Regular · Pumpkin orange #D77A32 + khaki beige #C7B28B",
    prompt: schoolUniformPrompt(now),
  };
}

export function suggestStickerPack(occasion: string) {
  const value = occasion.toLowerCase();
  if (/excursion|trip|travel|picnic|field visit/.test(value)) return "excursion";
  if (/sport|race|athletic|games/.test(value)) return "sports";
  if (/annual|concert|stage|performance/.test(value)) return "annual";
  if (/class|study|science|math|reading|book/.test(value)) return "classroom";
  if (/diwali|deepavali/.test(value)) return "diwali";
  if (/christmas|xmas/.test(value)) return "christmas";
  if (/republic|independence|patriot|national/.test(value)) return "patriotic";
  return "general";
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
}

/** Apportions exact tenths of a second, preserving chronological contiguity. */
export function retimeScenes(scenes: StoryboardScene[], targetSeconds: number, media: DirectorMedia[] = []): StoryboardScene[] {
  if (!scenes.length) return [];
  const target = Math.max(scenes.length, Math.round(targetSeconds * 10));
  const weights = scenes.map((scene) => Math.max(1, Math.round(clamp(scene.duration, 1, targetSeconds) * 10) - 10));
  const normalizedWeights = weights.some((value) => value > 0) ? weights : scenes.map(() => 1);
  const weightTotal = normalizedWeights.reduce((sum, value) => sum + value, 0);
  let remaining = target - scenes.length * 10;
  const allocations = normalizedWeights.map((weight) => {
    const exact = remaining * weight / weightTotal;
    return { base: Math.floor(exact), fraction: exact - Math.floor(exact) };
  });
  let used = allocations.reduce((sum, item) => sum + item.base, 0);
  [...allocations.keys()].sort((a, b) => allocations[b].fraction - allocations[a].fraction).forEach((index) => {
    if (used < remaining) { allocations[index].base += 1; used += 1; }
  });
  remaining = 0;
  let start = 0;
  return scenes.map((scene, index) => {
    const duration = (10 + allocations[index].base) / 10;
    const source = media.find((item) => item.id === scene.sourceIds[0] && item.kind === "video");
    const sourceDuration = source?.duration ?? 0;
    const sourceIn = source ? clamp(scene.sourceIn, 0, Math.max(0, sourceDuration - 0.1)) : 0;
    const sourceOut = source ? clamp(scene.sourceOut || sourceIn + duration, sourceIn + 0.1, sourceDuration) : 0;
    const result = { ...scene, start: Math.round(start * 10) / 10, duration, sourceIn, sourceOut };
    start += duration;
    return result;
  });
}

export function orderGeneratedScenes(scenes: StoryboardScene[]) {
  const order = new Map(SCENE_PHASES.map((phase, index) => [phase.id, index]));
  return scenes.map((scene, index) => ({ scene, index })).sort((a, b) =>
    (order.get(a.scene.phase) ?? 99) - (order.get(b.scene.phase) ?? 99) || a.index - b.index
  ).map(({ scene }) => scene);
}

export function resizeScene(scenes: StoryboardScene[], sceneId: string, requestedDuration: number, targetSeconds: number, media: DirectorMedia[]) {
  const index = scenes.findIndex((scene) => scene.id === sceneId);
  if (index < 0) return scenes;
  const next = scenes.map((scene) => ({ ...scene, sourceIds: [...scene.sourceIds] }));
  const old = next[index].duration;
  const duration = clamp(requestedDuration, 1, targetSeconds - scenes.length + 1);
  let delta = Math.round((duration - old) * 10) / 10;
  next[index].duration = duration;
  const donorIndex = index < scenes.length - 1 ? index + 1 : index - 1;
  if (donorIndex >= 0) {
    next[donorIndex].duration = Math.max(1, Math.round((next[donorIndex].duration - delta) * 10) / 10);
  }
  return retimeScenes(next, targetSeconds, media);
}

export function createManualStoryboard(media: DirectorMedia[], brief: DirectorBrief): DirectorStoryboard {
  const visual = media.filter((item) => item.kind !== "audio");
  const scenes = SCENE_PHASES.map((phase, index): StoryboardScene => {
    const item = phase.id === "closing" ? null : visual[index % Math.max(1, visual.length)];
    return {
      id: crypto.randomUUID(), phase: phase.id, start: 0, duration: brief.targetSeconds / 6,
      sourceIds: item ? [item.id] : [], sourceIn: 0, sourceOut: item?.duration ?? 0,
      purpose: phase.purpose,
      description: item?.manualNotes || (item ? `Manual description required for ${item.file.name}.` : "Fixed Nethaji Vidhyalayam branded end card."),
      subjectsAction: item?.analysis?.observations.map((entry) => entry.activities).filter(Boolean).join("; ") || "Not established; edit from the original media.",
      cameraMotion: item?.kind === "photo" ? "Gentle original-photo pan/zoom; no generated facial changes." : "Preserve the original camera movement.",
      lightingGrade: "Match the original footage; natural colour only.",
      backgroundMotion: "Preserve the actual background; add none.", stickerName: "None",
      stickerPlacement: "No overlay until empty space is visually confirmed.", stickerTiming: "Off",
      motionGraphics: "Optional simple timeline label outside faces and key content.",
      title: phase.id === "closing" ? "NETHAJI VIDHYALAYAM • NURSERY AND PRIMARY SCHOOL" : "",
      beatSync: media.some((item) => item.audio?.tempoBpm) ? "Align to estimated beats only after listening and confirming." : "Beat data unavailable; use natural action cuts.",
      entryTransition: index === 0 ? "Fade from black" : "Straight cut on actual action",
      exitTransition: phase.id === "closing" ? "Fade to black" : "Straight cut",
      preservation: "Preserve original faces, bodies, skin tones, clothes, ages, backgrounds and actual events; add no people or events.",
      negativePrompt: "No new people, no identity changes, no face alteration, no fabricated activities, no text generation, no logo generation, no uniform recolouring.",
      editorDirections: item ? `Use original ${item.file.name}; verify the chosen range against the source.` : "Add the exported fixed school end card, not AI-generated contact text.",
    };
  });
  return { concept: `${brief.occasion || "School event"} · manual documentary edit`, caption: "", hashtags: [], scenes: retimeScenes(scenes, brief.targetSeconds, media), audioMoodEstimate: "Unavailable until staff review the supplied audio.", createdAt: new Date().toISOString() };
}

function referenceText(scene: StoryboardScene) {
  return scene.sourceIds.length ? scene.sourceIds.map((id) => `${id} (source ${scene.sourceIn.toFixed(1)}–${scene.sourceOut.toFixed(1)}s)`).join(", ") : "No source footage: use the separately exported fixed school end card.";
}

export function scenePrompt(scene: StoryboardScene, brief: DirectorBrief, tool: PromptTool, now = new Date()) {
  const format = directorFormat(brief.formatId);
  const uniform = schoolUniformForGeneration(now);
  const common = [
    `${tool === "flow" ? "Google Flow / Veo" : tool === "kling" ? "Kling" : tool === "editor" ? "Video editor" : "Universal video"} direction for ${scene.phase}.`,
    `References: ${referenceText(scene)}. Timeline ${scene.start.toFixed(1)}–${(scene.start + scene.duration).toFixed(1)}s; scene duration ${scene.duration.toFixed(1)}s.`,
    `Shot and visible action: ${scene.description} ${scene.subjectsAction}`,
    `Framing and camera: ${scene.cameraMotion}. Temporal pacing follows the real action; preserve natural proportions.`,
    `Lighting/grade: ${scene.lightingGrade}. Background: ${scene.backgroundMotion}.`,
    `Graphics: ${scene.motionGraphics}. Sticker: ${scene.stickerName}; ${scene.stickerPlacement}; timing ${scene.stickerTiming}.`,
    `Title/editor text: ${scene.title || "None"}. Transition in/out: ${scene.entryTransition} / ${scene.exitTransition}. Music: ${scene.beatSync}.`,
    `Output guidance: ${format.width}×${format.height}, ${format.width / format.height < 1 ? "portrait" : "landscape"} for ${format.platform}. Do not promise a generator can produce the full timeline; create only the supported shot length and assemble in an editor.`,
    `Identity and documentary constraints: ${scene.preservation}`,
    `Editor directions: ${scene.editorDirections}`,
    `For NEW generated schoolchildren only: ${uniform.prompt} Never recolour authentic uploaded media. The school crest and contact footer are fixed exported graphics added in the editor, never generated text.`,
  ];
  if (tool === "editor") common.push(`Beat/edit plan: ${scene.beatSync}. Preserve source audio unless staff explicitly change it.`);
  return `${common.join("\n")}\n\nNegative prompt: ${scene.negativePrompt}`;
}

export function storyboardText(storyboard: DirectorStoryboard, brief: DirectorBrief, now = new Date()) {
  const format = directorFormat(brief.formatId);
  return [
    `NETHAJI VIDHYALAYAM — AI CINEMATIC VIDEO DIRECTOR`,
    `${brief.occasion || "School event"}${brief.eventDate ? ` · ${brief.eventDate}` : ""}`,
    `${format.label} · ${format.width}×${format.height} · ${brief.targetSeconds}s`,
    `Concept: ${storyboard.concept}`,
    `Uniform for newly generated children (generation time): ${schoolUniformForGeneration(now).label}`,
    `Audio mood estimate: ${storyboard.audioMoodEstimate || "Unavailable"}`,
    "",
    ...storyboard.scenes.flatMap((scene, index) => [
      `${index + 1}. ${SCENE_PHASES.find((phase) => phase.id === scene.phase)?.label ?? scene.phase} · ${scene.start.toFixed(1)}–${(scene.start + scene.duration).toFixed(1)}s`,
      `Sources: ${referenceText(scene)}`,
      scenePrompt(scene, brief, "editor", now), "",
    ]),
    `Caption: ${storyboard.caption}`,
    `Hashtags: ${storyboard.hashtags.join(" ")}`,
  ].join("\n");
}

export function downloadTextFile(name: string, contents: string, type = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove();
  URL.revokeObjectURL(url);
}

export function directorQa(storyboard: DirectorStoryboard, brief: DirectorBrief, media: DirectorMedia[]) {
  const total = storyboard.scenes.reduce((sum, scene) => sum + scene.duration, 0);
  const contiguous = storyboard.scenes.every((scene, index) => index === 0 || Math.abs(scene.start - (storyboard.scenes[index - 1].start + storyboard.scenes[index - 1].duration)) < 0.01);
  const sourcesValid = storyboard.scenes.every((scene) => scene.phase === "closing" || scene.sourceIds.every((id) => media.some((item) => item.id === id && item.kind !== "audio")));
  const rangesValid = storyboard.scenes.every((scene) => scene.sourceIds.length === 0 || scene.sourceIds.every((id) => {
    const item = media.find((entry) => entry.id === id);
    return item?.kind === "photo" || (item?.kind === "video" && scene.sourceIn >= 0 && scene.sourceOut > scene.sourceIn && scene.sourceOut <= (item.duration ?? 0) + 0.01);
  }));
  return [
    { label: "Timeline is contiguous and sums to target", pass: contiguous && Math.abs(total - brief.targetSeconds) < 0.01 },
    { label: "Every documentary scene references an uploaded visual source", pass: sourcesValid },
    { label: "Video in/out ranges stay inside measured durations", pass: rangesValid },
    { label: "Faces, clothing, backgrounds and real events are explicitly preserved", pass: storyboard.scenes.every((scene) => /preserve/i.test(scene.preservation)) },
    { label: "Closing uses fixed school branding, not generated contact text", pass: storyboard.scenes.some((scene) => scene.phase === "closing" && scene.sourceIds.length === 0) },
    { label: "Beat cuts are confirmed by listening; tempo is only an estimate", pass: false },
    { label: "Staff reviewed copyright, consent and safe areas before export", pass: false },
  ];
}
