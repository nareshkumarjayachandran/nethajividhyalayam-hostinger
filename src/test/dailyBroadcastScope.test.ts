import { describe, expect, it } from 'vitest';
import { dailyBroadcastScope } from '../../supabase/functions/_shared/dailyBroadcastScope';

const settings = { owner_id: 'schedule-owner', website: true, platforms: ['instagram'] };
const action = { action: 'send_test', requestId: 'fixed-test-id' };
describe('real daily test boundaries', () => {
  it('keeps tests out of the unique scheduled daily claim and lease', () => {
    const scope = dailyBroadcastScope(action, settings, 'clicking-staff');
    expect(scope.runTable).toBe('celebration_daily_test_runs');
    expect(scope.claimId).toBe('fixed-test-id');
    expect(scope.useDailyLease).toBe(false);
  });
  it('uses the schedule owner’s artwork choice rather than another staff member’s', () => {
    expect(dailyBroadcastScope(action, settings, 'clicking-staff').owner).toBe('schedule-owner');
  });
  it('sends to both requested social destinations without changing the saved selection', () => {
    expect(dailyBroadcastScope(action, settings).platforms).toEqual(['facebook', 'instagram']);
    expect(settings.platforms).toEqual(['instagram']);
  });
  it('does not publish test posters to Home or Events', () => {
    const scope = dailyBroadcastScope(action, settings);
    expect(scope.website).toBe(false);
    expect(scope.published).toBe(false);
  });
  it('does not consume the school photo queue', () => {
    expect(dailyBroadcastScope(action, settings).consumeCampusPhoto).toBe(false);
  });
  it('does not pause the daily schedule if a test fails', () => {
    expect(dailyBroadcastScope(action, settings).pauseScheduleOnFailure).toBe(false);
  });
  it('identifies public social test posts clearly', () => {
    expect(dailyBroadcastScope(action, settings).captionPrefix).toBe('TEST — Daily Auto-Broadcast delivery check\n\n');
  });
  it('retains scheduled and existing immediate publishing behaviour', () => {
    const cron = dailyBroadcastScope({ action: 'cron' }, settings);
    expect(cron).toMatchObject({ runTable: 'celebration_daily_runs', owner: 'schedule-owner', platforms: ['instagram'], website: true, published: true, useDailyLease: true, consumeCampusPhoto: true, pauseScheduleOnFailure: true, captionPrefix: '' });
    expect(dailyBroadcastScope({ action: 'run' }, settings, 'clicking-staff').owner).toBe('clicking-staff');
  });
});