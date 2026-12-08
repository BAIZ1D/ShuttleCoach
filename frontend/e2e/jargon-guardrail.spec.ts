import { expect, test } from '@playwright/test';
import {
  closeSurface,
  LANGUAGES,
  openSurface,
  setLanguageAndTheme,
  SURFACES,
  waitForAppReady,
} from './helpers/navigation';

interface BannedPattern {
  label: string;
  regex: RegExp;
}

const BANNED_PATTERNS: readonly BannedPattern[] = [
  { label: 'DLT', regex: /\bDLT\b/ },
  { label: 'homography', regex: /\bhomography\b/i },
  { label: 'TTS', regex: /\bTTS\b/ },
  { label: 'Tier-2', regex: /\bTier-?2\b/i },
  { label: 'PII', regex: /\bPII\b/ },
  { label: 'Acting Score', regex: /Acting Score/i },
  { label: 'Ball Round', regex: /Ball Round/i },
  { label: 'AUDIO-01', regex: /AUDIO-01/i },
  { label: 'v2 Preview', regex: /v2\s*Preview/i },
  { label: '(v2)', regex: /\(v2\)/i },
  { label: 'Test v2 Staging Handshake', regex: /Test v2 Staging Handshake/i },
  { label: 'raw INA/MAS/THA code', regex: /\b(INA|MAS|THA)\b/ },
];

function findJargonViolations(
  text: string,
  lang: string,
  surface: string
): string[] {
  const violations: string[] = [];
  for (const pattern of BANNED_PATTERNS) {
    const match = pattern.regex.exec(text);
    if (match) {
      const idx = match.index;
      const start = Math.max(0, idx - 24);
      const end = Math.min(text.length, idx + match[0].length + 24);
      const snippet = text.slice(start, end).replace(/\s+/g, ' ').trim();
      violations.push(
        `[${lang}/${surface}] matched "${pattern.label}" (${match[0]}) in snippet: "...${snippet}..."`
      );
    }
  }
  return violations;
}

test.describe('Zero-Jargon Localization Guardrail (QA-02)', () => {
  test.setTimeout(90_000);

  test('renders zero banned engineering/internal jargon across EN/ID/MS/TH and all 8 UI surfaces', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await waitForAppReady(page);

    const allViolations: string[] = [];

    for (const lang of LANGUAGES) {
      await test.step(`language: ${lang}`, async () => {
        await setLanguageAndTheme(page, lang, 'green');

        for (const surface of SURFACES) {
          await test.step(`surface: ${surface}`, async () => {
            await openSurface(page, surface);
            const bodyText = await page.evaluate(() => document.body.innerText);
            allViolations.push(...findJargonViolations(bodyText, lang, surface));
            await closeSurface(page, surface);
          });
        }
      });
    }

    expect(
      allViolations,
      `Found banned engineering/internal jargon in rendered UI:\n${allViolations.join('\n')}`
    ).toEqual([]);
  });
});
