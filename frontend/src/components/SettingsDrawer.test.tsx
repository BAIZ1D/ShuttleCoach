import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SettingsDrawer } from './SettingsDrawer';

function makeProps(overrides = {}) {
  return {
    isOpen: true,
    actingScore: 10,
    opponentScore: 8,
    ballRound: 3,
    incomingCode: 2,
    language: 'en' as const,
    theme: 'green' as const,
    independentShuttle: false,
    onClose: vi.fn(),
    onSetActingScore: vi.fn(),
    onSetOpponentScore: vi.fn(),
    onSetBallRound: vi.fn(),
    onSelectStroke: vi.fn(),
    onSetLanguage: vi.fn(),
    onSetTheme: vi.fn(),
    onSetIndependentShuttle: vi.fn(),
    onResetRally: vi.fn(),
    onResetSettings: vi.fn(),
    ...overrides,
  };
}

describe('SettingsDrawer', () => {
  it('renders Demo Engine pill and clamps score steppers to 0..30', () => {
    const onSetActingScore = vi.fn();
    const onSetOpponentScore = vi.fn();

    render(
      <SettingsDrawer
        {...makeProps({
          actingScore: 30,
          opponentScore: 0,
          onSetActingScore,
          onSetOpponentScore,
        })}
      />
    );

    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Demo Engine'
    );

    fireEvent.click(screen.getByLabelText('Increase Acting Score'));
    expect(onSetActingScore).toHaveBeenCalledWith(30);

    fireEvent.click(screen.getByLabelText('Decrease Opponent Score'));
    expect(onSetOpponentScore).toHaveBeenCalledWith(0);
  });

  it('toggles Serve Start (Round 1), language, theme, and independent shuttle', () => {
    const onSetBallRound = vi.fn();
    const onSetLanguage = vi.fn();
    const onSetTheme = vi.fn();
    const onSetIndependentShuttle = vi.fn();

    render(
      <SettingsDrawer
        {...makeProps({
          onSetBallRound,
          onSetLanguage,
          onSetTheme,
          onSetIndependentShuttle,
        })}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /serve start/i }));
    expect(onSetBallRound).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: 'ID' }));
    expect(onSetLanguage).toHaveBeenCalledWith('id');

    fireEvent.click(
      screen.getByRole('button', { name: /high-contrast dark/i })
    );
    expect(onSetTheme).toHaveBeenCalledWith('dark');

    fireEvent.click(
      screen.getByRole('button', { name: /incoming shuttle drag/i })
    );
    expect(onSetIndependentShuttle).toHaveBeenCalledWith(true);
  });

  it('requires inline two-tap confirmation for Reset Settings', () => {
    const onResetSettings = vi.fn();
    render(<SettingsDrawer {...makeProps({ onResetSettings })} />);

    fireEvent.click(screen.getByRole('button', { name: /reset settings/i }));
    expect(onResetSettings).not.toHaveBeenCalled();
    expect(
      screen.getByText(/restore default english language/i)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm reset/i }));
    expect(onResetSettings).toHaveBeenCalledTimes(1);
  });
});
