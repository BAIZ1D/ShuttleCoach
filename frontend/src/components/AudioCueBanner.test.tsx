import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AudioCueBanner } from './AudioCueBanner';

describe('AudioCueBanner', () => {
  it('renders nothing when cue is null', () => {
    const { container } = render(<AudioCueBanner cue={null} />);
    expect(container.firstChild).toBeNull();
    expect(screen.queryByTestId('audio-cue-banner')).not.toBeInTheDocument();
  });

  it('renders high-contrast non-blocking visual cue banner when cue is provided', () => {
    render(
      <AudioCueBanner
        cue={{ id: 1, text: 'Cross drop', usedFallback: true }}
      />
    );

    const banner = screen.getByTestId('audio-cue-banner');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveAttribute('role', 'status');
    expect(banner).toHaveAttribute('aria-live', 'polite');
    expect(banner.className).toContain('pointer-events-none');
    expect(banner.className).toContain('z-[70]');
    expect(banner.className).toContain('max-w-safe-toast');
    expect(banner.className).toContain('top-safe-toast');
    expect(banner.className).toContain('rounded-2xl');

    const cueText = screen.getByText('Cross drop');
    expect(cueText.className).toContain('line-clamp-2');
    expect(cueText.className).not.toContain('whitespace-nowrap');
    expect(banner.innerHTML).not.toContain('whitespace-nowrap');
    expect(banner).toHaveTextContent(/visual cue/i);
  });

  it('renders Warm-Neutral Light toast in Green theme and Matte Broadcast Slate toast in Dark theme with zero #FACC15', () => {
    const cue = { id: 2, text: 'Smash to Back Right', usedFallback: false };
    const { container, rerender } = render(
      <AudioCueBanner cue={cue} theme="green" />
    );

    const banner = screen.getByTestId('audio-cue-banner');
    expect(banner.className).toContain('bg-stone-50/95');
    expect(banner.className).toContain('border-emerald-700');
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(<AudioCueBanner cue={cue} theme="dark" />);

    expect(banner.className).toContain('bg-slate-950/95');
    expect(banner.className).toContain('border-emerald-500');
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
