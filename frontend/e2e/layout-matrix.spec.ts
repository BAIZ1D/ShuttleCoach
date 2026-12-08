import { test } from '@playwright/test';
import { assertLayoutGeometry } from './helpers/geometry';
import {
  closeSurface,
  LANGUAGES,
  openSurface,
  setLanguageAndTheme,
  SURFACES,
  THEMES,
  waitForAppReady,
} from './helpers/navigation';
import {
  applySafeAreaInsets,
  verifyOrFallbackSafeArea,
  VIEWPORT_PROFILES,
} from './helpers/safeArea';

for (const profile of VIEWPORT_PROFILES) {
  test.describe(`Layout matrix @ ${profile.name} (${profile.width}x${profile.height})`, () => {
    test.setTimeout(90_000);

    for (const theme of THEMES) {
      test(`${theme} theme across EN/ID/MS/TH and all 8 UI surfaces`, async ({
        page,
      }) => {
        await page.setViewportSize({
          width: profile.width,
          height: profile.height,
        });
        await applySafeAreaInsets(page, profile.insets);
        await waitForAppReady(page);
        await verifyOrFallbackSafeArea(page, profile.insets);

        for (const lang of LANGUAGES) {
          await test.step(`${lang} / ${theme}`, async () => {
            await setLanguageAndTheme(page, lang, theme);

            for (const surface of SURFACES) {
              await test.step(`surface: ${surface}`, async () => {
                await openSurface(page, surface);
                await assertLayoutGeometry(page, {
                  safeTop: profile.insets.top,
                  safeBottom: profile.insets.bottom,
                  surfaceName: `${profile.name}/${theme}/${lang}/${surface}`,
                });
                await closeSurface(page, surface);
              });
            }
          });
        }
      });
    }
  });
}
