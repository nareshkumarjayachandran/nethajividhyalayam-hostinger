import { supabase } from '@/integrations/supabase/client';
import type { CelebrationPostRecord } from './celebrationPosts';

export const DISPLAY_RANGES = [
  ['latest_two', 'Latest 2 posters & 2 videos'],
  ['week', 'Last 1 week'], ['month', 'Last 1 month'],
  ['three_months', 'Last 3 months'], ['six_months', 'Last 6 months'],
  ['year', 'Last 1 year'],
] as const;
export type DisplayRange = typeof DISPLAY_RANGES[number][0];
export const DISPLAY_QUERY_KEY = ['celebration-display-range'];
export function validDisplayRange(value: unknown): DisplayRange {
  return DISPLAY_RANGES.some(([key]) => key === value) ? value as DisplayRange : 'latest_two';
}

// Work in India civil time, clamping month ends rather than overflowing them.
export function displayCutoff(range: DisplayRange, now = new Date()): string | null {
  if (range === 'latest_two') return null;
  const india = new Date(now.getTime() + 330 * 60_000);
  if (range === 'week') india.setUTCDate(india.getUTCDate() - 7);
  else {
    const months = { month: 1, three_months: 3, six_months: 6, year: 12 }[range];
    const day = india.getUTCDate();
    india.setUTCDate(1);
    india.setUTCMonth(india.getUTCMonth() - months);
    const last = new Date(Date.UTC(india.getUTCFullYear(), india.getUTCMonth() + 1, 0)).getUTCDate();
    india.setUTCDate(Math.min(day, last));
  }
  return new Date(india.getTime() - 330 * 60_000).toISOString();
}

export async function fetchDisplayRange(): Promise<DisplayRange> {
  const { data, error } = await supabase.from('celebration_display_settings').select('display_range').eq('id', true).single();
  if (error) throw error;
  return validDisplayRange(data.display_range);
}
export async function saveDisplayRange(display_range: DisplayRange) {
  const { data, error } = await supabase.from('celebration_display_settings').update({ display_range }).eq('id', true).select('display_range').single();
  if (error) throw error;
  return validDisplayRange(data.display_range);
}
export async function fetchEventsAnnouncements(range: DisplayRange): Promise<CelebrationPostRecord[]> {
  const cutoff = displayCutoff(range);
  const results = await Promise.all((['image', 'video'] as const).map(async mediaType => {
    const rows: CelebrationPostRecord[] = [];
    for (;;) {
      let query = supabase.from('celebration_posts').select('id,title,subtitle,greeting,event_date,event_time,location,preset_id,theme_id,caption_en,caption_ta,show_on_home,show_on_events,is_published,created_at,banner_path,media_type,video_path,video_duration,video_branding')
        .eq('is_published', true).eq('show_on_events', true).eq('media_type', mediaType)
        .order('created_at', { ascending: false }).order('id', { ascending: false });
      if (cutoff) query = query.gte('created_at', cutoff).range(rows.length, rows.length + 99);
      else query = query.limit(2);
      const { data, error } = await query;
      if (error) throw error;
      rows.push(...(data ?? []));
      if (!cutoff || !data?.length) break;
    }
    return rows;
  }));
  return results.flat().sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id));
}