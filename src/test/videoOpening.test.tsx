import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VideoBrander from '@/components/celebration/VideoBrander';

vi.mock('@/lib/reelComposer', () => ({
  getReelExportSize: vi.fn(), brandedVideoSize: vi.fn(), drawPhotoReel: vi.fn(), drawReelBranding: vi.fn(), fitMediaRect: vi.fn(), loadReelImage: vi.fn(), recordPhotoReel: vi.fn(),
}));
vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
const props = { source: { url: '', duration: 300 }, title: 'School Event', date: '', style: 'gold' as const, disabled: false, active: true, onBusyChange: vi.fn(), onBranded: vi.fn() };
const opening = { images: [document.createElement('img')], duration: 10, format: 'vertical' as const };

describe('linked photo opening', () => {
  it('automatically enables selected photos and includes them within the 90-second cut', async () => {
    render(<VideoBrander {...props} opening={opening} />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Add photo animation before event video' })).toBeChecked());
    expect(screen.getByLabelText('End time (seconds)')).toHaveValue(80);
    expect(screen.getByRole('status')).toHaveTextContent('Total: 90.0 s');
  });
  it('keeps a manual opt-out when photo settings change, and re-links after clearing and selecting photos', async () => {
    const view = render(<VideoBrander {...props} opening={opening} />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Add photo animation before event video' })).toBeChecked());
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add photo animation before event video' }));
    view.rerender(<VideoBrander {...props} opening={{ ...opening, duration: 15 }} />);
    expect(screen.getByRole('checkbox', { name: 'Add photo animation before event video' })).not.toBeChecked();
    view.rerender(<VideoBrander {...props} />);
    expect(screen.getByRole('checkbox', { name: 'Add photo animation before event video' })).toBeDisabled();
    view.rerender(<VideoBrander {...props} opening={opening} />);
    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Add photo animation before event video' })).toBeChecked());
  });
  it('adjusts the event cut if the linked photo duration increases', async () => {
    const view = render(<VideoBrander {...props} opening={opening} />);
    view.rerender(<VideoBrander {...props} opening={{ ...opening, duration: 15 }} />);
    await waitFor(() => expect(screen.getByLabelText('End time (seconds)')).toHaveValue(75));
    expect(screen.getByRole('status')).toHaveTextContent('Total: 90.0 s');
  });
  it('changes only selected effects without baking or changing the source', () => {
    const onEffectsChange = vi.fn();
    render(<VideoBrander {...props} onEffectsChange={onEffectsChange} />);
    fireEvent.change(screen.getByLabelText('Animated Stickers'), { target: { value: 'sports' } });
    expect(onEffectsChange).toHaveBeenCalledWith({ vibrant: true, stickers: 'sports', side: 'right' });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Vibrant 3D logo-title branding' }));
    expect(onEffectsChange).toHaveBeenLastCalledWith({ vibrant: false, stickers: 'none', side: 'right' });
    expect(props.onBranded).not.toHaveBeenCalled();
    expect(props.source.duration).toBe(300);
  });
});
