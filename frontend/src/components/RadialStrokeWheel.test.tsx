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

  it('renders a responsive 2-column bottom sheet with all 10 core strokes (0..9) plus full-width Serve Start (10)', () => {
    const { container } = render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', {
      name: /select incoming shot/i,
    });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain('items-end');

    const sheetPanel = screen.getByTestId('stroke-sheet-panel');
    expect(sheetPanel.className).toContain('max-h-[85dvh]');
    expect(sheetPanel.className).toContain('overflow-y-auto');

    // No hardcoded 328px radial container
    expect(container.innerHTML).not.toContain('328px');

    const grid = screen.getByTestId('stroke-grid');
    expect(grid.className).toContain('grid-cols-2');

    expect(STROKE_OPTIONS).toHaveLength(11);
    for (const option of STROKE_OPTIONS) {
      const btn = screen.getByTestId(`stroke-option-${option.code}`);
      expect(btn).toBeInTheDocument();
      expect(btn.className).toContain('min-w-[48px]');
      expect(btn.className).toContain('min-h-[48px]');
    }

    const serveStartBtn = screen.getByTestId('stroke-option-10');
    expect(serveStartBtn.className).toContain('w-full');

    const closeBtn = screen.getByRole('button', {
      name: /close stroke picker/i,
    });
    expect(closeBtn.className).toContain('min-w-[48px]');
    expect(closeBtn.className).toContain('min-h-[48px]');
  });

  it('renders natural grassroots stroke names and localized headers in EN, ID, MS, and TH', () => {
    const { rerender } = render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={0}
        language="id"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Pukulan Datang')).toBeInTheDocument();
    expect(screen.getByText('Pilih Pukulan')).toBeInTheDocument();
    expect(screen.getByTestId('stroke-option-0')).toHaveTextContent('Smes');
    expect(screen.getByTestId('stroke-option-1')).toHaveTextContent('Dropshot');
    expect(screen.getByTestId('stroke-option-4')).toHaveTextContent('Netting');
    expect(screen.getByTestId('stroke-option-10')).toHaveTextContent(
      'Mulai Servis'
    );

    rerender(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={0}
        language="ms"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByTestId('stroke-option-0')).toHaveTextContent('Smesy');
    expect(screen.getByTestId('stroke-option-4')).toHaveTextContent('Jaring');

    rerender(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={0}
        language="th"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.getByText('ลูกที่พุ่งมา')).toBeInTheDocument();
    expect(screen.getByTestId('stroke-option-0')).toHaveTextContent('ตบ');
    expect(screen.getByTestId('stroke-option-1')).toHaveTextContent('หยอด');
    expect(screen.getByTestId('stroke-option-4')).toHaveTextContent('หน้าเน็ต');
    expect(screen.getByTestId('stroke-option-10')).toHaveTextContent(
      'เริ่มเสิร์ฟ'
    );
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

  it('renders Warm-Neutral Light chrome in Green theme and Matte Broadcast Slate in Dark theme with zero #FACC15', () => {
    const { container, rerender } = render(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        theme="green"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const sheetPanel = screen.getByTestId('stroke-sheet-panel');
    expect(sheetPanel.className).toContain('bg-stone-50/95');
    expect(screen.getByTestId('stroke-option-2').className).toContain(
      'bg-emerald-700'
    );
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <RadialStrokeWheel
        isOpen={true}
        selectedCode={2}
        theme="dark"
        onSelect={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(sheetPanel.className).toContain('bg-slate-900/95');
    expect(screen.getByTestId('stroke-option-2').className).toContain(
      'bg-emerald-600'
    );
    expect(container.innerHTML).not.toContain('#FACC15');
  });
});
