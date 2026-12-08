import { expect, type Page } from '@playwright/test';

export const LANGUAGES = ['EN', 'ID', 'MS', 'TH'] as const;
export type LanguageCode = (typeof LANGUAGES)[number];

export const THEMES = ['green', 'dark'] as const;
export type ThemeMode = (typeof THEMES)[number];

export const SURFACES = [
  'main',
  'coaching-drawer',
  'shot-selector',
  'settings-drawer',
  'calibration-modal',
  'drill-plan-modal',
  'live-camera-dock',
  'video-analysis-dock',
] as const;
export type AppSurface = (typeof SURFACES)[number];

export async function waitForAppReady(page: Page): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('court-stage')).toBeVisible();
  await expect(page.getByTestId('coaching-peek-bar')).toBeVisible();
  await expect(
    page.locator('[data-testid="coaching-peek-bar"] button[aria-expanded]')
  ).toBeVisible();
}

export async function openSettingsDrawer(page: Page): Promise<void> {
  const settingsBtn = page.locator('header button[aria-label]').last();
  await settingsBtn.click();
  await expect(page.getByTestId('settings-drawer-panel')).toBeVisible();
}

export async function closeSettingsDrawer(page: Page): Promise<void> {
  await page.getByTestId('settings-close-btn').click();
  await expect(page.getByTestId('settings-drawer-panel')).toBeHidden();
}

export async function setLanguageAndTheme(
  page: Page,
  lang: LanguageCode,
  theme: ThemeMode
): Promise<void> {
  await openSettingsDrawer(page);
  await page
    .getByTestId('language-selector-section')
    .getByRole('button', { name: lang, exact: true })
    .click();
  await page.getByTestId(`theme-btn-${theme}`).click();
  await closeSettingsDrawer(page);
}

export async function openSurface(
  page: Page,
  surface: AppSurface
): Promise<void> {
  switch (surface) {
    case 'main':
      return;

    case 'coaching-drawer':
      await page
        .locator('[data-testid="coaching-peek-bar"] button[aria-expanded="false"]')
        .click();
      await expect(page.getByTestId('coaching-drawer-content')).toBeVisible();
      return;

    case 'shot-selector':
      await page.locator('[data-testid="court-action-strip"] button').first().click();
      await expect(page.getByTestId('stroke-sheet-panel')).toBeVisible();
      await expect(page.getByTestId('stroke-grid')).toBeVisible();
      return;

    case 'settings-drawer':
      await openSettingsDrawer(page);
      return;

    case 'calibration-modal':
      await openSettingsDrawer(page);
      await page.getByTestId('open-calibration-btn').click();
      await expect(page.getByTestId('calibration-canvas')).toBeVisible();
      await expect(page.getByTestId('calibration-footer-actions')).toBeVisible();
      return;

    case 'drill-plan-modal':
      await openSettingsDrawer(page);
      await page.getByTestId('open-drill-plan-btn').click();
      await expect(page.getByTestId('weakness-total-badge')).toBeVisible();
      return;

    case 'live-camera-dock':
      await openSettingsDrawer(page);
      await page.getByTestId('open-live-camera-btn').click();
      await expect(page.getByTestId('live-camera-dock')).toBeVisible();
      return;

    case 'video-analysis-dock':
      await openSettingsDrawer(page);
      await page.getByTestId('open-video-analysis-btn').click();
      await expect(page.getByTestId('video-analysis-dock')).toBeVisible();
      return;
  }
}

export async function closeSurface(
  page: Page,
  surface: AppSurface
): Promise<void> {
  switch (surface) {
    case 'main':
      return;

    case 'coaching-drawer':
      await page.locator('section[role="region"] button[aria-expanded="true"]').click();
      await expect(page.getByTestId('coaching-drawer-content')).toBeHidden();
      return;

    case 'shot-selector':
      await page.locator('[data-testid="stroke-sheet-panel"] button').first().click();
      await expect(page.getByTestId('stroke-sheet-panel')).toBeHidden();
      return;

    case 'settings-drawer':
      await closeSettingsDrawer(page);
      return;

    case 'calibration-modal':
      await page.getByTestId('calibration-close-btn').click();
      await expect(page.getByTestId('calibration-canvas')).toBeHidden();
      return;

    case 'drill-plan-modal':
      await page.getByTestId('drill-plan-close-btn').click();
      await expect(page.getByTestId('weakness-total-badge')).toBeHidden();
      return;

    case 'live-camera-dock': {
      const stopBtn = page.getByTestId('dock-stop');
      if (await stopBtn.isVisible()) {
        await stopBtn.click();
      } else {
        await page.getByTestId('dock-close').click();
      }
      await expect(page.getByTestId('live-camera-dock')).toBeHidden();
      await expect(page.getByTestId('media-dock-mini-player')).toBeHidden();
      return;
    }

    case 'video-analysis-dock':
      await page.getByTestId('dock-close').click();
      await expect(page.getByTestId('video-analysis-dock')).toBeHidden();
      await expect(page.getByTestId('video-rally-stepper')).toBeHidden();
      return;
  }
}
