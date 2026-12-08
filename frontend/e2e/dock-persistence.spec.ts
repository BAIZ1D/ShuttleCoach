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
});
