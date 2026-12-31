import { describe, expect, it } from 'vitest';
import { buildFreeReelScene, buildSourceReelPrompt } from '@/lib/freeReelPrompt';

const context = { title: 'Sports Day', date: '2026-12-31', source: { name: 'race.mp4', duration: 120 } };
describe('free smart reel prompt', () => {
  it('uses supplied metadata and labels scene findings unavailable', () => {
    const scene = buildFreeReelScene(context);
    expect(scene).toContain('race.mp4 · measured duration 120.0 seconds');
    expect(scene).toContain('Event date: 2026-12-31');
    expect(scene).toContain('not visual analysis');
    expect(scene).toContain('have not been inspected');
    expect(scene).toContain('117.0–120.0 seconds');
    expect(scene).toContain('original transparent school crest, unmodified');
    expect(scene).toContain('4D/5D-style means immersive visual treatment only');
  });
  it.each([['Sports Day', 'Sports · medals'], ['School excursion', 'Excursion · map'], ['Christmas', 'Christmas · snow'], ['Unknown event', 'School moment · light sweep']])('suggests stickers for %s without asserting observed activity', (title, expected) => {
    expect(buildFreeReelScene({ ...context, title })).toContain(expected);
    expect(buildFreeReelScene({ ...context, title })).toContain('suggested from title, not observed');
  });
  it('requires a valid source and title, and keeps short-video suggestions bounded', () => {
    expect(buildFreeReelScene({ title: 'Sports', date: '' })).toBe('');
    expect(buildFreeReelScene({ ...context, title: ' ' })).toBe('');
    for (const duration of [0, -1, NaN, Infinity]) expect(buildFreeReelScene({ ...context, source: { name: 'x', duration } })).toBe('');
    const scene = buildFreeReelScene({ ...context, date: '', source: { name: 'short.mp4', duration: 1 } });
    expect(scene).toContain('first 0.1 seconds');
    expect(scene).toContain('0.8–1.0 seconds');
    expect(scene).toContain('Not supplied; omit date text');
  });
  it.each([['2027-01-03T18:30:00Z', '#FFFFFF', '#D77A32'], ['2027-01-04T18:30:00Z', '#D77A32', 'Monday uniform:']])('evaluates uniform at copy time %s only for new children', (time, included, excluded) => {
    const prompt = buildSourceReelPrompt('My edited scene', { uniform: true, footer: true }, context, new Date(time));
    expect(prompt).toContain(included); expect(prompt).not.toContain(excluded);
    expect(prompt).toContain('never recolour original footage');
    expect(prompt).toContain('My edited scene');
    expect(prompt).toContain('fixed graphic footer/end card');
    expect(prompt).toContain('nethajividhyalayam@gmail.com');
    expect(prompt).not.toContain('This is illustrative AI artwork');
  });
  it('honours independent branding switches and does not copy an empty scene', () => {
    const prompt = buildSourceReelPrompt('Scene', { uniform: false, footer: false }, context);
    expect(prompt).not.toContain('SCHOOL UNIFORM CODE'); expect(prompt).not.toContain('MANDATORY SCHOOL FOOTER');
    expect(prompt).toContain('Preserve all authentic faces');
    expect(buildSourceReelPrompt(' ', { uniform: true, footer: true }, context)).toBe('');
  });
});