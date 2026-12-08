import { useCallback, useState } from 'react';

export type MediaDockMode = 'none' | 'camera' | 'video';

export type MediaDockState = 'expanded' | 'minimized';

export interface CameraLaunchRequest {
  id: number;
  mode?: 'live' | 'drill';
  drillStroke?: number;
}

export interface OpenCameraOptions {
  mode?: 'live' | 'drill';
  drillStroke?: number;
}

export function useMediaDockController() {
  const [activeMode, setActiveMode] = useState<MediaDockMode>('none');
  const [dockState, setDockState] = useState<MediaDockState>('expanded');
  const [cameraLaunch, setCameraLaunch] = useState<CameraLaunchRequest>({
    id: 0,
  });

  const openCamera = useCallback((options?: OpenCameraOptions) => {
    setActiveMode('camera');
    setDockState('expanded');
    if (options?.mode !== undefined || options?.drillStroke !== undefined) {
      setCameraLaunch((prev) => ({
        id: prev.id + 1,
        mode: options.mode,
        drillStroke: options.drillStroke,
      }));
    }
  }, []);

  const openVideo = useCallback(() => {
    setActiveMode('video');
    setDockState('expanded');
  }, []);

  const minimize = useCallback(() => {
    setDockState('minimized');
  }, []);

  const expand = useCallback(() => {
    setDockState('expanded');
  }, []);

  const close = useCallback(() => {
    setActiveMode('none');
    setDockState('expanded');
  }, []);

  return {
    activeMode,
    dockState,
    cameraLaunch,
    openCamera,
    openVideo,
    minimize,
    expand,
    close,
  };
}
