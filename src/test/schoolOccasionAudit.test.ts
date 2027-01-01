import { describe, expect, it } from 'vitest';
import { annualOccasionsForYear, dailyPosterContent, occasionsForDate, schoolDate } from '@/lib/dailyCelebrations';

describe('Major school occasion audit', () => {
  it.each([2027, 2028, 2030, 2075])('includes January 1 in browsing, daily picks and captions for %s', year => {
    const date = `${year}-01-01`;
    const picks = occasionsForDate(date);
    expect(picks.map(o => o.title)).toEqual(['New Year’s Day']);
    expect(annualOccasionsForYear(year).filter(o => o.monthDay === '01-01').map(o => o.title)).toEqual(['New Year’s Day']);
    expect(dailyPosterContent(date, picks).captionEn).toContain('New Year’s Day');
    expect(occasionsForDate(date, ['festivals']).map(o => o.title)).toEqual(['New Year’s Day']);
    expect(occasionsForDate(date, ['leaders', 'global'])).toEqual([]);
  });
  it('starts New Year at India midnight, not UTC midnight', () => {
    expect(schoolDate(new Date('2026-12-31T18:30:00Z'))).toBe('2027-01-01');
    expect(occasionsForDate(schoolDate(new Date('2026-12-31T18:30:00Z')))[0].title).toBe('New Year’s Day');
  });
  it('puts Gandhi Jayanti first without losing leader tributes or the UN occasion', () => {
    const picks = occasionsForDate('2027-10-02');
    expect(picks[0].title).toBe('Gandhi Jayanti');
    expect(picks.map(o => o.title)).toEqual(expect.arrayContaining(['Mahatma Gandhi — Birth anniversary', 'Lal Bahadur Shastri — Birth anniversary', 'International Day of Non-Violence']));
    expect(dailyPosterContent('2027-10-02', picks).title).toBe('Gandhi Jayanti');
    expect(occasionsForDate('2027-10-02', ['leaders']).some(o => o.title === 'Mahatma Gandhi — Birth anniversary')).toBe(true);
  });
  it('keeps Indian Reading Day ahead of the international observance on June 19', () => {
    expect(occasionsForDate('2027-06-19')[0].title).toBe('National Reading Day (India)');
  });
  it.each([
    ['01-10', 'World Hindi Day'], ['04-02', 'International Children’s Book Day'], ['06-19', 'National Reading Day (India)'],
    ['01-12', 'National Youth Day'], ['01-15', 'Indian Army Day'], ['01-23', 'Parakram Diwas (India)'],
    ['01-24', 'National Girl Child Day'], ['01-26', 'Republic Day'], ['02-28', 'National Science Day'],
    ['03-08', 'International Women’s Day'], ['03-22', 'World Water Day'],
    ['04-14', 'Dr. B. R. Ambedkar — Birth anniversary'], ['04-22', 'International Mother Earth Day'], ['04-23', 'World Book and Copyright Day'],
    ['05-01', 'International Workers’ Day'], ['06-05', 'World Environment Day'], ['06-21', 'International Day of Yoga'],
    ['07-15', 'K. Kamaraj — Birth anniversary'], ['07-26', 'Kargil Vijay Diwas'],
    ['08-15', 'Independence Day'], ['08-23', 'National Space Day (India)'], ['08-29', 'National Sports Day (India)'],
    ['09-05', 'Teachers’ Day (India)'], ['09-08', 'International Literacy Day'], ['09-14', 'Hindi Diwas'],
    ['10-02', 'Gandhi Jayanti'], ['10-15', 'Dr. A. P. J. Abdul Kalam — Birth anniversary'], ['10-31', 'National Unity Day (India)'],
    ['11-11', 'National Education Day (India)'], ['11-14', 'Children’s Day (India)'], ['11-26', 'Constitution Day (India)'],
    ['12-04', 'Indian Navy Day'], ['12-11', 'Mahakavi Subramania Bharati — Birth anniversary'], ['12-22', 'National Mathematics Day (India)'], ['12-25', 'Christmas'],
  ])('includes %s — %s in picks and browsing', (monthDay, title) => {
    expect(occasionsForDate(`2027-${monthDay}`).map(o => o.title)).toContain(title);
    expect(annualOccasionsForYear(2027).some(o => o.title === title && o.monthDay === monthDay)).toBe(true);
  });
});