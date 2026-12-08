import type { Page } from '@playwright/test';

export interface SafeAreaInsets {
  top: number;
  bottom: number;
  left?: number;
  right?: number;
}

export interface ViewportProfile {
  name: string;
  width: number;
  height: number;
  insets: SafeAreaInsets;
}

/**
 * Dual safe-area profiles matching grassroots target hardware:
 * - Standard Android (0/0) on 360x640 and 375x667
 * - Notched iOS (47/34) on 390x844 and 428x926
 */
export const VIEWPORT_PROFILES: readonly ViewportProfile[] = [
  {
    name: '360x640-android',
    width: 360,
    height: 640,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  },
  {
    name: '375x667-android',
    width: 375,
    height: 667,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
  },
  {
    name: '390x844-ios-notch',
    width: 390,
    height: 844,
    insets: { top: 47, bottom: 34, left: 0, right: 0 },
  },
  {
    name: '428x926-ios-notch',
    width: 428,
    height: 926,
    insets: { top: 47, bottom: 34, left: 0, right: 0 },
  },
] as const;

/**
 * Applies native Chromium CDP safe-area inset overrides so CSS
 * `env(safe-area-inset-*)` evaluates without altering production markup.
 */
export async function applySafeAreaInsets(
  page: Page,
  insets: SafeAreaInsets
): Promise<boolean> {
  try {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', {
      insets: {
        top: insets.top,
        bottom: insets.bottom,
        left: insets.left ?? 0,
        right: insets.right ?? 0,
      },
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Verifies that Chromium applied the requested top safe-area inset on `<header>`.
 * Falls back to injecting CSS rules targeting Tailwind `safe-area-inset-*`
 * classes only if CDP emulation did not take effect.
 */
export async function verifyOrFallbackSafeArea(
  page: Page,
  insets: SafeAreaInsets
): Promise<void> {
  if (insets.top <= 0 && insets.bottom <= 0) {
    return;
  }

  const headerPaddingTop = await page.evaluate(() => {
    const header = document.querySelector('header');
    if (!header) return 0;
    return Number.parseFloat(window.getComputedStyle(header).paddingTop) || 0;
  });

  if (headerPaddingTop >= insets.top - 0.5) {
    return;
  }

  const rules: string[] = [];
  if (insets.top > 0) {
    rules.push(
      `[class*="safe-area-inset-top"] { padding-top: max(0.75rem, ${insets.top}px) !important; }`
    );
  }
  if (insets.bottom > 0) {
    rules.push(
      `[class*="safe-area-inset-bottom"] { padding-bottom: max(0.75rem, ${insets.bottom}px) !important; }`
    );
  }
  if (rules.length === 0) {
    return;
  }

  await page.addStyleTag({
    content: rules.join('\n'),
  });
}
