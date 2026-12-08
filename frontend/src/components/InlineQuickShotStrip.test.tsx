import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  getLocalizedStrokeName,
  t,
  type TranslationKey,
} from '../i18n/translations';
import type { Language } from '../types/tactical';
import {
  InlineQuickShotStrip,
  QUICK_SHOT_ORDER,
} from './InlineQuickShotStrip';

const EXPECTED_ORDER = [0, 2, 1, 4, 5, 3, 10, 6, 7, 8, 9] as const;

const PHASE19_KEYS: readonly TranslationKey[] = [
  'action.allShots',
  'action.openAllShotsAria',
  'action.quickShotStripAria',
  'video.cameraAngleLabel',
  'video.angleCourtLevel',
  'video.angleHighAngle',
  'video.errorOffline',
  'video.errorServerUnreachable',
  'video.errorInvalidFile',
  'video.errorProcessingFailed',
];

const BANNED_JARGON =
  /\b(FastAPI|HTTP|502|CORS|Tier-2|API|localhost|DLT|homography|PII|TTS)\b|\(v2 Preview\)/i;

describe('InlineQuickShotStrip', () => {
  it('renders all 11 stroke chips in exact live-match frequency order', () => {
    expect(QUICK_SHOT_ORDER).toEqual(EXPECTED_ORDER);

    render(
      <InlineQuickShotStrip
        selectedCode={2}
        theme="green"
        language="en"
        onSelect={vi.fn()}
      />
    );

    const strip = screen.getByTestId('inline-shot-strip');
    const buttons = Array.from(strip.querySelectorAll('button'));
    expect(buttons).toHaveLength(11);

    const testIds = buttons.map((btn) => btn.getAttribute('data-testid'));
    expect(testIds).toEqual(
      EXPECTED_ORDER.map((code) => `inline-shot-chip-${code}`)
    );

    const labels = buttons.map((btn) => btn.textContent?.trim());
    expect(labels).toEqual(
      EXPECTED_ORDER.map((code) => getLocalizedStrokeName(code, 'en'))
    );
  });

  it('marks only the selected chip aria-pressed="true" and invokes onSelect immediately on click', () => {
    const onSelect = vi.fn();
    render(
      <InlineQuickShotStrip
        selectedCode={1}
        theme="green"
        language="en"
        onSelect={onSelect}
      />
    );

    for (const code of EXPECTED_ORDER) {
      const chip = screen.getByTestId(`inline-shot-chip-${code}`);
      expect(chip).toHaveAttribute(
        'aria-pressed',
        code === 1 ? 'true' : 'false'
      );
    }

    fireEvent.click(screen.getByTestId('inline-shot-chip-0'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(0);

    fireEvent.click(screen.getByTestId('inline-shot-chip-10'));
    expect(onSelect).toHaveBeenCalledTimes(2);
    expect(onSelect).toHaveBeenLastCalledWith(10);
  });

  it('renders localized stroke names and Phase 19 copy across all 4 languages with zero banned jargon', () => {
    const languages: readonly Language[] = ['en', 'id', 'ms', 'th'];

    for (const lang of languages) {
      const { unmount } = render(
        <InlineQuickShotStrip
          selectedCode={0}
          theme="dark"
          language={lang}
          onSelect={vi.fn()}
        />
      );

      const strip = screen.getByTestId('inline-shot-strip');
      expect(strip).toHaveAttribute(
        'aria-label',
        t('action.quickShotStripAria', lang)
      );

      for (const code of EXPECTED_ORDER) {
        const chip = screen.getByTestId(`inline-shot-chip-${code}`);
        const expectedLabel = getLocalizedStrokeName(code, lang);
        expect(chip).toHaveTextContent(expectedLabel);
        expect(expectedLabel).not.toMatch(BANNED_JARGON);
      }

      for (const key of PHASE19_KEYS) {
        const copy = t(key, lang);
        expect(copy.trim().length).toBeGreaterThan(0);
        expect(copy).not.toMatch(BANNED_JARGON);
      }

      unmount();
    }
  });

  it('smoothly scrolls active chip into view when selectedCode changes and guards undefined scrollIntoView', () => {
    const { rerender } = render(
      <InlineQuickShotStrip
        selectedCode={0}
        theme="green"
        language="en"
        onSelect={vi.fn()}
      />
    );

    const targetChip = screen.getByTestId('inline-shot-chip-9');
    const scrollIntoViewMock = vi.fn();
    targetChip.scrollIntoView = scrollIntoViewMock;

    rerender(
      <InlineQuickShotStrip
        selectedCode={9}
        theme="green"
        language="en"
        onSelect={vi.fn()}
      />
    );

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });

    // Guard when scrollIntoView is undefined (jsdom default)
    const unmockedChip = screen.getByTestId('inline-shot-chip-5');
    (unmockedChip as { scrollIntoView?: unknown }).scrollIntoView = undefined;

    expect(() => {
      rerender(
        <InlineQuickShotStrip
          selectedCode={5}
          theme="green"
          language="en"
          onSelect={vi.fn()}
        />
      );
    }).not.toThrow();
  });
});
