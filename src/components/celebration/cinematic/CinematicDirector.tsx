import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { Bot, CheckCircle2, Circle, Clapperboard, Copy, Download, FileJson, FileText, FolderInput, Loader2, LockKeyhole, Music, ShieldCheck, Sparkles, Trash2, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GuidanceButton } from "@/components/ui/guidance-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import StudioSection from "@/components/celebration/StudioSection";
import { audioForPrompt, readDirectorMedia, validateDirectorFile } from "@/lib/cinematicMedia";
import { invokeCinematicDirector } from "@/lib/cinematicApi";
import { createManualStoryboard, DIRECTOR_FORMATS, directorQa, downloadTextFile, orderGeneratedScenes, resizeScene, retimeScenes, scenePrompt, schoolUniformForGeneration, SCENE_PHASES, storyboardText, suggestStickerPack, type DirectorBrief, type DirectorMedia, type DirectorStoryboard, type MediaAnalysis, type StoryboardScene, type VisualObservation } from "@/lib/cinematicDirector";
import CinematicMediaCard from "./CinematicMediaCard";
import CinematicSceneCard from "./CinematicSceneCard";
import CinematicBranding from "./CinematicBranding";
import StickerPreview from "./StickerPreview";

type Busy = "reading" | "analyzing" | "storyboard" | "scene" | "";

const initialBrief: DirectorBrief = { occasion: "", eventDate: "", goals: "", targetSeconds: 30, formatId: "reels" };

function storyboardMedia(media: DirectorMedia[]) {
  return media.map((item) => ({ sourceId: item.id, name: item.file.name, kind: item.kind, duration: item.duration, width: item.width, height: item.height, manualNotes: item.manualNotes, analysis: item.analysis }));
}

export default function CinematicDirector({ active }: { active: boolean }) {
  const [media, setMedia] = useState<DirectorMedia[]>([]);
  const mediaRef = useRef<DirectorMedia[]>([]);
  const [brief, setBrief] = useState<DirectorBrief>(initialBrief);
  const [storyboard, setStoryboard] = useState<DirectorStoryboard | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState<Busy>("");
  const [sceneBusy, setSceneBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [manualCopy, setManualCopy] = useState("");
  const [qaReviewed, setQaReviewed] = useState<string[]>([]);
  const operation = useRef<AbortController | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const uniform = schoolUniformForGeneration();
  const visualMedia = media.filter((item) => item.kind !== "audio");
  const locked = busy !== "";

  useEffect(() => { mediaRef.current = media; }, [media]);
  useEffect(() => () => { operation.current?.abort(); mediaRef.current.forEach((item) => URL.revokeObjectURL(item.url)); }, []);
  useEffect(() => {
    if (!active) root.current?.querySelectorAll("video,audio").forEach((element) => (element as HTMLMediaElement).pause());
  }, [active]);

  function begin(type: Busy) {
    operation.current?.abort(); const controller = new AbortController(); operation.current = controller; setBusy(type); setError(""); setNotice(""); return controller;
  }
  function finish(controller: AbortController) { if (operation.current === controller) { operation.current = null; setBusy(""); setSceneBusy(""); } }
  function failure(cause: unknown) {
    if (cause instanceof DOMException && cause.name === "AbortError") setNotice("Stopped. No new AI request was started after cancellation; an already-started request may still complete and use credits.");
    else setError(cause instanceof Error ? cause.message : "The operation could not be completed. Your local files remain available.");
  }
  function updateBrief<K extends keyof DirectorBrief>(key: K, value: DirectorBrief[K]) {
    setBrief((previous) => ({ ...previous, [key]: value }));
    if (key === "targetSeconds" && storyboard) setStoryboard((previous) => previous ? { ...previous, scenes: retimeScenes(previous.scenes, Number(value), media) } : previous);
  }
  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []); event.target.value = ""; if (!files.length) return;
    const controller = begin("reading"); let count = mediaRef.current.length; let bytes = mediaRef.current.reduce((sum, item) => sum + item.file.size, 0); const errors: string[] = [];
    for (const file of files) {
      if (controller.signal.aborted) break;
      const invalid = validateDirectorFile(file, count, bytes); if (invalid) { errors.push(invalid); continue; }
      try {
        const item = await readDirectorMedia(file, controller.signal);
        if (controller.signal.aborted) { URL.revokeObjectURL(item.url); break; }
        count += 1; bytes += file.size; setMedia((previous) => [...previous, item]);
      } catch (cause) { if (!(cause instanceof DOMException && cause.name === "AbortError")) errors.push(cause instanceof Error ? cause.message : `${file.name} could not be read.`); }
    }
    if (errors.length) setError(errors.join(" "));
    finish(controller);
  }
  function removeMedia(id: string) {
    const removed = media.find((item) => item.id === id); if (removed) { URL.revokeObjectURL(removed.url); setNotice(`${removed.file.name} removed; its local browser URL was revoked.`); }
    setMedia((previous) => previous.filter((item) => item.id !== id));
    setStoryboard((previous) => previous ? { ...previous, scenes: previous.scenes.map((scene) => ({ ...scene, sourceIds: scene.sourceIds.filter((source) => source !== id) })) } : previous);
  }
  function clearAll() {
    operation.current?.abort(); media.forEach((item) => URL.revokeObjectURL(item.url));
    setMedia([]); setStoryboard(null); setError(""); setNotice("Local media, analyses and storyboard cleared."); setManualCopy("");
  }
  function moveMedia(index: number, direction: -1 | 1) {
    setMedia((previous) => { const next = [...previous]; const [item] = next.splice(index, 1); next.splice(index + direction, 0, item); return next; });
  }
  const analysisBlock = !visualMedia.length ? "Add at least one readable photo or video first." : !consent ? "Confirm the reduced-sample AI transfer consent first." : null;
  async function analyzeMedia() {
    if (analysisBlock) return;
    const controller = begin("analyzing");
    const samples = visualMedia.flatMap((item) => item.samples.map((sample) => ({ ...sample, name: item.file.name, kind: item.kind, duration: item.duration, width: item.width, height: item.height })));
    try {
      const observations: VisualObservation[] = [];
      for (let index = 0; index < samples.length; index += 6) {
        const response = await invokeCinematicDirector<{ observations: VisualObservation[] }>({ action: "analyze", consent: true, samples: samples.slice(index, index + 6) }, controller.signal);
        observations.push(...response.observations);
        setMedia((previous) => previous.map((item) => {
          const found = observations.filter((entry) => entry.sourceId === item.id);
          return found.length ? { ...item, analysis: { sourceId: item.id, status: "analyzed", observations: found, note: "AI observations are estimates from reduced JPEG samples; verify them against the original." } } : item;
        }));
      }
      setMedia((previous) => previous.map((item) => item.kind !== "audio" && !observations.some((entry) => entry.sourceId === item.id) ? { ...item, analysis: { sourceId: item.id, status: "unavailable", observations: [], note: "No observations returned. Add staff details or retry explicitly." } } : item));
      setNotice(`AI analyzed ${new Set(observations.map((entry) => entry.sourceId)).size} visual source(s), using ${observations.length} reduced sample(s). No originals or audio were sent.`);
    } catch (cause) { failure(cause); } finally { finish(controller); }
  }
  const storyboardBlock = !visualMedia.length ? "Add at least one photo or video first." : !consent ? "Confirm AI transfer consent before generating an AI storyboard." : visualMedia.some((item) => item.analysis?.status !== "analyzed" && !item.manualNotes.trim()) ? "Analyze every visual source, or add staff details for each source without analysis." : null;
  function validateStoryboard(value: DirectorStoryboard) {
    if (!value || !Array.isArray(value.scenes) || value.scenes.length !== 6) throw new Error("AI returned an incomplete storyboard. Retry explicitly or use Manual Storyboard.");
    const phases = new Set(value.scenes.map((scene) => scene.phase));
    if (SCENE_PHASES.some((phase) => !phases.has(phase.id))) throw new Error("AI omitted a required story section. Retry explicitly or use Manual Storyboard.");
    return value;
  }
  async function generateStoryboard() {
    if (storyboardBlock) return;
    const controller = begin("storyboard");
    try {
      const response = await invokeCinematicDirector<{ storyboard: DirectorStoryboard }>({ action: "storyboard", consent: true, brief, media: storyboardMedia(media), audio: media.filter((item) => item.kind === "audio").map(audioForPrompt).filter(Boolean) }, controller.signal);
      const result = validateStoryboard(response.storyboard);
      const scenes = retimeScenes(orderGeneratedScenes(result.scenes.map((scene) => ({ ...scene, id: crypto.randomUUID() }))), brief.targetSeconds, media);
      setStoryboard({ ...result, scenes, createdAt: new Date().toISOString() });
      if (result.audioMoodEstimate) setMedia((previous) => previous.map((item) => item.audio ? { ...item, audio: { ...item.audio, estimatedMood: result.audioMoodEstimate } } : item));
      setNotice("Editable AI storyboard ready. Review every observation, source range and prompt before editing or exporting.");
    } catch (cause) { failure(cause); } finally { finish(controller); }
  }
  function manualStoryboard() {
    if (!visualMedia.length) { setError("Add at least one photo or video before starting a manual storyboard."); return; }
    setStoryboard(createManualStoryboard(media, brief)); setError(""); setNotice("Manual documentary structure created from your real source IDs. No AI story facts were added.");
  }
  async function regenerateScene(scene: StoryboardScene) {
    if (!storyboard) return;
    if (!consent) { setError("Confirm AI transfer consent before regenerating a scene."); return; }
    const controller = begin("scene"); setSceneBusy(scene.id);
    try {
      const response = await invokeCinematicDirector<{ scene: StoryboardScene }>({ action: "scene", consent: true, brief, media: storyboardMedia(media), audio: media.filter((item) => item.kind === "audio").map(audioForPrompt).filter(Boolean), currentScene: scene, otherPhases: storyboard.scenes.filter((item) => item.id !== scene.id).map((item) => item.phase) }, controller.signal);
      if (!response.scene || response.scene.phase !== scene.phase) throw new Error("AI returned the wrong scene section. Your existing scene was kept.");
      setStoryboard((previous) => previous ? { ...previous, scenes: retimeScenes(previous.scenes.map((item) => item.id === scene.id ? { ...response.scene, id: scene.id } : item), brief.targetSeconds, media) } : previous);
      setNotice(`${SCENE_PHASES.find((phase) => phase.id === scene.phase)?.label} regenerated; other scenes kept.`);
    } catch (cause) { failure(cause); } finally { finish(controller); }
  }
  function patchScene(id: string, patch: Partial<StoryboardScene>) {
    setStoryboard((previous) => previous ? { ...previous, scenes: retimeScenes(previous.scenes.map((scene) => scene.id === id ? { ...scene, ...patch } : scene), brief.targetSeconds, media) } : previous);
  }
  function moveScene(index: number, direction: -1 | 1) {
    if (!storyboard) return;
    const scenes = [...storyboard.scenes]; const [scene] = scenes.splice(index, 1); scenes.splice(index + direction, 0, scene);
    setStoryboard({ ...storyboard, scenes: retimeScenes(scenes, brief.targetSeconds, media) });
  }
  async function copyText(text: string, label: string) {
    setError(""); setNotice("");
    try { await navigator.clipboard.writeText(text); setNotice(label); }
    catch {
      const area = document.createElement("textarea"); area.value = text; area.style.position = "fixed"; area.style.opacity = "0"; document.body.appendChild(area); area.select();
      const copied = document.execCommand?.("copy") ?? false; area.remove();
      if (copied) setNotice(label); else setManualCopy(text);
    }
  }
  function exportJson() {
    if (!storyboard) return;
    const payload = { module: "Nethaji AI Cinematic Video Director", exportedAt: new Date().toISOString(), brief, uniformForNewChildrenOnly: uniform, media: storyboardMedia(media), audio: media.map(audioForPrompt).filter(Boolean), storyboard, qa: directorQa(storyboard, brief, media) };
    downloadTextFile(`Nethaji-${brief.occasion || "cinematic"}-storyboard.json`, JSON.stringify(payload, null, 2), "application/json"); setNotice("Storyboard JSON downloaded. It contains no original media or image samples.");
  }
  const allPrompts = useMemo(() => storyboard ? storyboard.scenes.flatMap((scene, index) => (["flow", "kling", "universal", "editor"] as const).map((tool) => `SCENE ${index + 1} · ${tool.toUpperCase()}\n${scenePrompt(scene, brief, tool)}`)).join("\n\n") : "", [storyboard, brief]);
  const qa = storyboard ? directorQa(storyboard, brief, media) : [];
  const suggestedPack = suggestStickerPack(brief.occasion);

  return <div ref={root} className="space-y-3 studio-tone-video">
    <section className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-accent/10 p-4 space-y-2">
      <div className="flex items-center gap-2"><WandSparkles className="h-6 w-6 text-primary" /><h2 className="font-serif text-xl md:text-2xl font-bold text-primary">AI Cinematic Video Director</h2></div>
      <p className="text-sm text-muted-foreground">Private staff planning workspace: inspect real event media, direct an editable documentary storyboard, then copy prompts or export an edit plan. It does not generate a finished movie or publish anything.</p>
      <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-full bg-background px-2 py-1 flex items-center gap-1"><LockKeyhole className="h-3 w-3" />Staff only</span><span className="rounded-full bg-background px-2 py-1">Originals stay in this browser</span><span className="rounded-full bg-background px-2 py-1">No auto-sharing</span></div>
    </section>
    {error && <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">{notice}</p>}
    {manualCopy && <div className="rounded-lg border p-3 space-y-2"><Label htmlFor="director-manual-copy">Automatic copy was blocked. Select and copy this text manually.</Label><Textarea id="director-manual-copy" className="min-h-40" value={manualCopy} readOnly onFocus={(event) => event.target.select()} /><Button size="sm" variant="outline" onClick={() => setManualCopy("")}>Close Manual Copy</Button></div>}

    <StudioSection title="1 · Private Media & Event Brief" icon={FolderInput} tone="video" defaultOpen>
      <input ref={input} className="hidden" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/mp4,audio/aac,audio/ogg,.mov,.m4a,.ogg" aria-label="Choose Director photos videos and audio" onChange={(event) => void addFiles(event)} />
      <div className="flex flex-wrap gap-2"><Button disabled={locked} onClick={() => input.current?.click()}><FolderInput className="h-4 w-4 mr-2" />{busy === "reading" ? "Reading Local Media…" : "Add Photos, Videos & Audio"}</Button>{media.length > 0 && <Button variant="outline" disabled={locked} onClick={clearAll}><Trash2 className="h-4 w-4 mr-2" />Clear Workspace</Button>}</div>
      <p className="text-xs text-muted-foreground">Up to 12 files / 400 MB combined: photos 20 MB, videos 150 MB, audio 30 MB each. Unsupported codecs are reported, never substituted. Removing or clearing files revokes their local browser URLs.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2"><Label htmlFor="director-occasion">Occasion / event</Label><Input id="director-occasion" value={brief.occasion} disabled={locked} maxLength={140} onChange={(event) => updateBrief("occasion", event.target.value)} placeholder="Your confirmed event name" /></div>
        <div><Label htmlFor="director-date">Event date (optional)</Label><Input id="director-date" type="date" value={brief.eventDate} disabled={locked} onChange={(event) => updateBrief("eventDate", event.target.value)} /></div>
        <div><Label htmlFor="director-duration">Target duration</Label><select id="director-duration" className="w-full rounded-md border bg-background p-2 text-sm" value={brief.targetSeconds} disabled={locked} onChange={(event) => updateBrief("targetSeconds", Number(event.target.value))}>{[15, 30, 45, 60, 90].map((seconds) => <option key={seconds} value={seconds}>{seconds} seconds</option>)}</select></div>
        <div><Label htmlFor="director-format">Platform / resolution</Label><select id="director-format" className="w-full rounded-md border bg-background p-2 text-sm" value={brief.formatId} disabled={locked} onChange={(event) => updateBrief("formatId", event.target.value as DirectorBrief["formatId"])}>{DIRECTOR_FORMATS.map((format) => <option key={format.id} value={format.id}>{format.label} · {format.width}×{format.height}</option>)}</select></div>
        <div className="sm:col-span-2 lg:col-span-5"><Label htmlFor="director-goals">Story goals (optional)</Label><Textarea id="director-goals" value={brief.goals} disabled={locked} maxLength={1200} onChange={(event) => updateBrief("goals", event.target.value)} placeholder="Example structure only: what should families understand or feel? Do not add events that are absent from the media." /></div>
      </div>
      {brief.occasion && <div className="grid sm:grid-cols-[1fr_220px] gap-3 items-center rounded-lg border p-3"><div><p className="text-sm font-medium">Occasion suggestion, fully editable per scene</p><p className="text-xs text-muted-foreground">Suggested pack: {suggestedPack}. Overlays stay at safe edges and never intentionally cover faces.</p></div><StickerPreview packId={suggestedPack} /></div>}
      {!media.length ? <div className="rounded-xl border border-dashed p-8 text-center space-y-2"><Clapperboard className="h-10 w-10 mx-auto text-primary" /><h3 className="font-serif font-bold">Start with your actual school media</h3><p className="text-sm text-muted-foreground max-w-xl mx-auto">No sample story or invented analysis is shown. Add real photos, videos or staff-supplied audio to build a source-linked plan.</p></div>
        : <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">{media.map((item, index) => <CinematicMediaCard key={item.id} item={item} index={index} count={media.length} disabled={locked} onMove={moveMedia} onRemove={removeMedia} onNotes={(id, manualNotes) => setMedia((previous) => previous.map((item) => item.id === id ? { ...item, manualNotes, analysis: item.analysis?.status === "analyzed" ? item.analysis : manualNotes.trim() ? { sourceId: id, status: "manual", observations: [], note: "Staff-provided details; no AI semantic claim." } : item.analysis } : item))} />)}</div>}
    </StudioSection>

    <StudioSection title="2 · Consent & Real AI Analysis" icon={Bot} tone="photo" defaultOpen={media.length > 0}>
      <Label className="flex items-start gap-2 rounded-lg border border-accent/40 bg-accent/5 p-3 text-sm"><input type="checkbox" className="mt-1" checked={consent} disabled={locked} onChange={(event) => setConsent(event.target.checked)} /><span>I consent to sending reduced JPEG photo/video samples, source IDs, timecodes, staff notes and measured audio features to the school’s configured Lovable AI for this staff-only analysis. <strong>Original videos, original photos and audio files are not uploaded.</strong> AI observations and mood are estimates and must be reviewed.</span></Label>
      <div className="flex flex-wrap gap-2"><GuidanceButton disabled={locked} blockedReason={analysisBlock} focusSelector={!visualMedia.length ? undefined : "#director-occasion"} onClick={() => void analyzeMedia()}>{busy === "analyzing" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Bot className="h-4 w-4 mr-2" />}{busy === "analyzing" ? "Analyzing Samples…" : "Analyze Visual Media"}</GuidanceButton>{locked && <Button variant="outline" onClick={() => operation.current?.abort()}>Stop Current Operation</Button>}</div>
      <p className="text-xs text-muted-foreground">Photo content and three representative frames per video are genuinely analyzed by the configured multimodal model. Expressions, quality, continuity and strongest moments are AI observations, not measurements. Audio duration, waveform, RMS, peak and sections are measured locally; BPM is estimated only when confidence passes a threshold. Lyrics and semantic audio facts are never inferred.</p>
    </StudioSection>

    <StudioSection title="3 · Chronological Storyboard" icon={Sparkles} tone="publish" defaultOpen={Boolean(storyboard)}>
      <div className="flex flex-wrap gap-2"><GuidanceButton disabled={locked} blockedReason={storyboardBlock} onClick={() => void generateStoryboard()}>{busy === "storyboard" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}{busy === "storyboard" ? "Directing Storyboard…" : storyboard ? "Regenerate Whole Concept" : "Generate AI Storyboard"}</GuidanceButton><Button variant="outline" disabled={locked || !visualMedia.length} onClick={manualStoryboard}><FileText className="h-4 w-4 mr-2" />Start Manual Storyboard</Button></div>
      <p className="text-xs text-muted-foreground">Six contiguous parts: opening hook, introduction, journey, highlights, climax and fixed school closing. Changing a scene duration rebalances a neighbouring scene so the total stays at {brief.targetSeconds} seconds. Reordering is an editorial choice; review chronology afterwards.</p>
      {!storyboard ? <div className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">Your storyboard will appear here only after real AI observations, confirmed staff details, or an explicitly manual start.</div> : <div className="space-y-3">
        <div className="grid sm:grid-cols-2 gap-3 rounded-xl border p-3"><div><Label htmlFor="director-concept">Creative concept</Label><Textarea id="director-concept" value={storyboard.concept} disabled={locked} onChange={(event) => setStoryboard({ ...storyboard, concept: event.target.value })} /></div><div><Label htmlFor="director-audio-mood">Audio mood (AI estimate / unavailable)</Label><Textarea id="director-audio-mood" value={storyboard.audioMoodEstimate} disabled={locked} onChange={(event) => setStoryboard({ ...storyboard, audioMoodEstimate: event.target.value })} /></div></div>
        {storyboard.scenes.map((scene, index) => <CinematicSceneCard key={scene.id} scene={scene} index={index} brief={brief} media={media} storyboard={storyboard} disabled={locked} regenerating={sceneBusy === scene.id} onPatch={patchScene} onDuration={(id, duration) => setStoryboard((previous) => previous ? { ...previous, scenes: resizeScene(previous.scenes, id, duration, brief.targetSeconds, media) } : previous)} onSources={(id, sourceIds) => patchScene(id, { sourceIds })} onMove={moveScene} onRegenerate={(scene) => void regenerateScene(scene)} onCopy={(text, label) => void copyText(text, label)} />)}
      </div>}
    </StudioSection>

    <StudioSection title="4 · Captions, Exports & QA" icon={FileJson} tone="photo" defaultOpen={Boolean(storyboard)}>
      {!storyboard ? <p className="text-sm text-muted-foreground">Exports unlock after a storyboard exists. Empty exports and fabricated captions are not offered.</p> : <>
        <div className="grid sm:grid-cols-2 gap-3"><div><Label htmlFor="director-caption">Concise social caption</Label><Textarea id="director-caption" value={storyboard.caption} disabled={locked} onChange={(event) => setStoryboard({ ...storyboard, caption: event.target.value })} /></div><div><Label htmlFor="director-hashtags">Hashtags</Label><Textarea id="director-hashtags" value={storyboard.hashtags.join(" ")} disabled={locked} onChange={(event) => setStoryboard({ ...storyboard, hashtags: event.target.value.split(/\s+/).filter(Boolean) })} /></div></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => void copyText(`${storyboard.caption}\n${storyboard.hashtags.join(" ")}`, "Caption and hashtags copied")}><Copy className="h-4 w-4 mr-1" />Copy Caption</Button><Button variant="outline" onClick={() => void copyText(allPrompts, "All scene prompts copied")}><Copy className="h-4 w-4 mr-1" />Copy All Prompts</Button><Button variant="outline" onClick={exportJson}><FileJson className="h-4 w-4 mr-1" />Export JSON</Button><Button variant="outline" onClick={() => { downloadTextFile(`Nethaji-${brief.occasion || "cinematic"}-storyboard.txt`, storyboardText(storyboard, brief)); setNotice("Readable storyboard text downloaded."); }}><FileText className="h-4 w-4 mr-1" />Export Readable Text</Button></div>
        <fieldset className="rounded-xl border p-3 space-y-2"><legend className="px-1 text-sm font-semibold flex items-center gap-1"><ShieldCheck className="h-4 w-4" />Pre-edit QA checklist</legend>{qa.map((item) => <Label key={item.label} className="flex items-start gap-2 text-sm">{item.pass ? <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5" /> : <input type="checkbox" checked={qaReviewed.includes(item.label)} onChange={(event) => setQaReviewed((previous) => event.target.checked ? [...previous, item.label] : previous.filter((label) => label !== item.label))} />}<span>{item.label}{!item.pass && <small className="block text-muted-foreground">Staff review required</small>}</span></Label>)}</fieldset>
      </>}
    </StudioSection>

    <StudioSection title="5 · Fixed School Footer & End Card" icon={Music} tone="publish">
      <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 text-sm"><strong>Uniform for NEW generated schoolchildren only:</strong> {uniform.label}. Evaluated now in Asia/Kolkata. Original uploaded clothes, faces and colours are never recoloured by this workspace.</div>
      <CinematicBranding formatId={brief.formatId} disabled={locked} />
    </StudioSection>
  </div>;
}
