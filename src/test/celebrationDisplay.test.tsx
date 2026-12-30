import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DISPLAY_RANGES, displayCutoff, fetchEventsAnnouncements, fetchDisplayRange, saveDisplayRange } from '@/lib/celebrationDisplay';
import EventsDisplaySelect from '@/components/celebration/EventsDisplaySelect';

const state = vi.hoisted(() => ({ rows: [] as any[], calls: [] as any[], range: 'latest_two', fail: false }));
vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn() }));
vi.mock('@/components/ui/select', () => ({
  Select: ({ children, value, disabled, onValueChange }: any) => <select aria-label="Events announcement display range" value={value} disabled={disabled} onChange={e => onValueChange(e.target.value)}>{children}</select>,
  SelectTrigger: () => null, SelectValue: () => null, SelectContent: ({ children }: any) => <>{children}</>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
}));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: (table: string) => {
  let type = '', limit: number | undefined, cutoff = '', offset = 0, end = 0, changed = '';
  const chain: any = {
    select: () => chain,
    eq: (column: string, value: any) => { if (column === 'media_type') type = value; state.calls.push(['eq', column, value]); return chain; },
    order: () => chain, limit: (n: number) => { limit = n; return chain; },
    gte: (_: string, value: string) => { cutoff = value; return chain; },
    range: (a: number, b: number) => { offset = a; end = b; return chain; },
    update: ({ display_range }: any) => { changed = display_range; return chain; },
    single: async () => {
      if (state.fail) return { error: new Error('Denied') };
      if (changed) state.range = changed;
      return { data: { display_range: state.range } };
    },
    then: (resolve: any) => {
      const rows = state.rows.filter(row => row.media_type === type && row.is_published && row.show_on_events && (!cutoff || row.created_at >= cutoff)).sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
      resolve({ data: limit ? rows.slice(0,limit) : rows.slice(offset,end + 1) });
    },
  };
  return chain;
} } }));
beforeEach(() => { state.rows = []; state.calls = []; state.range = 'latest_two'; state.fail = false; });
afterEach(cleanup);
function post(id: string, media_type = 'image', created_at = '2026-12-29T00:00:00.000Z') { return { id, media_type, created_at, is_published: true, show_on_events: true }; }

describe('Events display selection', () => {
  it('defaults to the latest two posters and two videos independently without deleting older posts', async () => {
    state.rows = [post('p1'),post('p2'),post('p3'),post('p4'),post('v1','video','2026-01-01T00:00:00.000Z'),post('v2','video','2026-01-01T00:00:00.000Z'),post('v3','video')];
    expect(await fetchDisplayRange()).toBe('latest_two');
    const rows = await fetchEventsAnnouncements('latest_two');
    expect(rows.filter(row => row.media_type === 'image').map(row => row.id)).toEqual(['p4','p3']);
    expect(rows.filter(row => row.media_type === 'video').map(row => row.id)).toEqual(['v3','v2']);
    expect(state.rows).toHaveLength(7);
  });
  it.each([
    ['week','2026-12-24T12:00:00.000Z'], ['month','2026-11-30T12:00:00.000Z'],
    ['three_months','2026-09-30T12:00:00.000Z'], ['six_months','2026-06-30T12:00:00.000Z'], ['year','2025-12-31T12:00:00.000Z'],
  ] as const)('uses the correct rolling %s cutoff', (range, expected) => {
    expect(displayCutoff(range, new Date('2026-12-31T12:00:00Z'))).toBe(expected);
  });
  it('clamps leap-year dates and retains India civil-time boundaries', () => {
    expect(displayCutoff('year', new Date('2024-02-29T19:00:00Z'))).toBe('2023-02-28T19:00:00.000Z');
  });
  it('date ranges include all matching published Events media, including beyond a page', async () => {
    state.rows = Array.from({ length: 205 }, (_, i) => post(String(i)));
    state.rows.push(post('old','video','2000-01-01T00:00:00Z'), { ...post('hidden'), show_on_events: false }, { ...post('draft'), is_published: false });
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-30T00:00:00Z'));
    try { expect(await fetchEventsAnnouncements('week')).toHaveLength(205); } finally { vi.useRealTimers(); }
  });
  it('saves all six choices site-wide and rejects failed saves', async () => {
    for (const [range] of DISPLAY_RANGES) { await saveDisplayRange(range); expect(await fetchDisplayRange()).toBe(range); }
    state.fail = true;
    await expect(saveDisplayRange('week')).rejects.toThrow('Denied');
    expect(state.range).toBe('year');
  });
  it('the compact Studio selector saves changes and refreshes Events lists', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    render(<QueryClientProvider client={client}><EventsDisplaySelect /></QueryClientProvider>);
    const select = screen.getByRole('combobox', { name: 'Events announcement display range' });
    await waitFor(() => expect(select).not.toBeDisabled());
    fireEvent.change(select, { target: { value: 'six_months' } });
    await waitFor(() => expect(state.range).toBe('six_months'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['events-announcements'] });
    await waitFor(() => expect(select).toHaveValue('six_months'));
  });
});