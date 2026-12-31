import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { draftFromPreset } from '@/lib/celebrationPresets';

vi.mock('@/hooks/useStaffPublishingAccess', () => ({
  useStaffPublishingAccess: () => ({ user: { id: 'staff-1' }, isStaff: true, checking: false, error: null }),
}));
vi.mock('@/components/celebration/DailyAutomationPanel', () => ({ default: () => null }));
vi.mock('@/lib/celebrationPosts', () => ({
  createCelebrationPost: vi.fn(),
  deleteCelebrationPost: vi.fn(),
  fetchAllCelebrationsForStaff: vi.fn(async () => []),
  setCelebrationPublished: vi.fn(),
}));
vi.mock('@/lib/celebrationSocial', () => ({
  celebrationShareUrl: () => 'https://nethajividhyalayam.org/events',
  buildFacebookShareUrl: (url: string, caption: string) => `${url}?caption=${caption}`,
  hasFacebookDeliveryFailed: () => false,
  socialPostingStatus: vi.fn(async () => ({ configured: true, facebookReady: true, instagramReady: true })),
  socialPostingConfigured: vi.fn(async () => true),
  fetchSocialDeliveries: vi.fn(async () => []),
  saveCelebrationArtwork: vi.fn(async () => undefined),
  sendCelebrationSocial: vi.fn(async () => []),
  validateSocialSelection: () => null,
  socialCaption: (_en: string, _ta: string, language: string) => language,
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: { signInWithPassword: vi.fn(), signOut: vi.fn() },
    functions: { invoke: vi.fn() },
    from: () => ({ select: () => ({ order: async () => ({ data: [], error: null }) }) }),
  },
}));

import StaffPublishPanel from '@/components/celebration/StaffPublishPanel';

afterEach(cleanup);

const draft = draftFromPreset('pongal');

it('Social Media Auto-Post starts enabled with Facebook and Instagram selected', () => {
  render(<StaffPublishPanel draft={draft} />);
  expect(screen.getByRole('switch', { name: 'Social Media Auto-Post' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Post to Facebook' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Post to Instagram' })).toBeChecked();
  expect(screen.getByRole('button', { name: /Publish to Website & Social Media/i })).toBeInTheDocument();
});

it('staff can still switch Social Media Auto-Post off before publishing', () => {
  render(<StaffPublishPanel draft={draft} />);
  const toggle = screen.getByRole('switch', { name: 'Social Media Auto-Post' });
  fireEvent.click(toggle);
  expect(toggle).not.toBeChecked();
  expect(screen.queryByRole('checkbox', { name: 'Post to Facebook' })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Publish Celebration' })).toBeInTheDocument();
});
