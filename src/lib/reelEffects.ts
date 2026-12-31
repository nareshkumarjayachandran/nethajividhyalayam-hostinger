import type { ReelQuality } from './reelComposer';

export const STICKER_THEMES = [
  ['none', 'Off'], ['auto', 'Match event title'], ['sports', 'Sports · Trophy'],
  ['celebration', 'Celebration · Stars'], ['classroom', 'Classroom · Books'],
  ['travel', 'Excursion · Compass'], ['festive', 'Festival · Diya'],
] as const;
export type StickerTheme = typeof STICKER_THEMES[number][0];
export type ReelEffects = { vibrant: boolean; stickers: StickerTheme; side: 'left' | 'right' };
export const DEFAULT_REEL_EFFECTS: ReelEffects = { vibrant: true, stickers: 'none', side: 'right' };
export function resolveStickerTheme(theme: StickerTheme, title: string): Exclude<StickerTheme, 'auto'> {
  if (theme !== 'auto') return theme;
  if (/sport|race|athlet|game/i.test(title)) return 'sports';
  if (/trip|travel|excursion|tour/i.test(title)) return 'travel';
  if (/class|learn|read|science|math/i.test(title)) return 'classroom';
  if (/diwali|deepavali|pongal|festival/i.test(title)) return 'festive';
  return 'celebration';
}
/** Reserve space for audio/container overhead under the existing 50 MB limit. */
export function bakedVideoBitrate(quality: ReelQuality, seconds: number) {
  const budget = Math.floor(46 * 1024 * 1024 * 8 / Math.max(1, seconds) - 192_000);
  return Math.max(500_000, Math.min(quality === 'full' ? 10_000_000 : 3_500_000, budget));
}
export function stickerPlacement(width: number, height: number, side: ReelEffects['side']) {
  const radius = Math.min(width, height) * .045;
  return { x: side === 'right' ? width - radius * 1.7 : radius * 1.7, y: height * .43, radius };
}
function star(ctx: CanvasRenderingContext2D, radius: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? radius * .45 : radius;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
/** Small vector artwork; never modifies the source or depends on emoji fonts. */
export function drawReelStickers(ctx: CanvasRenderingContext2D, effects: ReelEffects, title: string, time: number, duration: number, width: number, height: number) {
  const theme = resolveStickerTheme(effects.stickers, title);
  if (theme === 'none') return;
  const alpha = Math.min(1, Math.max(0, time / .6), Math.max(0, (duration - time) / .6));
  if (!alpha) return;
  const p = stickerPlacement(width, height, effects.side);
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(p.x, p.y + Math.sin(time * 2) * p.radius * .12);
  ctx.scale(p.radius, p.radius); ctx.rotate(Math.sin(time * 1.3) * .07);
  ctx.shadowColor = '#170E45aa'; ctx.shadowBlur = p.radius * .25; ctx.shadowOffsetY = p.radius * .16;
  const g = ctx.createLinearGradient(-1, -1, 1, 1);
  g.addColorStop(0, '#B486FF'); g.addColorStop(.5, '#4C2CAB'); g.addColorStop(1, '#087E73');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; ctx.lineWidth = .075; ctx.strokeStyle = '#FFE4A2'; ctx.stroke();
  const gold = ctx.createLinearGradient(0, -.7, 0, .65);
  gold.addColorStop(0, '#FFFAD5'); gold.addColorStop(.45, '#FFD25C'); gold.addColorStop(1, '#D37F18');
  ctx.fillStyle = gold; ctx.strokeStyle = '#FFF1BC'; ctx.lineWidth = .035;
  if (theme === 'sports') {
    ctx.beginPath(); ctx.moveTo(-.45, -.55); ctx.lineTo(.45, -.55); ctx.quadraticCurveTo(.45, .05, 0, .25); ctx.quadraticCurveTo(-.45, .05, -.45, -.55); ctx.fill(); ctx.stroke();
    ctx.strokeRect(-.65, -.42, .22, .32); ctx.strokeRect(.43, -.42, .22, .32); ctx.fillRect(-.06, .2, .12, .3); ctx.fillRect(-.35, .5, .7, .12);
  } else if (theme === 'classroom') {
    ctx.beginPath(); ctx.moveTo(0, -.45); ctx.quadraticCurveTo(-.3, -.65, -.62, -.45); ctx.lineTo(-.62, .5); ctx.quadraticCurveTo(-.3, .3, 0, .5); ctx.quadraticCurveTo(.3, .3, .62, .5); ctx.lineTo(.62, -.45); ctx.quadraticCurveTo(.3, -.65, 0, -.45); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -.45); ctx.lineTo(0, .5); ctx.stroke();
  } else if (theme === 'travel') {
    ctx.beginPath(); ctx.arc(0, 0, .67, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.rotate(Math.sin(time * .6) * .3); ctx.beginPath(); ctx.moveTo(0, -.6); ctx.lineTo(.23, .15); ctx.lineTo(0, 0); ctx.lineTo(-.23, .15); ctx.closePath(); ctx.fill(); ctx.restore();
  } else if (theme === 'festive') {
    ctx.beginPath(); ctx.ellipse(0, .23, .65, .34, 0, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -.72); ctx.bezierCurveTo(.45, -.28, .15, .18, 0, .08); ctx.bezierCurveTo(-.3, .03, -.2, -.35, 0, -.72); ctx.fill();
  } else star(ctx, .65);
  for (let i = 0; i < 3; i++) {
    ctx.save(); const a = time * .6 + i * Math.PI * 2 / 3;
    ctx.translate(Math.cos(a) * 1.28, Math.sin(a) * 1.28); ctx.scale(.12, .12); star(ctx, 1); ctx.restore();
  }
  ctx.restore();
}