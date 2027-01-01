import { fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import PosterArtworkPanel from '@/components/celebration/PosterArtworkPanel';
const invoke = vi.hoisted(() => vi.fn());
vi.mock('@/integrations/supabase/client', () => ({supabase: {functions: {invoke}}}));
describe('Artwork mode choices', () => {
  const TOOLS = [
    ['Gemini', 'https://gemini.google.com/'],
    ['Bing', 'https://www.bing.com/images/create/ai-image-generator?FORM=IRPGEN'],
    ['ChatGPT', 'https://chatgpt.com/'],
    ['Leonardo AI', 'https://leonardo.ai/'],
    ['Ideogram', 'https://ideogram.ai/'],
    ['Microsoft Designer', 'https://designer.microsoft.com/'],
    ['Canva', 'https://www.canva.com/'],
  ];
  const trigger = () => screen.getByRole('button', { name: /Copy Prompt & Open/ });

  it.each([[true, false], [false, true], [true, true]])('copies hidden branding independently (uniform %s, footer %s)', async (uniform, footer) => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    Element.prototype.scrollIntoView = vi.fn();
    const onPrompt = vi.fn();
    render(<PosterArtworkPanel title="School Day" aiPrompt="Children learning" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={onPrompt} onImageChange={vi.fn()} />);
    fireEvent(trigger(), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    if (!uniform) fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Uniform code' }));
    if (!footer) fireEvent.click(await screen.findByRole('menuitemcheckbox', { name: 'Footer contact' }));
    expect(writeText).not.toHaveBeenCalled();
    expect(document.getElementById('cel-ai-prompt')).toHaveValue('Children learning');
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy Prompt & Open Bing' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledOnce());
    const copied = writeText.mock.calls[0][0];
    expect(copied.includes('SCHOOL UNIFORM CODE')).toBe(uniform);
    expect(copied.includes('MANDATORY SCHOOL FOOTER')).toBe(footer);
    expect(onPrompt).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it.each(TOOLS)('copies the unchanged prompt and opens %s in a new tab on explicit choice', async (name, url) => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText}});
    Element.prototype.scrollIntoView = vi.fn();
    const onImage = vi.fn();
    const onPrompt = vi.fn();
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="Indian children celebrating Republic Day" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={onPrompt} onImageChange={onImage} />);
    fireEvent(trigger(), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    const items = await screen.findAllByRole('menuitem');
    expect(items.map(item => item.getAttribute('aria-label'))).toEqual(TOOLS.map(([tool]) => `Copy Prompt & Open ${tool}`));
    const item = screen.getByRole('menuitem', { name: `Copy Prompt & Open ${name}` });
    expect(item).toHaveAttribute('href', url);
    expect(item).toHaveAttribute('target', '_blank');
    expect(item).toHaveAttribute('rel', 'noopener noreferrer');
    expect(writeText).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
    expect(fireEvent.click(item)).toBe(true);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(`Paste it in ${name}`));
    expect(writeText.mock.calls[0][0]).toContain('Indian children celebrating Republic Day');
    expect(writeText.mock.calls[0][0]).toContain('SCHOOL UNIFORM CODE');
    expect(writeText.mock.calls[0][0]).toContain('MANDATORY SCHOOL FOOTER');
    expect(onImage).not.toHaveBeenCalled();
    expect(onPrompt).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('selects Bing by default and shows its name on the button', () => {
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="Indian children celebrating Republic Day" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Copy Prompt & Open Bing' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy Prompt & Open Gemini' })).not.toBeInTheDocument();
  });

  it('keeps the tool chosen from the list as the button selection', async () => {
    Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText:vi.fn().mockResolvedValue(undefined)}});
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="Indian children celebrating Republic Day" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    fireEvent(screen.getByRole('button', { name: 'Copy Prompt & Open Bing' }), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy Prompt & Open Gemini' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Copy Prompt & Open Gemini' })).toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Copy Prompt & Open Bing' })).not.toBeInTheDocument();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('allows direct tool navigation when copying fails and explains manual copying', async () => {
    Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText:vi.fn().mockRejectedValue(new Error('denied'))}});
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="Indian children celebrating" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    fireEvent(trigger(), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    const item = await screen.findByRole('menuitem', { name: 'Copy Prompt & Open Bing' });
    expect(fireEvent.click(item)).toBe(true);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Automatic copying was blocked'));
    expect(invoke).not.toHaveBeenCalled();
  });

  it('blocks the tool menu for an empty prompt and focuses the prompt field', () => {
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    fireEvent(trigger(), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a poster prompt');
    expect(document.getElementById('cel-ai-prompt')).toHaveFocus();
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument();
    expect(invoke).not.toHaveBeenCalled();
  });

  it('does not wait for clipboard completion before allowing tool navigation', async () => {
    let finishCopy!: () => void;
    const writeText = vi.fn(() => new Promise<void>(resolve => { finishCopy = resolve; }));
    Object.defineProperty(navigator, 'clipboard', {configurable:true,value:{writeText}});
    render(<PosterArtworkPanel title="Republic Day" aiPrompt="Indian children celebrating" formatId="square" artworkMode="ai" onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    fireEvent(trigger(), new MouseEvent('pointerdown', { button: 0, bubbles: true, cancelable: true }));
    const item = await screen.findByRole('menuitem', { name: 'Copy Prompt & Open Bing' });
    expect(fireEvent.click(item)).toBe(true);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    finishCopy();
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Prompt copied'));
  });
  beforeEach(() => invoke.mockReset().mockResolvedValue({data:{imageDataUrl:'data:image/png;base64,test'},error:null}));
  it('toggles logo, title and footer branding independently without uploading or generating artwork', () => {
    const onChange = vi.fn();
    const props = { title: 'School Day', aiPrompt: '', formatId: 'square' as const, artworkMode: 'upload' as const, onArtworkModeChange: vi.fn(), onPromptChange: vi.fn(), onImageChange: vi.fn(), onPhotoBrandingChange: onChange };
    const { rerender } = render(<PosterArtworkPanel {...props} />);
    const logo = screen.getByRole('checkbox', { name: 'School logo' });
    const title = screen.getByRole('checkbox', { name: 'Title' });
    const footer = screen.getByRole('checkbox', { name: 'Footer contacts' });
    const date = screen.getByRole('checkbox', { name: 'Date badge' });
    expect(date).not.toBeChecked();
    fireEvent.click(date);
    expect(onChange).toHaveBeenLastCalledWith('dateBadge', true);
    for (const checkbox of [logo, title, footer]) expect(checkbox).not.toBeChecked();
    fireEvent.click(logo);
    expect(onChange).toHaveBeenLastCalledWith('logo', true);
    fireEvent.click(title);
    expect(onChange).toHaveBeenLastCalledWith('title', true);
    fireEvent.click(footer);
    expect(onChange).toHaveBeenLastCalledWith('footer', true);
    rerender(<PosterArtworkPanel {...props} photoIncludesLogo photoIncludesTitle photoIncludesFooter photoIncludesDateBadge />);
    for (const checkbox of [logo, title, footer, date]) expect(checkbox).toBeChecked();
    fireEvent.click(logo);
    expect(onChange).toHaveBeenLastCalledWith('logo', false);
    expect(onChange).toHaveBeenCalledTimes(5);
    expect(invoke).not.toHaveBeenCalled();
    expect(props.onImageChange).not.toHaveBeenCalled();
    rerender(<PosterArtworkPanel {...props} artworkMode="graphic" photoIncludesLogo photoIncludesTitle photoIncludesFooter photoIncludesDateBadge />);
    expect(screen.queryByRole('checkbox', { name: 'School logo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Title' })).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'Footer contacts' })).not.toBeInTheDocument();
  });
  it('defaults to Classic Graphic Banner without an Auto switch inside Generate AI Photo', () => {
    const onMode=vi.fn();
    render(<PosterArtworkPanel title="World Soil Day" aiPrompt="Indian children gardening" formatId="square" artworkMode="graphic" onArtworkModeChange={onMode} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    const choices = within(screen.getByRole('group', {name:'Artwork option'}));
    expect(choices.getByRole('button', {name:'Classic Graphic Banner'})).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('switch', {name:'Automatic AI generation'})).not.toBeInTheDocument();
    fireEvent.click(choices.getByRole('button', {name:'Generate AI Photo'}));
    expect(onMode).toHaveBeenCalledWith('ai');
    fireEvent.click(choices.getByRole('button', {name:'Upload Campus Photo'}));
    expect(onMode).toHaveBeenCalledWith('upload');
    expect(invoke).not.toHaveBeenCalled();
  });
  it('does not auto-generate AI when switching to AI unless AI is default and Daily 9 AM Auto-Broadcast is ON', () => {
    const onDefault = vi.fn();
    render(<PosterArtworkPanel title="Soil Day" aiPrompt="Children gardening" formatId="square" artworkMode="ai" defaultArtworkMode="graphic" signedIn dailyAutoBroadcastEnabled onSetDefault={onDefault} onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={vi.fn()} />);
    expect(onDefault).not.toHaveBeenCalled();
    expect(invoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', {name:'Set as My Default'}));
    expect(onDefault).toHaveBeenCalledOnce();
    expect(invoke).not.toHaveBeenCalled();
  });
  it('does not auto-generate when AI is default but Daily 9 AM Auto-Broadcast is OFF, while allowing manual generation', async () => {
    const onImage = vi.fn();
    render(<PosterArtworkPanel title="Soil Day" aiPrompt="Children gardening" formatId="square" artworkMode="ai" defaultArtworkMode="ai" signedIn dailyAutoBroadcastEnabled={false} onArtworkModeChange={vi.fn()} onPromptChange={vi.fn()} onImageChange={onImage} />);
    expect(invoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', {name:/^Generate AI Photo$/}).find((button) => !button.closest('[role="group"]'))!);
    await waitFor(() => expect(onImage).toHaveBeenCalledOnce());
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it('auto-generates once when AI is default and Daily 9 AM Auto-Broadcast is ON, without regenerating on edits', async () => {
    const onImage = vi.fn();
    const props = {title:'Soil Day', aiPrompt:'Children gardening', formatId:'square' as const, defaultArtworkMode:'ai' as const, signedIn:true, dailyAutoBroadcastEnabled:true, onArtworkModeChange:vi.fn(), onPromptChange:vi.fn(), onImageChange:onImage, onSetDefault:vi.fn()};
    const {rerender} = render(<PosterArtworkPanel {...props} artworkMode="graphic" />);
    expect(invoke).not.toHaveBeenCalled();
    rerender(<PosterArtworkPanel {...props} artworkMode="ai" />);
    await waitFor(() => expect(onImage).toHaveBeenCalledOnce());
    expect(invoke).toHaveBeenCalledTimes(1);
    rerender(<PosterArtworkPanel {...props} artworkMode="ai" aiPrompt="Children planting flowers" title="New title" />);
    expect(invoke).toHaveBeenCalledTimes(1);
    rerender(<PosterArtworkPanel {...props} artworkMode="graphic" />);
    expect(invoke).toHaveBeenCalledTimes(1);
    rerender(<PosterArtworkPanel {...props} artworkMode="ai" />);
    await waitFor(() => expect(onImage).toHaveBeenCalledTimes(2));
  });
  it('waits for sign-in, default loading, and Daily 9 AM Auto-Broadcast ON before auto-generating', async () => {
    const props = {title:'Soil Day', aiPrompt:'Children gardening', formatId:'square' as const, artworkMode:'ai' as const, defaultArtworkMode:'ai' as const, onArtworkModeChange:vi.fn(), onPromptChange:vi.fn(), onImageChange:vi.fn()};
    const {rerender} = render(<PosterArtworkPanel {...props} signedIn={false} defaultReady={false} dailyAutoBroadcastEnabled={false} />);
    expect(invoke).not.toHaveBeenCalled();
    rerender(<PosterArtworkPanel {...props} signedIn defaultReady dailyAutoBroadcastEnabled={false} />);
    expect(invoke).not.toHaveBeenCalled();
    rerender(<PosterArtworkPanel {...props} signedIn defaultReady dailyAutoBroadcastEnabled />);
    await waitFor(() => expect(props.onImageChange).toHaveBeenCalledOnce());
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it('does not automatically retry a failed generation on rerender', async () => {
    invoke.mockResolvedValue({data:null,error:new Error('Blocked')});
    const props = {title:'Soil Day', aiPrompt:'Children gardening', formatId:'square' as const, artworkMode:'ai' as const, defaultArtworkMode:'ai' as const, signedIn:true, dailyAutoBroadcastEnabled:true, onArtworkModeChange:vi.fn(), onPromptChange:vi.fn(), onImageChange:vi.fn()};
    const {rerender} = render(<PosterArtworkPanel {...props} />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Could not generate AI poster right now.'));
    rerender(<PosterArtworkPanel {...props} title="Updated" />);
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it('supports bulk multi-photo and folder upload without re-working an already active photo', () => {
    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn((f: Blob | MediaSource) => `blob:test/${(f as File).name}`);
    URL.revokeObjectURL = vi.fn();
    const onImage = vi.fn();
    const props = {
      title: 'Soil Day',
      aiPrompt: 'Children gardening',
      formatId: 'square' as const,
      artworkMode: 'upload' as const,
      onArtworkModeChange: vi.fn(),
      onPromptChange: vi.fn(),
      onImageChange: onImage,
    };
    const { container, rerender, unmount } = render(<PosterArtworkPanel {...props} />);
    expect(screen.getByRole('button', { name: 'Bulk Off' })).toBeInTheDocument();
    const folderInput = container.querySelector('input[webkitdirectory]');
    expect(folderInput).toBeInTheDocument();

    const fileA = new File(['a'], 'campus-a.png', { type: 'image/png', lastModified: 100 });
    const fileB = new File(['b'], 'campus-b.png', { type: 'image/png', lastModified: 200 });
    fireEvent.change(folderInput!, { target: { files: [fileA, fileB] } });
    expect(onImage).toHaveBeenCalledTimes(1);
    expect(onImage).toHaveBeenCalledWith('blob:test/campus-a.png');
    expect(screen.getByText('Bulk Photos (1 / 2)')).toBeInTheDocument();

    rerender(<PosterArtworkPanel {...props} backgroundImageUrl="blob:test/campus-a.png" />);
    // Re-selecting the same active photo or re-uploading the exact same files skips redundant work
    fireEvent.click(screen.getAllByRole('option')[0]!);
    expect(onImage).toHaveBeenCalledTimes(1);
    fireEvent.change(folderInput!, { target: { files: [fileA, fileB] } });
    expect(onImage).toHaveBeenCalledTimes(1);

    unmount();
    URL.createObjectURL = origCreate;
    URL.revokeObjectURL = origRevoke;
  });
});
