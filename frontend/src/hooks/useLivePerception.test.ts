import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  shouldEmitDrillPose,
  useLivePerception,
  type LiveRadarUpdate,
} from './useLivePerception';

describe('useLivePerception', () => {
  const originalMediaDevices = navigator.mediaDevices;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: originalMediaDevices,
    });
    vi.restoreAllMocks();
  });

  it('sets cameraStatus to unavailable without throwing when navigator.mediaDevices is missing', async () => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: undefined,
    });

    const onRadarUpdate = vi.fn<(update: LiveRadarUpdate) => void>();
    const { result } = renderHook(() =>
      useLivePerception({
        homography: null,
        onRadarUpdate,
      })
    );

    await act(async () => {
      await result.current.startCamera(null);
    });

    expect(result.current.cameraStatus).toBe('unavailable');
    expect(result.current.errorMessage).toBeTruthy();
  });

  it('sets cameraStatus to denied when getUserMedia rejects with NotAllowedError', async () => {
    const deniedError = new DOMException('Permission denied', 'NotAllowedError');
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockRejectedValue(deniedError),
      },
    });

    const onRadarUpdate = vi.fn<(update: LiveRadarUpdate) => void>();
    const { result } = renderHook(() =>
      useLivePerception({
        homography: null,
        onRadarUpdate,
      })
    );

    await act(async () => {
      await result.current.startCamera(null);
    });

    expect(result.current.cameraStatus).toBe('denied');
    expect(result.current.errorMessage).toMatch(/denied/i);
  });

  it('startDemo advances synthetic shuttle frames, fires HitInflectionDetector -> classifyKinematic, and invokes onRadarUpdate', async () => {
    const classifyKinematic = vi.fn().mockResolvedValue({
      probabilities: [0.05, 0.05, 0.7, 0.05, 0.05, 0.02, 0.02, 0.02, 0.02, 0.02],
      predictedClass: 2,
      latencyMs: 3.5,
    });
    const onRadarUpdate = vi.fn<(update: LiveRadarUpdate) => void>();

    const { result, unmount } = renderHook(() =>
      useLivePerception({
        homography: null,
        onRadarUpdate,
        predictor: { classifyKinematic },
      })
    );

    act(() => {
      result.current.startDemo();
    });

    expect(result.current.cameraStatus).toBe('demo');

    // Advance enough ticks for parabolic/triangle trajectory to reverse vy and trigger hit inflection
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1800);
    });

    expect(classifyKinematic).toHaveBeenCalled();
    expect(onRadarUpdate).toHaveBeenCalled();
    expect(result.current.hitCount).toBeGreaterThanOrEqual(1);
    expect(result.current.lastDetectedStroke?.code).toBe(2);

    const lastCall = onRadarUpdate.mock.calls.at(-1)?.[0];
    expect(lastCall).toBeDefined();
    expect(lastCall!.playerX).toBeGreaterThanOrEqual(0);
    expect(lastCall!.playerY).toBeGreaterThanOrEqual(0);
    expect(lastCall!.shuttleX).toBeTypeOf('number');
    expect(lastCall!.shuttleY).toBeTypeOf('number');
    expect(
      lastCall!.shuttleX !== lastCall!.playerX ||
        lastCall!.shuttleY !== lastCall!.playerY
    ).toBe(true);
    expect(lastCall!.incomingStrokeCode).toBe(2);

    unmount();
  });

  it('setMode("drill") and setDrillFeedStroke(4) updates onRadarUpdate with the manual feed stroke', () => {
    const onRadarUpdate = vi.fn<(update: LiveRadarUpdate) => void>();

    const { result } = renderHook(() =>
      useLivePerception({
        homography: null,
        onRadarUpdate,
      })
    );

    act(() => {
      result.current.setMode('drill');
      result.current.setDrillFeedStroke(4);
    });

    expect(result.current.mode).toBe('drill');
    expect(result.current.drillFeedStroke).toBe(4);
    expect(onRadarUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        incomingStrokeCode: 4,
      })
    );
  });

  it('shouldEmitDrillPose allows initial pose and throttles subsequent ticks by >= 150ms AND >= 0.12m displacement', () => {
    const origin = { xM: 2.5, yM: 3.3 };

    // Initial pose (lastPos === null) always emits immediately
    expect(shouldEmitDrillPose(1000, 0, origin, null)).toBe(true);

    // Too soon (100ms < 150ms) even with large movement (0.5m) -> throttled
    expect(
      shouldEmitDrillPose(1100, 1000, { xM: 3.0, yM: 3.3 }, origin)
    ).toBe(false);

    // Enough time (200ms >= 150ms) but displacement too small (0.05m < 0.12m) -> throttled
    expect(
      shouldEmitDrillPose(1200, 1000, { xM: 2.55, yM: 3.3 }, origin)
    ).toBe(false);

    // Both thresholds met (150ms elapsed and 0.15m moved) -> emits
    expect(
      shouldEmitDrillPose(1150, 1000, { xM: 2.65, yM: 3.3 }, origin)
    ).toBe(true);
  });
});
