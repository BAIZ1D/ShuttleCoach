import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { STROKE_OPTIONS } from '../config/policyConfig';
import { RadialStrokeWheel } from './RadialStrokeWheel';

describe('RadialStrokeWheel', () => {
  it('renders nothing when closed', () => {
    render(
      <RadialStrokeWheel
        isOpen={false}
        selectedCode={2}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders all 10 core BWF strokes (0..9) plus Serve Start (10) when open', () => {
    render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', {
      name: /select incoming stroke/i,
    });
    expect(dialog).toBeInTheDocument();

    expect(STROKE_OPTIONS).toHaveLength(11);
    for (const option of STROKE_OPTIONS) {
      const btn = screen.getByTestId(`stroke-option-${option.code}`);
      expect(btn).toBeInTheDocument();
      expect(btn.className).toContain('min-w-[48px]');
      expect(btn.className).toContain('min-h-[48px]');
    }
  });

  it('dispatches onSelect(code) and closes when a stroke button is clicked', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        onSelect={onSelect}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByTestId('stroke-option-4'));
    expect(onSelect).toHaveBeenCalledWith(4);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('dispatches code 10 when Serve Start is clicked', () => {
    const onSelect = vi.fn();
    const onClose = vi.fn();

    render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        onSelect={onSelect}
        onClose={onClose}
      />
    );

    fireEvent.click(screen.getByTestId('stroke-option-10'));
    expect(onSelect).toHaveBeenCalledWith(10);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes when Escape key is pressed', () => {
    const onClose = vi.fn();

    render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        onSelect={vi.fn()}
        onClose={onClose}
      />
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
