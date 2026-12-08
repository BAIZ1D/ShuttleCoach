import { expect, test } from '@playwright/test';
import { openSurface, waitForAppReady } from './helpers/navigation';

declare global {
  interface Window {
    __e2eInitialVideo?: HTMLVideoElement | null;
    __e2eStream?: MediaStream | null;
  }
}

test.describe('Persistent Media Dock E2E (QA-02)', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
  });

  test('Live Camera preserves strict <video> DOM identity and live MediaStream across minimize/expand until Stop', async ({
    page,
  }) => {
    await waitForAppReady(page);
    await openSurface(page, 'live-camera-dock');

    // Verify <video> is mounted and capture a direct DOM element reference
    const videoLocator = page.getByTestId('live-camera-video');
    await expect(videoLocator).toBeAttached();

    const capturedInitial = await page.evaluate(() => {
      const el = document.querySelector<HTMLVideoElement>(
        '[data-testid="live-camera-video"]'
      );
      window.__e2eInitialVideo = el;
      return Boolean(el);
    });
    expect(capturedInitial).toBe(true);

    // Start fake Chromium camera stream -> should auto-minimize to compact mini-player
    await page.getByTestId('live-camera-start-btn').click();
    await expect(page.getByTestId('media-dock-mini-player')).toBeVisible();

    const assertLiveIdentity = async (stage: string) => {
      const state = await page.evaluate(() => {
        const el = document.querySelector<HTMLVideoElement>(
          '[data-testid="live-camera-video"]'
        );
        const stream = el?.srcObject;
        const isMediaStream = stream instanceof MediaStream;
        const tracks = isMediaStream ? stream.getVideoTracks() : [];
        if (isMediaStream && !window.__e2eStream) {
          window.__e2eStream = stream;
        }
        return {
          sameDomNode: el !== null && el === window.__e2eInitialVideo,
          isMediaStream,
          trackCount: tracks.length,
          firstTrackState: tracks[0]?.readyState ?? null,
        };
      });

      expect(state.sameDomNode, `[${stage}] <video> DOM node identity (===)`).toBe(
        true
      );
      expect(state.isMediaStream, `[${stage}] srcObject is MediaStream`).toBe(true);
      expect(
        state.trackCount,
        `[${stage}] active video track count`
      ).toBeGreaterThanOrEqual(1);
      expect(state.firstTrackState, `[${stage}] track readyState`).toBe('live');
    };

    await assertLiveIdentity('after auto-minimize');

    // Expand back to full dock without remounting <video> or dropping stream
    await page.getByTestId('dock-expand').click();
    await expect(page.getByTestId('live-camera-dock')).toBeVisible();
    await assertLiveIdentity('after expand');

    // Minimize again without remounting <video> or dropping stream
    await page.getByTestId('dock-minimize').click();
    await expect(page.getByTestId('media-dock-mini-player')).toBeVisible();
    await assertLiveIdentity('after re-minimize');

    // Stop camera -> mini-player closes and all MediaStream tracks end
    await page.getByTestId('dock-stop').click();
    await expect(page.getByTestId('media-dock-mini-player')).toBeHidden();
    await expect(page.getByTestId('live-camera-dock')).toBeHidden();

    const trackStatesAfterStop = await page.evaluate(() => {
      const stream = window.__e2eStream;
      if (!stream) return [];
      return stream.getVideoTracks().map((track) => track.readyState);
    });
    expect(trackStatesAfterStop.length).toBeGreaterThanOrEqual(1);
    for (const readyState of trackStatesAfterStop) {
      expect(readyState).toBe('ended');
    }
  });

  test('Video Analysis Try Sample Rally auto-collapses to stepper, syncs court pucks, preserves timeline on expand, and keeps court state on close', async ({
    page,
  }) => {
    await waitForAppReady(page);
    await openSurface(page, 'video-analysis-dock');

    // Trigger deterministic offline Sample Rally
    await page.getByTestId('video-try-sample-btn').click();
    await expect(page.getByTestId('video-rally-stepper')).toBeVisible();

    const stepperLabel = page.getByTestId('stepper-label');
    const prevBtn = page.getByTestId('stepper-prev');
    const nextBtn = page.getByTestId('stepper-next');
    const playerPuck = page.getByTestId('puck-player');

    // Shot 1/4 loaded and stepper bounds active
    await expect(stepperLabel).toContainText('1/4');
    await expect(prevBtn).toBeDisabled();
    await expect(nextBtn).toBeEnabled();

    const pos1 = await playerPuck.getAttribute('transform');
    expect(pos1).toBeTruthy();

    // Step Next -> Shot 2/4 updates player puck position and incoming shot arrow
    await nextBtn.click();
    await expect(stepperLabel).toContainText('2/4');
    await expect(prevBtn).toBeEnabled();

    const pos2 = await playerPuck.getAttribute('transform');
    expect(pos2).toBeTruthy();
    expect(pos2).not.toBe(pos1);
    await expect(page.getByTestId('incoming-shot-arrow')).toBeVisible();

    // Step Prev -> returns to Shot 1/4 and original puck position
    await prevBtn.click();
    await expect(stepperLabel).toContainText('1/4');
    await expect(playerPuck).toHaveAttribute('transform', pos1!);

    // Step Next back to Shot 2/4 and Expand -> 4-shot timeline preserved
    await nextBtn.click();
    await expect(stepperLabel).toContainText('2/4');
    await expect(playerPuck).toHaveAttribute('transform', pos2!);

    await page.getByTestId('dock-expand').click();
    await expect(page.getByTestId('video-analysis-dock')).toBeVisible();
    await expect(
      page.locator('[data-testid="video-analysis-dock"] ul li')
    ).toHaveCount(4);

    // Close dock -> dock detaches while court positions remain intact at Shot 2
    await page.getByTestId('dock-close').click();
    await expect(page.getByTestId('video-analysis-dock')).toBeHidden();
    await expect(page.getByTestId('video-rally-stepper')).toBeHidden();
    await expect(playerPuck).toHaveAttribute('transform', pos2!);
  });

  test('Inline Quick Shot Selector supports 1-tap selection and stays synced with the "All" shot sheet (UX-19-01)', async ({
    page,
  }) => {
    await waitForAppReady(page);

    const strip = page.getByTestId('inline-shot-strip');
    await expect(strip).toBeVisible();
    await expect(
      strip.locator('[data-testid^="inline-shot-chip-"]')
    ).toHaveCount(11);

    // 1-tap Smash directly from Row 4 without opening RadialStrokeWheel
    const smashChip = page.getByTestId('inline-shot-chip-0');
    await smashChip.click();
    await expect(page.getByTestId('stroke-sheet-panel')).toBeHidden();
    await expect(smashChip).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('incoming-shot-label')).toContainText(
      /Smash/i
    );

    // Open full "All" shot sheet, choose Drop (code 1), verify sheet closes and chip syncs
    await page.getByTestId('open-shot-sheet-btn').click();
    await expect(page.getByTestId('stroke-sheet-panel')).toBeVisible();
    await page
      .getByTestId('stroke-grid')
      .getByRole('button', { name: /Drop/i })
      .first()
      .click();
    await expect(page.getByTestId('stroke-sheet-panel')).toBeHidden();
    await expect(page.getByTestId('inline-shot-chip-1')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.getByTestId('incoming-shot-label')).toContainText(
      /Drop/i
    );
  });

  test('Video Analysis online state hides false offline banner, toggles Camera Angle, and moves pucks across full court depth (CV-19-01, CV-19-02)', async ({
    page,
  }) => {
    await waitForAppReady(page);
    await openSurface(page, 'video-analysis-dock');

    // Online browser must never show false offline banner
    await expect(page.getByTestId('video-offline-notice')).toBeHidden();

    // Camera Angle toggle defaults to Court Level and switches cleanly to High Angle
    await expect(page.getByTestId('video-camera-angle-toggle')).toBeVisible();
    const courtLevelBtn = page.getByTestId('camera-angle-court-level');
    const highAngleBtn = page.getByTestId('camera-angle-high-angle');
    await expect(courtLevelBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(highAngleBtn).toHaveAttribute('aria-pressed', 'false');

    await highAngleBtn.click();
    await expect(highAngleBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(courtLevelBtn).toHaveAttribute('aria-pressed', 'false');

    // Load Sample Rally and verify full-depth vertical puck movement across Shot 1 -> Shot 2
    await page.getByTestId('video-try-sample-btn').click();
    await expect(page.getByTestId('video-rally-stepper')).toBeVisible();

    const parseTranslateY = (transform: string | null): number => {
      const match = /translate\(\s*[-+]?\d*\.?\d+[\s,]+([-+]?\d*\.?\d+)\s*\)/.exec(
        transform ?? ''
      );
      expect(match, `Expected SVG translate(x, y), got: ${transform}`).not.toBeNull();
      return Number.parseFloat(match![1]);
    };

    const playerPuck = page.getByTestId('puck-player');
    const opponentPuck = page.getByTestId('puck-opponent');

    const yPlayer1 = parseTranslateY(await playerPuck.getAttribute('transform'));
    const yOpp1 = parseTranslateY(await opponentPuck.getAttribute('transform'));

    await page.getByTestId('stepper-next').click();
    await expect(page.getByTestId('stepper-label')).toContainText('2/4');

    const yPlayer2 = parseTranslateY(await playerPuck.getAttribute('transform'));
    const yOpp2 = parseTranslateY(await opponentPuck.getAttribute('transform'));

    // Both pucks must shift meaningfully in vertical depth (not clustered/clamped at net)
    expect(Math.abs(yPlayer2 - yPlayer1)).toBeGreaterThan(20);
    expect(Math.abs(yOpp2 - yOpp1)).toBeGreaterThan(20);
    // Player remains on near half (larger SVG Y) and opponent on far half (smaller SVG Y)
    expect(yPlayer1).toBeGreaterThan(yOpp1 + 40);
    expect(yPlayer2).toBeGreaterThan(yOpp2 + 40);
  });
});
