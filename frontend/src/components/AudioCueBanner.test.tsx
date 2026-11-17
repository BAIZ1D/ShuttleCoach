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
    expect(banner).toHaveTextContent('Cross drop');
    expect(banner).toHaveTextContent(/visual cue/i);
  });
});
