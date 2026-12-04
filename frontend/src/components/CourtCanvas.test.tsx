import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CourtCanvas } from './CourtCanvas';

const EXPECTED_ZONE_TEXTS: Record<number, [string, string]> = {
  1: ['Front', 'Left'],
  2: ['Front', 'Center'],
  3: ['Front', 'Right'],
  4: ['Mid', 'Left'],
  5: ['Mid', 'Center'],
  6: ['Mid', 'Right'],
  7: ['Back', 'Left'],
  8: ['Back', 'Center'],
  9: ['Back', 'Right'],
};

describe('CourtCanvas', () => {
  it('preserves official BWF viewBox and renders 9 two-line plain-language far-court zone labels', () => {
    render(<CourtCanvas theme="green" />);

    const svg = screen.getByRole('img', {
      name: /badminton singles tactical court/i,
    });
    expect(svg).toHaveAttribute('viewBox', '-100 -100 718 1540');
    expect(svg).toHaveAttribute('data-theme', 'green');

    const grid = screen.getByTestId('far-court-grid');
    for (let zone = 1; zone <= 9; zone += 1) {
      const label = within(grid).getByTestId(`zone-label-${zone}`);
      const [line1, line2] = EXPECTED_ZONE_TEXTS[zone];
      expect(label).toHaveTextContent(`${line1}${line2}`);
      expect(label).toHaveAttribute('data-active', 'false');
      expect(within(grid).queryByText(String(zone))).toBeNull();
    }
  });

  it('frames activeTargetZone and marks the corresponding zone label as active', () => {
    render(<CourtCanvas theme="green" activeTargetZone={5} />);

    const frame = screen.getByTestId('active-zone-frame');
    expect(frame).toHaveAttribute('data-zone', '5');
    expect(frame).toHaveAttribute('fill', 'none');

    expect(screen.getByTestId('zone-label-5')).toHaveAttribute(
      'data-active',
      'true'
    );
    for (const zone of [1, 2, 3, 4, 6, 7, 8, 9]) {
      expect(screen.getByTestId(`zone-label-${zone}`)).toHaveAttribute(
        'data-active',
        'false'
      );
    }
  });

  it('renders BWF Broadcast Arena Green palette with solid white lines and dimmed doubles alleys by default', () => {
    render(<CourtCanvas />);

    expect(screen.getByTestId('court-runoff')).toHaveAttribute(
      'fill',
      '#1E293B'
    );
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0D6E5B'
    );

    const alleyDimming = screen.getByTestId('doubles-alley-dimming');
    expect(alleyDimming.querySelectorAll('rect')).toHaveLength(2);

    const doublesLines = screen.getByTestId('doubles-tramlines');
    expect(doublesLines).toHaveAttribute('stroke', '#FFFFFF');
    expect(doublesLines).not.toHaveAttribute('stroke-dasharray');

    const singlesLines = screen.getByTestId('singles-lines');
    expect(singlesLines).toHaveAttribute('stroke', '#FFFFFF');
  });

  it('switches to Night-Arena Deep Emerald palette when theme="dark"', () => {
    render(<CourtCanvas theme="dark" />);

    expect(screen.getByTestId('court-runoff')).toHaveAttribute(
      'fill',
      '#020617'
    );
    expect(screen.getByTestId('court-surface')).toHaveAttribute(
      'fill',
      '#0A3D36'
    );
  });

  it('renders Broadcast Net Band, high-contrast Me/Opp tokens with 48px hit targets, and white shuttlecock silhouette without #FACC15', () => {
    const { container } = render(<CourtCanvas independentShuttle={true} />);

    const netLine = screen.getByTestId('net-line');
    expect(within(netLine).getByTestId('net-mesh-band')).toBeInTheDocument();

    const playerPuck = screen.getByTestId('puck-player');
    expect(playerPuck.querySelector('circle[r="48"]')).not.toBeNull();
    expect(playerPuck.querySelector('circle[fill="#F59E0B"]')).not.toBeNull();
    expect(within(playerPuck).getByText('Me')).toHaveAttribute(
      'fill',
      '#0F172A'
    );

    const oppPuck = screen.getByTestId('puck-opponent');
    expect(oppPuck.querySelector('circle[r="48"]')).not.toBeNull();
    expect(oppPuck.querySelector('circle[fill="#1D4ED8"]')).not.toBeNull();
    expect(within(oppPuck).getByText('Opp')).toHaveAttribute(
      'fill',
      '#FFFFFF'
    );

    const shuttlePuck = screen.getByTestId('puck-shuttle');
    expect(shuttlePuck.querySelector('circle[r="48"]')).not.toBeNull();
    expect(
      within(shuttlePuck).getByTestId('shuttlecock-silhouette')
    ).toBeInTheDocument();

    expect(container.innerHTML.toUpperCase()).not.toContain('#FACC15');
  });

  it('never renders duplicate court-stroke-trigger SVG pill', () => {
    render(<CourtCanvas />);
    expect(screen.queryByTestId('court-stroke-trigger')).toBeNull();
  });
});
