import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useMediaDockController } from './useMediaDockController';

describe('useMediaDockController', () => {
  it('starts closed with expanded dockState and cameraLaunch.id === 0', () => {
    const { result } = renderHook(() => useMediaDockController());

    expect(result.current.activeMode).toBe('none');
    expect(result.current.dockState).toBe('expanded');
    expect(result.current.cameraLaunch).toEqual({ id: 0 });
  });

  it('re-expands an active minimized camera session without incrementing cameraLaunch.id when openCamera() has no options', () => {
    const { result } = renderHook(() => useMediaDockController());

    act(() => {
      result.current.openCamera();
    });

    expect(result.current.activeMode).toBe('camera');
    expect(result.current.dockState).toBe('expanded');
    expect(result.current.cameraLaunch.id).toBe(0);

    act(() => {
      result.current.minimize();
    });
    expect(result.current.dockState).toBe('minimized');

    act(() => {
      result.current.openCamera();
    });
    expect(result.current.activeMode).toBe('camera');
    expect(result.current.dockState).toBe('expanded');
    expect(result.current.cameraLaunch.id).toBe(0);
  });

  it('increments cameraLaunch.id with drill options when openCamera({ mode, drillStroke }) is called', () => {
    const { result } = renderHook(() => useMediaDockController());

    act(() => {
      result.current.openCamera({ mode: 'drill', drillStroke: 4 });
    });

    expect(result.current.activeMode).toBe('camera');
    expect(result.current.dockState).toBe('expanded');
    expect(result.current.cameraLaunch).toEqual({
      id: 1,
      mode: 'drill',
      drillStroke: 4,
    });

    act(() => {
      result.current.minimize();
      result.current.expand();
    });
    expect(result.current.dockState).toBe('expanded');
    expect(result.current.cameraLaunch.id).toBe(1);
  });

  it('enforces a single active mode when switching from camera to video via openVideo()', () => {
    const { result } = renderHook(() => useMediaDockController());

    act(() => {
      result.current.openCamera();
      result.current.minimize();
    });
    expect(result.current.activeMode).toBe('camera');
    expect(result.current.dockState).toBe('minimized');

    act(() => {
      result.current.openVideo();
    });
    expect(result.current.activeMode).toBe('video');
    expect(result.current.dockState).toBe('expanded');
  });

  it('resets activeMode to none and dockState to expanded on close()', () => {
    const { result } = renderHook(() => useMediaDockController());

    act(() => {
      result.current.openVideo();
      result.current.minimize();
    });
    expect(result.current.activeMode).toBe('video');
    expect(result.current.dockState).toBe('minimized');

    act(() => {
      result.current.close();
    });
    expect(result.current.activeMode).toBe('none');
    expect(result.current.dockState).toBe('expanded');
  });
});
