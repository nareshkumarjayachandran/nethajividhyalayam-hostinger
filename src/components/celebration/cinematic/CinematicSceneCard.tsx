import { ArrowDown, ArrowUp, Copy, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { directorFormat, SCENE_PHASES, STICKER_PACKS, scenePrompt, type DirectorBrief, type DirectorMedia, type DirectorStoryboard, type PromptTool, type StoryboardScene } from "@/lib/cinematicDirector";
import StickerPreview from "./StickerPreview";

export default function CinematicSceneCard({ scene, index, brief, media, storyboard, disabled, regenerating, onPatch, onDuration, onSources, onMove, onRegenerate, onCopy }: {
  scene: StoryboardScene; index: number; brief: DirectorBrief; media: DirectorMedia[]; storyboard: DirectorStoryboard; disabled: boolean; regenerating: boolean;
  onPatch: (id: string, patch: Partial<StoryboardScene>) => void; onDuration: (id: string, duration: number) => void;
  onSources: (id: string, sourceIds: string[]) => void; onMove: (index: number, direction: -1 | 1) => void;
  onRegenerate: (scene: StoryboardScene) => void; onCopy: (text: string, label: string) => void;
}) {
  const visual = media.filter((item) => item.kind !== "audio");
  const selectedPack = STICKER_PACKS.find((pack) => scene.stickerName === pack.label || scene.stickerName.toLowerCase().includes(pack.id))?.id ?? "none";
  const field = (key: keyof StoryboardScene, label: string, large = false) => <div className={large ? "sm:col-span-2" : ""}><Label htmlFor={`${scene.id}-${key}`}>{label}</Label>{large ? <Textarea id={`${scene.id}-${key}`} value={String(scene[key])} disabled={disabled} onChange={(event) => onPatch(scene.id, { [key]: event.target.value })} /> : <Input id={`${scene.id}-${key}`} value={String(scene[key])} disabled={disabled} onChange={(event) => onPatch(scene.id, { [key]: event.target.value })} />}</div>;
  const tools: { id: PromptTool; label: string }[] = [{ id: "flow", label: "Copy Flow / Veo" }, { id: "kling", label: "Copy Kling" }, { id: "universal", label: "Copy Universal" }, { id: "editor", label: "Copy Editor Prompt" }];
  return <article className="rounded-xl border bg-card overflow-hidden" data-testid={`director-scene-${scene.id}`}>
    <header className="flex flex-wrap items-center gap-2 bg-primary/5 p-3">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground font-bold">{index + 1}</span>
      <div className="min-w-0 flex-1"><h3 className="font-serif font-bold text-primary">{SCENE_PHASES.find((phase) => phase.id === scene.phase)?.label}</h3><p className="text-xs">{scene.start.toFixed(1)}–{(scene.start + scene.duration).toFixed(1)}s · {directorFormat(brief.formatId).label}</p></div>
      <Button size="sm" variant="outline" disabled={disabled || index === 0} onClick={() => onMove(index, -1)} aria-label={`Move scene ${index + 1} earlier`}><ArrowUp className="h-4 w-4" /></Button>
      <Button size="sm" variant="outline" disabled={disabled || index === storyboard.scenes.length - 1} onClick={() => onMove(index, 1)} aria-label={`Move scene ${index + 1} later`}><ArrowDown className="h-4 w-4" /></Button>
    </header>
    <div className="p-3 space-y-3">
      <p className="text-sm text-muted-foreground">{scene.purpose}</p>
      <div className="grid sm:grid-cols-3 gap-2">
        <div><Label htmlFor={`${scene.id}-duration`}>Scene duration (seconds)</Label><Input id={`${scene.id}-duration`} type="number" min={1} max={brief.targetSeconds} step={0.1} value={scene.duration} disabled={disabled} onChange={(event) => onDuration(scene.id, Number(event.target.value))} /></div>
        <div><Label htmlFor={`${scene.id}-in`}>Source in (seconds)</Label><Input id={`${scene.id}-in`} type="number" min={0} step={0.1} value={scene.sourceIn} disabled={disabled || scene.phase === "closing"} onChange={(event) => onPatch(scene.id, { sourceIn: Number(event.target.value) })} /></div>
        <div><Label htmlFor={`${scene.id}-out`}>Source out (seconds)</Label><Input id={`${scene.id}-out`} type="number" min={0} step={0.1} value={scene.sourceOut} disabled={disabled || scene.phase === "closing"} onChange={(event) => onPatch(scene.id, { sourceOut: Number(event.target.value) })} /></div>
      </div>
      <fieldset disabled={disabled || scene.phase === "closing"}><legend className="text-sm font-medium mb-1">Source file(s)</legend><div className="flex flex-wrap gap-2">{visual.map((item) => <Label key={item.id} className="flex items-center gap-2 rounded border px-2 py-1 text-xs"><input type="checkbox" checked={scene.sourceIds.includes(item.id)} onChange={(event) => onSources(scene.id, event.target.checked ? [...scene.sourceIds, item.id] : scene.sourceIds.filter((id) => id !== item.id))} />{item.id} · {item.file.name}</Label>)}</div></fieldset>
      <div className="grid sm:grid-cols-2 gap-3">
        {field("description", "Image / video description", true)}
        {field("subjectsAction", "Subjects & action", true)}
        {field("cameraMotion", "Camera motion / framing")}
        {field("lightingGrade", "Lighting & colour grade")}
        {field("backgroundMotion", "Background motion")}
        {field("motionGraphics", "Motion graphics")}
        {field("title", "Visible title")}
        {field("beatSync", "Music / beat sync")}
        {field("entryTransition", "Entry transition")}
        {field("exitTransition", "Exit transition")}
        {field("preservation", "Source preservation", true)}
        {field("negativePrompt", "Negative prompt", true)}
        {field("editorDirections", "Editor directions", true)}
      </div>
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">Animated sticker & placement</summary>
        <div className="grid sm:grid-cols-2 gap-3 mt-3"><div><Label htmlFor={`${scene.id}-sticker-pack`}>Occasion sticker pack</Label><select id={`${scene.id}-sticker-pack`} className="w-full rounded-md border bg-background p-2 text-sm" value={selectedPack} disabled={disabled} onChange={(event) => { const pack = STICKER_PACKS.find((item) => item.id === event.target.value) ?? STICKER_PACKS[0]; onPatch(scene.id, { stickerName: pack.label, stickerPlacement: pack.suggestion }); }}>{STICKER_PACKS.map((pack) => <option key={pack.id} value={pack.id}>{pack.label}</option>)}</select><div className="mt-2"><StickerPreview packId={selectedPack} /></div></div><div className="space-y-2">{field("stickerPlacement", "Placement / tracking")}{field("stickerTiming", "Sticker timing")}</div></div>
      </details>
      <div className="flex flex-wrap gap-2">{tools.map((tool) => <Button key={tool.id} size="sm" variant="outline" disabled={disabled} onClick={() => onCopy(scenePrompt(scene, brief, tool.id), `${tool.label} copied`)}><Copy className="h-4 w-4 mr-1" />{tool.label}</Button>)}<Button size="sm" variant="outline" disabled={disabled || regenerating} onClick={() => onRegenerate(scene)}><RefreshCw className={`h-4 w-4 mr-1 ${regenerating ? "animate-spin" : ""}`} />{regenerating ? "Regenerating…" : "Regenerate This Scene"}</Button></div>
    </div>
  </article>;
}
