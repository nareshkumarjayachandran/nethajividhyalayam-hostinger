import { describe, expect, it } from 'vitest';
import { ADDITIONAL_HINDU_FESTIVALS, festivalDateForYear, festivalDateLabel } from '../../supabase/functions/_shared/festivalDates';
import { annualOccasionsForYear, occasionsForDate, dailyPosterContent } from '@/lib/dailyCelebrations';
import { draftFromPreset, filterAndSortPresets } from '@/lib/celebrationPresets';

const expected2027 = [
  ['holi', '03-22'], ['holika-dahan', '03-21'], ['lohri', '01-14'], ['makara-sankranti', '01-15'],
  ['vasant-panchami', '02-11'], ['ratha-saptami', '02-13'], ['masi-magam', '02-20'], ['karadaiyan-nombu', '03-15'],
  ['ugadi', '04-07'], ['gudi-padwa', '04-07'], ['chaitra-navratri', '04-07'], ['rama-navami', '04-15'], ['vishu', '04-15'],
  ['akshaya-tritiya', '05-09'], ['sankara-jayanti', '05-10'], ['ramanuja-jayanti', '05-10'], ['vaikasi-visakam', '05-20'],
  ['ratha-yatra', '07-05'], ['aadi-perukku', '08-03'], ['andal-jayanti', '08-05'], ['nag-panchami', '08-06'],
  ['varalakshmi-vratam', '08-13'], ['onam', '09-12'], ['mahalaya-amavasai', '09-29'],
  ['dhanteras', '10-27'], ['lakshmi-puja', '10-29'], ['govardhan-puja', '10-30'], ['bhai-dooj', '10-31'],
  ['kanda-sashti', '11-04'], ['chhath-puja', '11-04'],
] as const;

describe('Major annual Hindu festival expansion', () => {
  it.each(expected2027)('shares verified 2027 %s across browsing, presets and broadcasting', (id, monthDay) => {
    const date = `2027-${monthDay}`;
    const entry = festivalDateForYear(id, 2027);
    expect(entry).toMatchObject({ date, status: 'verified' });
    expect(entry?.source).toMatch(/^https:\/\//);
    const occasion = occasionsForDate(date, ['lunar']).find(o => o.id === id);
    expect(occasion).toBeDefined();
    expect(annualOccasionsForYear(2027).find(o => o.id === id)?.monthDay).toBe(monthDay);
    expect(draftFromPreset(id, 2027).eventDate).toBe(festivalDateLabel(id, 2027));
    expect(dailyPosterContent(date, [occasion!]).captionEn).toContain(occasion!.title);
    expect(filterAndSortPresets('lunar', 2027, '2027-01-01').presets.some(p => p.id === id)).toBe(true);
    expect(occasionsForDate(date, ['global', 'leaders', 'festivals']).some(o => o.id === id)).toBe(false);
  });
  it.each(['2026-03-04', '2027-03-22', '2028-03-11', '2029-03-01'])('uses the correct Holi date %s', date => {
    expect(festivalDateForYear('holi', Number(date.slice(0, 4)))?.date).toBe(date);
    expect(occasionsForDate(date, ['lunar']).some(o => o.id === 'holi')).toBe(true);
  });
  it('does not reuse the previous Holi date or invent future annual dates', () => {
    expect(occasionsForDate('2027-03-04').some(o => o.id === 'holi')).toBe(false);
    for (const festival of ADDITIONAL_HINDU_FESTIVALS) {
      expect(festivalDateForYear(festival.id, 2030)).toBeUndefined();
      expect(draftFromPreset(festival.id, 2030).eventDate).toBe('Date awaiting confirmation for 2030');
      expect(annualOccasionsForYear(2030).some(o => o.id === festival.id)).toBe(false);
    }
  });
  it('places Holi ahead of World Water Day while retaining both and Panguni Uthiram', () => {
    const picks = occasionsForDate('2027-03-22');
    expect(picks[0].title).toBe('Holi');
    expect(picks.map(o => o.title)).toEqual(expect.arrayContaining(['Holi', 'Panguni Uthiram', 'World Water Day']));
    expect(dailyPosterContent('2027-03-22', picks).title).toBe('Holi');
  });
  it('uses April 20 for 2027 Hanuman Jayanti instead of the Holi date', () => {
    expect(festivalDateForYear('hanuman-jayanti', 2027)?.date).toBe('2027-04-20');
    expect(occasionsForDate('2027-03-22').some(o => o.id === 'hanuman-jayanti')).toBe(false);
    expect(occasionsForDate('2027-04-20', ['lunar']).some(o => o.id === 'hanuman-jayanti')).toBe(true);
  });
  it('keeps annual festivals distinct without adding monthly fasting observances', () => {
    const entries = annualOccasionsForYear(2027);
    expect(new Set(entries.map(o => o.id)).size).toBe(entries.length);
    expect(ADDITIONAL_HINDU_FESTIVALS).toHaveLength(expected2027.length);
    expect(ADDITIONAL_HINDU_FESTIVALS.some(f => /ekadashi|pradosham/i.test(f.title))).toBe(false);
    expect(festivalDateForYear('deepavali', 2027)?.date).toBe('2027-10-28');
    expect(festivalDateForYear('lakshmi-puja', 2027)?.date).toBe('2027-10-29');
  });
});