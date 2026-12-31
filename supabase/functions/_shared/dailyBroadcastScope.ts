type Action = { action: string; requestId?: string };
type Settings = { owner_id: string | null; website: boolean; platforms: string[] };

/** Real test sends share the daily renderer/delivery, never its scheduled claim. */
export function dailyBroadcastScope(action: Action, settings: Settings, userId?: string) {
  const test = action.action === 'send_test';
  return {
    test,
    runTable: test ? 'celebration_daily_test_runs' as const : 'celebration_daily_runs' as const,
    owner: test ? settings.owner_id : userId ?? settings.owner_id,
    claimId: test ? action.requestId : undefined,
    platforms: (test ? ['facebook', 'instagram'] : settings.platforms) as ('facebook' | 'instagram')[],
    website: !test && settings.website,
    published: !test,
    useDailyLease: !test,
    consumeCampusPhoto: !test,
    pauseScheduleOnFailure: !test,
    captionPrefix: test ? 'TEST — Daily Auto-Broadcast delivery check\n\n' : '',
  };
}