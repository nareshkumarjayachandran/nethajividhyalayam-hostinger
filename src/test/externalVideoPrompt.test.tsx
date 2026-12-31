import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ExternalVideoPrompt, { EXTERNAL_VIDEO_TOOLS } from '@/components/celebration/ExternalVideoPrompt';
import { CINEMATIC_SCENE_TEMPLATE } from '@/lib/cinematicSceneTemplate';
import { buildExternalVideoPrompt } from '@/lib/externalArtworkPrompt';
const openMenu = () => fireEvent(screen.getByRole('button', { name: /Copy Prompt & Open/ }), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
const prepare = () => {
  render(<ExternalVideoPrompt />);
  fireEvent.click(screen.getByText('AI Video Prompt (Optional)'));
  fireEvent.change(screen.getByLabelText('Video scene prompt'), { target: { value: 'Indian children celebrating with gentle camera movement' } });
  openMenu();
};
describe('external video prompts', () => {
  const writeText = vi.fn();
  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Element.prototype.scrollIntoView = vi.fn();
  });
  it.each(EXTERNAL_VIDEO_TOOLS)('opens $name securely and copies default hidden branding', async ({ name, url }) => {
    prepare();
    expect(screen.getByRole('button', { name: 'Copy Prompt & Open Google Flow', hidden: true })).toBeInTheDocument();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Uniform code' })).toBeChecked();
    expect(screen.getByRole('menuitemcheckbox', { name: 'Footer contact' })).toBeChecked();
    expect(writeText).not.toHaveBeenCalled();
    const item = screen.getByRole('menuitem', { name: `Copy Prompt & Open ${name}` });
    expect(item).toHaveAttribute('href', url);
    expect(item).toHaveAttribute('target', '_blank');
    expect(item).toHaveAttribute('rel', 'noopener noreferrer');
    expect(fireEvent.click(item)).toBe(true);
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const text = writeText.mock.calls[0][0];
    expect(text).toContain('SCHOOL UNIFORM CODE');
    expect(text).toContain('MANDATORY SCHOOL FOOTER');
    expect(text).toContain('VIDEO DIRECTION');
    expect(text).toContain('video frame width');
    expect(screen.getByLabelText('Video scene prompt')).toHaveValue('Indian children celebrating with gentle camera movement');
    expect(screen.getByRole('button', { name: `Copy Prompt & Open ${name}` })).toBeInTheDocument();
  });
  it.each([[false, false], [true, false], [false, true]])('copies only checked additions: uniform %s footer %s', async (uniform, footer) => {
    prepare();
    if (!uniform) fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Uniform code' }));
    if (!footer) fireEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Footer contact' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Prompt & Open Google Flow' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const text = writeText.mock.calls[0][0];
    expect(text.includes('SCHOOL UNIFORM CODE')).toBe(uniform);
    expect(text.includes('MANDATORY SCHOOL FOOTER')).toBe(footer);
  });
  it('keeps navigation available and exposes the full prompt when copying fails', async () => {
    writeText.mockRejectedValue(new Error('blocked'));
    prepare();
    expect(fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Prompt & Open Google Flow' }))).toBe(true);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Automatic copying was blocked'));
    expect((screen.getByLabelText('Full video prompt for manual copying') as HTMLTextAreaElement).value).toContain('MANDATORY SCHOOL FOOTER');
  });
  it('focuses an empty scene instead of opening an external tool', async () => {
    render(<ExternalVideoPrompt />);
    fireEvent.click(screen.getByText('AI Video Prompt (Optional)'));
    openMenu();
    expect(fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Prompt & Open Google Flow' }))).toBe(false);
    await waitFor(() => expect(screen.getByLabelText('Video scene prompt')).toHaveFocus());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a video prompt');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(writeText).not.toHaveBeenCalled();
  });
  it('copies the exact master template without a scene or opening a tool', async () => {
    render(<ExternalVideoPrompt />);
    fireEvent.click(screen.getByText('AI Video Prompt (Optional)'));
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Cinematic Master Template' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(CINEMATIC_SCENE_TEMPLATE));
    expect(screen.getByLabelText('Video scene prompt')).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('No media was sent');
    expect(screen.getByRole('button', { name: 'Copy Prompt & Open Google Flow' })).toBeInTheDocument();
  });
  it('retains the scene and offers manual template copying on clipboard failure', async () => {
    writeText.mockRejectedValue(new Error('blocked'));
    prepare();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Cinematic Master Template' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Automatic copying was blocked'));
    expect(screen.getByLabelText('Full video prompt for manual copying')).toHaveValue(CINEMATIC_SCENE_TEMPLATE);
    expect(screen.getByLabelText('Video scene prompt')).toHaveValue('Indian children celebrating with gentle camera movement');
  });
  it('locks the prompt and menu during video processing', () => {
    render(<ExternalVideoPrompt disabled />);
    expect(screen.getByLabelText('Video scene prompt')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Copy Prompt & Open Google Flow', hidden: true })).toBeDisabled();
  });
  it('builds from the uploaded source, keeps edits on changes and refreshes explicitly', async () => {
    const context = { title: 'Sports Day', date: '2026-12-31', source: { name: 'race.mp4', duration: 120 } };
    const view = render(<ExternalVideoPrompt context={context} />);
    fireEvent.click(screen.getByText('AI Video Prompt (Optional)'));
    fireEvent.click(screen.getByRole('button', { name: 'Build Smart Prompt · Free' }));
    expect((screen.getByLabelText('Video scene prompt') as HTMLTextAreaElement).value).toContain('Sports · medals');
    fireEvent.change(screen.getByLabelText('Video scene prompt'), { target: { value: 'My edited documentary plan' } });
    view.rerender(<ExternalVideoPrompt context={{ ...context, title: 'Christmas' }} />);
    expect(screen.getByLabelText('Video scene prompt')).toHaveValue('My edited documentary plan');
    expect(screen.getByRole('alert')).toHaveTextContent('details changed');
    fireEvent.click(screen.getByRole('button', { name: 'Refresh Smart Prompt · Free' }));
    expect((screen.getByLabelText('Video scene prompt') as HTMLTextAreaElement).value).toContain('Christmas · snow');
    openMenu();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy Prompt & Open Google Flow' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    expect(writeText.mock.calls[0][0]).toContain('SOURCE PRESERVATION');
    expect(writeText.mock.calls[0][0]).toContain('MANDATORY SCHOOL FOOTER');
    expect(screen.getByRole('status')).toHaveTextContent('No video was sent or edited');
  });
  it('explains missing video or title and locks building during processing', () => {
    const view = render(<ExternalVideoPrompt context={{ title: '', date: '' }} />);
    fireEvent.click(screen.getByText('AI Video Prompt (Optional)'));
    fireEvent.click(screen.getByRole('button', { name: 'Build Smart Prompt · Free' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Upload an MP4');
    view.rerender(<ExternalVideoPrompt context={{ title: '', date: '', source: { name: 'x.mp4', duration: 2 } }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Build Smart Prompt · Free' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the event title');
    view.rerender(<ExternalVideoPrompt disabled context={{ title: 'Sports', date: '', source: { name: 'x.mp4', duration: 2 } }} />);
    expect(screen.getByRole('button', { name: 'Build Smart Prompt · Free' })).toBeDisabled();
  });
  it('uses Monday IST uniform and omits all additions for an empty scene', () => {
    const prompt = buildExternalVideoPrompt('School scene', { uniform: true, footer: false }, new Date('2027-01-03T18:30:00Z'));
    expect(prompt).toContain('#FFFFFF');
    expect(prompt).not.toContain('#D77A32');
    expect(prompt).not.toContain('MANDATORY SCHOOL FOOTER');
    expect(buildExternalVideoPrompt(' ', { uniform: true, footer: true })).toBe('');
  });
});
