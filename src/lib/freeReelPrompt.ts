import { SCHOOL_FOOTER_PROMPT, schoolUniformPrompt, type ExternalArtworkBranding } from './externalArtworkPrompt';
import { STICKER_PACKS, suggestStickerPack } from './cinematicDirector';

export interface FreeReelContext {
  title: string;
  date: string;
  source?: { name: string; duration: number };
}

export function buildFreeReelScene(context: FreeReelContext): string {
  const { source } = context;
  if (!source || !Number.isFinite(source.duration) || source.duration <= 0 || !context.title.trim()) return '';
  const pack = STICKER_PACKS.find(p => p.id === suggestStickerPack(context.title))!;
  const end = Math.max(0, source.duration - Math.min(3, source.duration * 0.15));
  return `DOCUMENTARY EDIT PLAN — ${context.title.trim()}
Event date: ${context.date || 'Not supplied; omit date text'}
Source: ${source.name} · measured duration ${source.duration.toFixed(1)} seconds.
Planning only: metadata-based suggestions, not visual analysis. Activities, faces, strongest moments and music beats have not been inspected.

OPENING: Within the first ${Math.min(2, source.duration * 0.1).toFixed(1)} seconds, gently fade in the original transparent school crest, unmodified, in verified empty space. Show the event title; do not duplicate branding already in the source.
STORY: Retain chronological original footage. Introduce the actual setting, follow recorded activities, then select highlights only after reviewing the source. Use subtle push/pull framing without cropping people; light sweeps, restrained match cuts or dissolves only where suitable. Keep authentic voices; beat cuts only after measuring the supplied audio.
STICKERS (suggested from title, not observed): ${pack.label}. ${pack.suggestion} Use vibrant tasteful 3D accents with soft depth, gentle motion and short entry/exit fades. Add only where relevant after review; never cover faces, actions or captions.
CLOSING: Suggested final segment ${end.toFixed(1)}–${source.duration.toFixed(1)} seconds; all timing is provisional, within the source duration. Fade to a fixed school branding end card. Do not extend or fabricate an event to fill time.
CAMERA / QUALITY: Preserve source proportions and resolution. Use safe-area margins, subtle natural grading and no aggressive zoom. Choose a platform format in your editor; pad rather than crop when proportions differ.
IMMERSIVE ANIMATION: 3D-style bevelled stickers, soft shadows and layered parallax; 4D/5D-style means immersive visual treatment only, not real dimensions. Suggest gentle depth transitions, foreground/background separation, light particles and timed reveals in empty areas. Do not warp original footage, simulate unsupported physical effects or overwhelm the story.
NEGATIVE: No new people or events, face/body/skin-tone/clothing changes, invented expressions or backgrounds, distorted crest, unreadable text, excessive confetti or fake music/lyrics.`;
}

export function buildSourceReelPrompt(scene: string, options: ExternalArtworkBranding, context: FreeReelContext, now = new Date()): string {
  if (!scene.trim()) return '';
  return [scene.trim(),
    `SOURCE PRESERVATION: Edit the original uploaded footage (${context.source?.name || 'source video'}) using overlays and original photo/video movement. Preserve all authentic faces, ages, bodies, skin tones, clothing, backgrounds and events. This is documentary footage, not illustrative AI artwork. Attach source media externally only if you explicitly choose to share it. Generative tools may not preserve identity or accept the whole source duration; use a conventional editor for strict preservation.`,
    options.uniform && `NEW GENERATED SCHOOLCHILDREN ONLY — never recolour original footage.\n${schoolUniformPrompt(now)}`,
    options.footer && `${SCHOOL_FOOTER_PROMPT.replace(/poster width/g, 'video frame width').replace(/poster height/g, 'video frame height')}\nApply as a fixed graphic footer/end card in the editor, not generator-drawn letters. Keep contacts readable in safe areas; never obscure key source content.`,
    'QA: Review chronological continuity, authentic identities, sticker clearance, opening crest, optional contacts, spelling, source audio and safe areas. These are editing instructions only; no video was analyzed, altered, generated or published here.',
  ].filter(Boolean).join('\n\n');
}