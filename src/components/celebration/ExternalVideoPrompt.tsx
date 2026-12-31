import { useState } from "react";
import { Bot, Check, ChevronDown, Clapperboard, Contact, Copy, FileText, Film, Paintbrush, Palette, Shirt, Sparkles, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CINEMATIC_SCENE_TEMPLATE } from "@/lib/cinematicSceneTemplate";
import { buildExternalVideoPrompt } from "@/lib/externalArtworkPrompt";
import { focusGuidanceField } from "@/lib/actionGuidance";
import StudioSection from "./StudioSection";
import { GuidanceButton } from "@/components/ui/guidance-button";
import { buildFreeReelScene, buildSourceReelPrompt, type FreeReelContext } from "@/lib/freeReelPrompt";

export const EXTERNAL_VIDEO_TOOLS = [
  { name: "Google Flow", url: "https://labs.google/fx/tools/flow", Icon: Sparkles, tone: "video" },
  { name: "Kling AI", url: "https://app.klingai.com/", Icon: Film, tone: "publish" },
  { name: "Dreamina", url: "https://dreamina.capcut.com/", Icon: WandSparkles, tone: "photo" },
  { name: "PixVerse", url: "https://app.pixverse.ai/", Icon: Clapperboard, tone: "warm" },
  { name: "Vidu", url: "https://www.vidu.com/", Icon: Bot, tone: "video" },
  { name: "Leonardo AI", url: "https://leonardo.ai/", Icon: Paintbrush, tone: "photo" },
  { name: "Canva", url: "https://www.canva.com/", Icon: Palette, tone: "publish" },
] as const;

const checkboxStyle = "gap-2 text-xs [&>span]:rounded-sm [&>span]:border [&>span]:border-[hsl(var(--studio-check))] [&>span]:shadow-sm data-[state=checked]:[&>span]:bg-[hsl(var(--studio-check))] data-[state=checked]:[&>span]:text-[hsl(var(--studio-check-gold))]";

export default function ExternalVideoPrompt({ disabled = false, context }: { disabled?: boolean; context?: FreeReelContext }) {
  const [scene, setScene] = useState("");
  const [uniform, setUniform] = useState(true);
  const [footer, setFooter] = useState(true);
  const [selected, setSelected] = useState<string>("Google Flow");
  const [open, setOpen] = useState(false);
  const [guidance, setGuidance] = useState("");
  const [status, setStatus] = useState("");
  const [manual, setManual] = useState("");
  const [generatedFor, setGeneratedFor] = useState("");
  const contextKey = JSON.stringify(context);
  const sourceChanged = Boolean(generatedFor && generatedFor !== contextKey);
  const buildScene = () => {
    if (!context) return;
    const next = buildFreeReelScene(context);
    if (!next) return;
    setScene(next); setGeneratedFor(contextKey); setManual(""); setGuidance("");
    setStatus("Free smart prompt ready. Review and edit it before copying; only title, date and video duration were used.");
  };
  const changeOpen = (next: boolean) => {
    if (disabled) { setOpen(false); return; }
    setGuidance(""); setOpen(next);
  };
  const copyTemplate = async () => {
    if (disabled) return;
    setGuidance(""); setManual("");
    try {
      await navigator.clipboard.writeText(CINEMATIC_SCENE_TEMPLATE);
      setStatus("Cinematic master template copied. Paste it into your chosen AI tool, then attach only the media you choose to share there. No media was sent and no AI analysis was run here.");
    } catch {
      setManual(CINEMATIC_SCENE_TEMPLATE);
      setStatus("Automatic copying was blocked; copy the cinematic master template manually below. No media was sent.");
    }
  };
  const copy = async (name: string) => {
    if (disabled || !scene.trim()) return;
    setSelected(name);
    const prompt = context?.source ? buildSourceReelPrompt(scene, { uniform, footer }, context) : buildExternalVideoPrompt(scene, { uniform, footer });
    setManual("");
    try {
      await navigator.clipboard.writeText(prompt);
      setStatus(`Prompt copied. Paste it in ${name} or your video editor. No video was sent or edited. Upload the finished MP4 using Upload MP4 Video.`);
    } catch {
      setManual(prompt);
      setStatus(`${name} opens separately. Automatic copying was blocked; copy the full prompt manually below. If no tab appears, allow new tabs for this site.`);
    }
  };
  return <StudioSection title="AI Video Prompt (Optional)" icon={Sparkles} tone="video">
    <div className="space-y-2">
      {context && <>
        <GuidanceButton type="button" size="sm" disabled={disabled} className="studio-smart-prompt-button h-8 gap-1.5 px-2.5 text-xs" blockedReason={!context.source ? "Upload an MP4 video first to build its free smart prompt." : !context.title.trim() ? "Enter the event title to choose related sticker suggestions." : null} focusSelector={!context.source ? '[aria-label="Choose MP4 video"]' : '#reel-title'} onClick={buildScene}><WandSparkles className="h-3.5 w-3.5" />{generatedFor ? 'Refresh Smart Prompt' : 'Build Smart Prompt'}<span className="text-[10px]">· Free</span></GuidanceButton>
        <p className="text-[11px] text-muted-foreground">Uses title, date and video length only — not visual AI analysis. Suggests logo, 3D stickers, camera cues and closing branding; does not edit your MP4.</p>
        {sourceChanged && <p role="alert" className="text-xs text-muted-foreground">Video or event details changed. Refresh Smart Prompt to update the plan; your edits are kept until you refresh.</p>}
      </>}
      <Label htmlFor="reel-ai-prompt" className="text-xs">Video scene prompt</Label>
      <Textarea id="reel-ai-prompt" rows={2} maxLength={8000} disabled={disabled} value={scene} onChange={e => { setScene(e.target.value); setGuidance(""); setStatus(""); setManual(""); }} placeholder="Describe your school scene, movement and camera style…" className="text-xs" />
      <DropdownMenu open={open && !disabled} onOpenChange={changeOpen}>
        <DropdownMenuTrigger asChild><Button type="button" size="sm" variant="secondary" disabled={disabled} className="h-8 gap-1.5 px-2.5 text-xs shadow-sm"><Copy className="h-3.5 w-3.5" />Copy Prompt &amp; Open {selected}<ChevronDown className="h-3 w-3 opacity-70" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="start" onCloseAutoFocus={e => { if (guidance) { e.preventDefault(); focusGuidanceField(document.getElementById("reel-ai-prompt")); } }} className="celebration-workspace min-w-[230px]">
          <DropdownMenuItem onSelect={() => void copyTemplate()} className="gap-2 text-xs"><FileText aria-hidden="true" className="h-4 w-4" style={{ color: "hsl(var(--studio-video))" }} />Copy Cinematic Master Template</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[11px] text-muted-foreground">Include in copied scene prompt</DropdownMenuLabel>
          <DropdownMenuCheckboxItem checked={uniform} onCheckedChange={setUniform} onSelect={e => e.preventDefault()} className={checkboxStyle}><Shirt aria-hidden="true" className="h-4 w-4" style={{ color: "hsl(var(--studio-photo))" }} />Uniform code</DropdownMenuCheckboxItem>
          <DropdownMenuCheckboxItem checked={footer} onCheckedChange={setFooter} onSelect={e => e.preventDefault()} className={checkboxStyle}><Contact aria-hidden="true" className="h-4 w-4" style={{ color: "hsl(var(--studio-video))" }} />Footer contact</DropdownMenuCheckboxItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-[11px] text-muted-foreground">Video tools · recommended first</DropdownMenuLabel>
          {EXTERNAL_VIDEO_TOOLS.map(({ name, url, Icon, tone }) => <DropdownMenuItem key={name} asChild onSelect={() => void copy(name)}><a href={url} onClick={e => { if (disabled || !scene.trim()) { e.preventDefault(); setOpen(false); if (!disabled) { setGuidance("Enter a video prompt before opening a video tool."); focusGuidanceField(document.getElementById("reel-ai-prompt")); } } }} target="_blank" rel="noopener noreferrer" aria-label={`Copy Prompt & Open ${name}`} className="flex items-center gap-2 text-xs"><Icon aria-hidden="true" className="h-4 w-4 shrink-0 drop-shadow-sm" style={{ color: `hsl(var(--studio-${tone}))` }} /><span className="flex-1">{name}</span>{selected === name && <Check aria-hidden="true" className="h-3.5 w-3.5" style={{ color: `hsl(var(--studio-${tone}))` }} />}</a></DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>
      <p className="text-[11px] text-muted-foreground">0 Lovable AI credits for copying/opening. Each site controls free allowances, watermarks and charges; check before generating. No automatic upload or generation.</p>
      <p className="text-[11px] text-muted-foreground">{context?.source ? 'Preserve authentic footage and uniforms. Apply the original logo and contact text as fixed graphics in your editor; review stickers before use.' : 'AI clips are illustrations, not real event footage. Check faces, uniforms and contact spelling before publishing; Studio can add reliable branding after upload.'}</p>
      {guidance && <p role="alert" className="text-xs text-destructive">{guidance}</p>}
      {status && <p role="status" className="text-xs text-muted-foreground">{status}</p>}
      {manual && <details className="text-xs"><summary className="cursor-pointer">Copy full video prompt manually</summary><Textarea aria-label="Full video prompt for manual copying" readOnly value={manual} rows={3} onFocus={e => e.currentTarget.select()} className="mt-1 text-xs" /></details>}
    </div>
  </StudioSection>;
}