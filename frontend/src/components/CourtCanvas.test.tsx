import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CourtCanvas } from './CourtCanvas';

describe('CourtCanvas', () => {
  it('renders BWF singles SVG court with official viewBox and 9 far-court zone labels', () => {
    render(<CourtCanvas theme="green" />);

    const svg = screen.getByRole('img', {
      name: /badminton singles tactical court/i,
    });
    expect(svg).toHaveAttribute('viewBox', '-100 -100 718 1540');
    expect(svg).toHaveAttribute('data-theme', 'green');

    for (let zone = 1; zone <= 9; zone += 1) {
      expect(screen.getByText(String(zone))).toBeInTheDocument();
    }
  });

  it('renders Tournament Green theme colors by default', () => {
    render(<CourtCanvas />);
    const runoff = screen.getByTestId('court-runoff');
    const surface = screen.getByTestId('court-surface');

    expect(runoff).toHaveAttribute('fill', '#14532D');
    expect(surface).toHaveAttribute('fill', '#1B6B3A');
  });

  it('switches to High-Contrast Dark theme colors when theme="dark"', () => {
    render(<CourtCanvas theme="dark" />);
    const runoff = screen.getByTestId('court-runoff');
    const surface = screen.getByTestId('court-surface');

    expect(runoff).toHaveAttribute('fill', '#020617');
    expect(surface).toHaveAttribute('fill', '#0F172A');
  });

  it('renders faint doubles tramlines and singles boundary lines', () => {
    render(<CourtCanvas />);
    expect(screen.getByTestId('doubles-tramlines')).toBeInTheDocument();
    expect(screen.getByTestId('singles-lines')).toBeInTheDocument();
    expect(screen.getByTestId('net-line')).toBeInTheDocument();
  });

  it('never renders duplicate court-stroke-trigger SVG pill', () => {
    render(<CourtCanvas />);
    expect(screen.queryByTestId('court-stroke-trigger')).toBeNull();
  });
});
