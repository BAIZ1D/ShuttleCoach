import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CourtCalibrationModal } from './CourtCalibrationModal';
import { HOMOGRAPHY_STORAGE_KEY } from '../perception/homography';

function tapCanvasAt(canvas: HTMLElement, x: number, y: number) {
  // Mock bounding rect to match 640x360 logical frame
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 640,
    height: 360,
    right: 640,
    bottom: 360,
    x: 0,
    y: 0,
    toJSON: () => ({}),
  });
  fireEvent.click(canvas, { clientX: x, clientY: y });
}

describe('CourtCalibrationModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('prompts Far-Left first and advances through all 4 clockwise corners', () => {
    render(
      <CourtCalibrationModal
        isOpen={true}
        onClose={vi.fn()}
        onCalibrated={vi.fn()}
      />
    );

    const dialog = screen.getByRole('dialog', { name: /Court line setup/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog.className).toContain('z-50');
    expect(dialog.className).not.toContain('z-[60]');
    expect(screen.getByText('Court Line Setup')).toBeInTheDocument();
    expect(dialog.textContent).not.toMatch(/DLT|homography|reprojection|\(v2\)/i);

    const footerActions = screen.getByTestId('calibration-footer-actions');
    expect(footerActions.className).toContain('flex-wrap');

    const saveBtn = screen.getByRole('button', { name: /Save Court Setup/i });
    expect(saveBtn.className).toContain('w-full');
    expect(saveBtn.className).toContain('sm:w-auto');

    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /Tap corner 1\/4: Far-Left/i
    );

    const canvas = screen.getByTestId('calibration-canvas');

    tapCanvasAt(canvas, 180, 60);
    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /Tap corner 2\/4: Far-Right/i
    );

    tapCanvasAt(canvas, 460, 60);
    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /Tap corner 3\/4: Near-Right/i
    );

    tapCanvasAt(canvas, 540, 310);
    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /Tap corner 4\/4: Near-Left/i
    );

    tapCanvasAt(canvas, 100, 310);
    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /All 4 corners marked/i
    );
    expect(dialog.textContent).toMatch(/Alignment accuracy:/i);
    expect(dialog.textContent).not.toMatch(/DLT|homography|reprojection|\(v2\)/i);
  });

  it('localizes Court Line Setup into Indonesian with zero jargon', () => {
    render(
      <CourtCalibrationModal
        isOpen={true}
        onClose={vi.fn()}
        onCalibrated={vi.fn()}
        language="id"
      />
    );

    const dialog = screen.getByRole('dialog', { name: /Atur garis lapangan/i });
    expect(screen.getByText('Atur Garis Lapangan')).toBeInTheDocument();
    expect(screen.getByTestId('next-corner-prompt')).toHaveTextContent(
      /Ketuk sudut 1\/4: Kiri Jauh/i
    );
    expect(dialog.textContent).not.toMatch(/DLT|homography|reprojection|\(v2\)/i);
  });

  it('shows inline error on collinear or crossed quad and does not save', () => {
    const onCalibrated = vi.fn();
    render(
      <CourtCalibrationModal
        isOpen={true}
        onClose={vi.fn()}
        onCalibrated={onCalibrated}
      />
    );

    const canvas = screen.getByTestId('calibration-canvas');
    // Bowtie / crossed order: Far-Left, Near-Right, Far-Right, Near-Left
    tapCanvasAt(canvas, 150, 60);
    tapCanvasAt(canvas, 500, 300);
    tapCanvasAt(canvas, 490, 60);
    tapCanvasAt(canvas, 140, 300);

    expect(screen.getByRole('alert')).toHaveTextContent(/clockwise|crossing/i);
    expect(screen.getByRole('button', { name: /Save Court Setup/i })).toBeDisabled();
    expect(window.localStorage.getItem(HOMOGRAPHY_STORAGE_KEY)).toBeNull();
    expect(onCalibrated).not.toHaveBeenCalled();
  });

  it('saves valid 4-corner setup to localStorage and clears it on Reset Corners', () => {
    const onCalibrated = vi.fn();
    const onClose = vi.fn();

    render(
      <CourtCalibrationModal
        isOpen={true}
        onClose={onClose}
        onCalibrated={onCalibrated}
      />
    );

    const canvas = screen.getByTestId('calibration-canvas');
    tapCanvasAt(canvas, 180, 60);
    tapCanvasAt(canvas, 460, 60);
    tapCanvasAt(canvas, 540, 310);
    tapCanvasAt(canvas, 100, 310);

    const saveBtn = screen.getByRole('button', { name: /Save Court Setup/i });
    expect(saveBtn).toBeEnabled();
    fireEvent.click(saveBtn);

    const stored = window.localStorage.getItem(HOMOGRAPHY_STORAGE_KEY);
    expect(stored).not.toBeNull();
    expect(onCalibrated).toHaveBeenCalledWith(true);

    // 1-tap Reset Corners clears localStorage and notifies parent
    fireEvent.click(screen.getByRole('button', { name: /Reset Corners/i }));
    expect(window.localStorage.getItem(HOMOGRAPHY_STORAGE_KEY)).toBeNull();
    expect(onCalibrated).toHaveBeenCalledWith(false);
  });
});
