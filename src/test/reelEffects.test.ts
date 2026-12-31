import { describe, expect, it, vi } from 'vitest';
import { bakedVideoBitrate, DEFAULT_REEL_EFFECTS, drawReelStickers, resolveStickerTheme, stickerPlacement } from '@/lib/reelEffects';

describe('baked reel effects', () => {
  it('enables colourful branding but leaves stickers explicitly selectable', () => {
    expect(DEFAULT_REEL_EFFECTS).toEqual({ vibrant: true, stickers: 'none', side: 'right' });
  });
  it.each([['Sports Day', 'sports'], ['Campus Excursion', 'travel'], ['Classroom Reading', 'classroom'], ['Deepavali', 'festive'], ['Annual Day', 'celebration']])('matches %s from the title only', (title, theme) => {
    expect(resolveStickerTheme('auto', title)).toBe(theme);
    expect(resolveStickerTheme('none', title)).toBe('none');
    expect(resolveStickerTheme('classroom', title)).toBe('classroom');
  });
  it('uses a higher Full HD bitrate without exceeding the reserved output budget', () => {
    expect(bakedVideoBitrate('full', 8)).toBe(10_000_000);
    expect(bakedVideoBitrate('smooth', 8)).toBe(3_500_000);
    for (const seconds of [30, 60, 90]) for (const quality of ['full', 'smooth'] as const) {
      expect((bakedVideoBitrate(quality, seconds) + 192_000) * seconds / 8).toBeLessThanOrEqual(46 * 1024 * 1024);
    }
  });
  it('keeps animated stickers within either edge and away from branding zones', () => {
    for (const [w, h] of [[1080, 1920], [1920, 1080], [1080, 1080]]) for (const side of ['left', 'right'] as const) {
      const p = stickerPlacement(w, h, side);
      expect(p.x - p.radius * 1.5).toBeGreaterThan(0);
      expect(p.x + p.radius * 1.5).toBeLessThan(w);
      expect(p.y - p.radius * 1.7).toBeGreaterThan(h * .2);
      expect(p.y + p.radius * 1.7).toBeLessThan(h * .65);
    }
  });
  it('draws nothing when stickers are off or outside the timeline', () => {
    const ctx = { save: vi.fn() } as unknown as CanvasRenderingContext2D;
    drawReelStickers(ctx, DEFAULT_REEL_EFFECTS, 'Sports Day', 2, 8, 1080, 1920);
    drawReelStickers(ctx, { ...DEFAULT_REEL_EFFECTS, stickers: 'sports' }, 'Sports Day', 0, 8, 1080, 1920);
    drawReelStickers(ctx, { ...DEFAULT_REEL_EFFECTS, stickers: 'sports' }, 'Sports Day', 8, 8, 1080, 1920);
    expect(ctx.save).not.toHaveBeenCalled();
  });
});