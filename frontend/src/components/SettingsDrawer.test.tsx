import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Language } from '../types/tactical';
import { SettingsDrawer } from './SettingsDrawer';

const FORBIDDEN_JARGON = [
  'Acting Score',
  'Ball Round',
  'DLT',
  'homography',
  'TTS',
  'Tier-2',
  'PII',
  '(v2',
  '(v2 Preview)',
];

function makeProps(overrides = {}) {
  return {
    isOpen: true,
    actingScore: 10,
    opponentScore: 8,
    ballRound: 3,
    incomingCode: 2,
    language: 'en' as Language,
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
  it('places the 4-language switcher prominently near the top before score steppers', () => {
    render(<SettingsDrawer {...makeProps()} />);

    const languageSection = screen.getByTestId('language-selector-section');
    const scoreGrid = screen.getByTestId('score-steppers-grid');
    expect(
      languageSection.compareDocumentPosition(scoreGrid) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    for (const label of ['EN', 'ID', 'MS', 'TH']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
  });

  it('renders zero forbidden jargon strings across all 4 languages (EN, ID, MS, TH)', () => {
    const languages: Language[] = ['en', 'id', 'ms', 'th'];

    for (const lang of languages) {
      const { container, unmount } = render(
        <SettingsDrawer
          {...makeProps({
            language: lang,
            offlineState: 'ready',
            remoteModelVersion: '1.2.0',
            weaknessCount: 4,
            isCalibrated: true,
            voiceStatus: 'ready',
            voiceEnabled: true,
            telemetryOptIn: true,
          })}
        />
      );

      const text = container.textContent ?? '';
      for (const term of FORBIDDEN_JARGON) {
        expect(text).not.toContain(term);
      }
      unmount();
    }
  });

  it('renders 4-state engine-status-pill, latency pill, update notice, and clamps score steppers to 0..30', () => {
    const onSetActingScore = vi.fn();
    const onSetOpponentScore = vi.fn();
    const onApplyUpdate = vi.fn();

    const { rerender } = render(
      <SettingsDrawer
        {...makeProps({
          actingScore: 30,
          opponentScore: 0,
          offlineState: 'preview',
          latencyMs: 24.6,
          updateAvailable: true,
          onApplyUpdate,
          onSetActingScore,
          onSetOpponentScore,
        })}
      />
    );

    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Quick Coach'
    );
    expect(screen.getByTestId('settings-latency-pill')).toHaveTextContent(
      '25 ms'
    );

    const updateBanner = screen.getByTestId('sw-update-banner');
    expect(updateBanner).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(onApplyUpdate).toHaveBeenCalledTimes(1);

    expect(screen.getByText('My Score')).toBeInTheDocument();
    expect(screen.getByText('Opponent Score')).toBeInTheDocument();
    expect(screen.getByText('Rally Shot #')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Increase my score'));
    expect(onSetActingScore).toHaveBeenCalledWith(30);

    fireEvent.click(screen.getByLabelText('Decrease opponent score'));
    expect(onSetOpponentScore).toHaveBeenCalledWith(0);

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'warming',
          latencyMs: null,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Loading Coach…'
    );
    expect(
      screen.queryByTestId('settings-latency-pill')
    ).not.toBeInTheDocument();

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'ready',
          latencyMs: 12.1,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Offline Ready'
    );

    rerender(
      <SettingsDrawer
        {...makeProps({
          offlineState: 'offline',
          latencyMs: 14.4,
        })}
      />
    );
    expect(screen.getByTestId('engine-status-pill')).toHaveTextContent(
      'Offline Mode'
    );
  });

  it('toggles Serve Start (Shot 1), language, theme, and independent shuttle', () => {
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

    fireEvent.click(screen.getByRole('button', { name: /broadcast dark/i }));
    expect(onSetTheme).toHaveBeenCalledWith('dark');

    fireEvent.click(screen.getByRole('button', { name: /shuttle marker/i }));
    expect(onSetIndependentShuttle).toHaveBeenCalledWith(true);
  });

  it('requires inline two-tap confirmation for Reset Settings with Confirm Reset and Keep Settings', () => {
    const onResetSettings = vi.fn();
    render(<SettingsDrawer {...makeProps({ onResetSettings })} />);

    fireEvent.click(screen.getByRole('button', { name: /reset settings/i }));
    expect(onResetSettings).not.toHaveBeenCalled();
    expect(
      screen.getByText(
        /restore default english language, all playstyles, and tournament green court/i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /keep settings/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm reset/i }));
    expect(onResetSettings).toHaveBeenCalledTimes(1);
  });

  it('defaults Online Sync practice stats to OFF, toggles it, renders localized incoming shot options, and uses plain-language camera/drill/video labels', () => {
    const onSetTelemetryOptIn = vi.fn();
    const onOpenVideoAnalysis = vi.fn();
    const onOpenCalibration = vi.fn();
    const onOpenLiveCamera = vi.fn();
    const onOpenDrillPlan = vi.fn();

    const { rerender } = render(
      <SettingsDrawer
        {...makeProps({
          onSetTelemetryOptIn,
          onOpenVideoAnalysis,
          onOpenCalibration,
          onOpenLiveCamera,
          onOpenDrillPlan,
          remoteModelVersion: '1.0',
        })}
      />
    );

    const scoreGrid = screen.getByTestId('score-steppers-grid');
    expect(scoreGrid.className).toContain('grid-cols-1');
    expect(scoreGrid.className).toContain('sm:grid-cols-2');

    const incomingSelect = screen.getByLabelText('Incoming Shot');
    expect(incomingSelect.className).toContain('text-base');
    expect(incomingSelect.className).not.toContain('text-sm');
    expect(incomingSelect).toHaveTextContent('Smash');
    expect(incomingSelect).toHaveTextContent('Net Shot');

    expect(screen.getByText('Online Sync')).toBeInTheDocument();
    expect(
      screen.getByText(/no personal data or device ids saved/i)
    ).toBeInTheDocument();
    const telemetryBtn = screen.getByRole('button', {
      name: /share anonymous practice stats: off/i,
    });
    expect(telemetryBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(telemetryBtn);
    expect(onSetTelemetryOptIn).toHaveBeenCalledWith(true);

    expect(screen.getByText('Live Camera Coach')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Court Line Setup' }));
    expect(onOpenCalibration).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Start Live Camera' }));
    expect(onOpenLiveCamera).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Practice Drills')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Open Practice Drills' })
    );
    expect(onOpenDrillPlan).toHaveBeenCalledTimes(1);

    expect(screen.getByText('Match Video Analysis')).toBeInTheDocument();
    expect(
      screen.getByText(/mp4 or mov clip, up to 50 mb/i)
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: 'Analyze Match Video' })
    );
    expect(onOpenVideoAnalysis).toHaveBeenCalledTimes(1);

    // Verify localized labels & incoming stroke options in ID and TH
    rerender(<SettingsDrawer {...makeProps({ language: 'id' })} />);
    expect(screen.getByText('Skor Saya')).toBeInTheDocument();
    expect(screen.getByText('Pukulan Reli #')).toBeInTheDocument();
    expect(screen.getByLabelText('Pukulan Datang')).toHaveTextContent('Smes');
    expect(screen.getByLabelText('Pukulan Datang')).toHaveTextContent(
      'Netting'
    );

    rerender(<SettingsDrawer {...makeProps({ language: 'th' })} />);
    expect(screen.getByText('คะแนนของฉัน')).toBeInTheDocument();
    expect(screen.getByLabelText('ลูกที่พุ่งมา')).toHaveTextContent('ตบ');
    expect(screen.getByLabelText('ลูกที่พุ่งมา')).toHaveTextContent('หน้าเน็ต');
  });

  it('displays voice coaching toggle (default OFF), Test Voice button, and localized voice status pill', () => {
    const onToggleVoice = vi.fn();
    const onTestVoice = vi.fn();

    const { rerender } = render(
      <SettingsDrawer
        {...makeProps({
          voiceEnabled: false,
          voiceStatus: 'fallback-visual',
          onToggleVoice,
          onTestVoice,
        })}
      />
    );

    expect(screen.getByText('Voice Coaching')).toBeInTheDocument();
    expect(screen.getByTestId('voice-status-pill')).toHaveTextContent(
      'Visual & Vibrate Only'
    );

    const toggleBtn = screen.getByRole('button', { name: /voice cues: off/i });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(onToggleVoice).toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole('button', { name: /test voice/i }));
    expect(onTestVoice).toHaveBeenCalledTimes(1);

    rerender(
      <SettingsDrawer
        {...makeProps({
          voiceEnabled: true,
          voiceStatus: 'ready',
          onToggleVoice,
          onTestVoice,
        })}
      />
    );

    expect(screen.getByTestId('voice-status-pill')).toHaveTextContent(
      'Voice Ready'
    );
    expect(
      screen.getByRole('button', { name: /voice cues: on/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders Warm-Neutral Light chrome in Green theme, Matte Broadcast Slate in Dark theme, and zero #FACC15', () => {
    const { container, rerender } = render(
      <SettingsDrawer
        {...makeProps({
          theme: 'green',
          offlineState: 'ready',
          ballRound: 1,
          independentShuttle: true,
          voiceEnabled: true,
        })}
      />
    );

    const greenPanel = screen.getByTestId('settings-drawer-panel');
    expect(greenPanel.className).toContain('bg-stone-50/95');
    expect(greenPanel.className).toContain('text-slate-900');

    const greenStatusPill = screen.getByTestId('engine-status-pill');
    expect(greenStatusPill.className).toContain('bg-emerald-50');
    expect(greenStatusPill.className).toContain('text-emerald-800');
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <SettingsDrawer
        {...makeProps({
          theme: 'dark',
          offlineState: 'ready',
          ballRound: 1,
          independentShuttle: true,
          voiceEnabled: true,
        })}
      />
    );

    const darkPanel = screen.getByTestId('settings-drawer-panel');
    expect(darkPanel.className).toContain('bg-slate-900');
    expect(darkPanel.className).toContain('text-slate-100');

    const darkStatusPill = screen.getByTestId('engine-status-pill');
    expect(darkStatusPill.className).toContain('text-emerald-300');
    expect(container.innerHTML).not.toContain('#FACC15');
  });

  it('displays localized Running active-session badges for active camera and video docks without #FACC15 or jargon', () => {
    const { container, rerender } = render(
      <SettingsDrawer {...makeProps({ activeDockMode: 'none' })} />
    );

    expect(
      screen.queryByTestId('camera-dock-active-badge')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('video-dock-active-badge')
    ).not.toBeInTheDocument();

    rerender(
      <SettingsDrawer
        {...makeProps({ activeDockMode: 'camera', language: 'en' })}
      />
    );
    expect(screen.getByTestId('camera-dock-active-badge')).toHaveTextContent(
      'Running'
    );
    expect(
      screen.queryByTestId('video-dock-active-badge')
    ).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <SettingsDrawer
        {...makeProps({ activeDockMode: 'video', language: 'id' })}
      />
    );
    expect(screen.getByTestId('video-dock-active-badge')).toHaveTextContent(
      'Aktif'
    );
    expect(
      screen.queryByTestId('camera-dock-active-badge')
    ).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain('#FACC15');

    rerender(
      <SettingsDrawer
        {...makeProps({
          activeDockMode: 'camera',
          language: 'th',
          theme: 'dark',
        })}
      />
    );
    expect(screen.getByTestId('camera-dock-active-badge')).toHaveTextContent(
      'กำลังทำงาน'
    );
    expect(container.innerHTML).not.toContain('#FACC15');
    for (const term of FORBIDDEN_JARGON) {
      expect(container.textContent ?? '').not.toContain(term);
    }
  });
});
