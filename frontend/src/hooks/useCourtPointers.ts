import { useCallback, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import type { PointerTarget } from '../types/tactical';
import { COURT, clampToHalfCourt, svgToMeters } from '../utils/courtGeometry';

export interface UseCourtPointersOptions {
  svgRef: RefObject<SVGSVGElement | null>;
  onMovePlayer: (xM: number, yM: number) => void;
  onMoveOpponent: (xM: number, yM: number) => void;
  onMoveShuttle?: (xM: number, yM: number) => void;
}

export interface CourtPointerHandlers {
  onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => void;
  onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => void;
  onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => void;
  onPointerCancel: (e: ReactPointerEvent<SVGSVGElement>) => void;
}

function resolvePuckTarget(target: EventTarget | null): PointerTarget | null {
  if (!target || typeof (target as Element).closest !== 'function') {
    return null;
  }
  const puckEl = (target as Element).closest('[data-puck]');
  const attr = puckEl?.getAttribute('data-puck');
  if (attr === 'player' || attr === 'opponent' || attr === 'shuttle') {
    return attr;
  }
  return null;
}

/**
 * Multi-touch PointerEvents hook tracking active pointerIds in a Map
 * for simultaneous dragging of My Position, Opponent Position, and optional Shuttle,
 * plus tap-in-half snapping.
 */
export function useCourtPointers({
  svgRef,
  onMovePlayer,
  onMoveOpponent,
  onMoveShuttle,
}: UseCourtPointersOptions): CourtPointerHandlers {
  const activePointersRef = useRef<Map<number, PointerTarget>>(new Map());

  const dispatchTargetMove = useCallback(
    (target: PointerTarget, rawXM: number, rawYM: number) => {
      if (target === 'player') {
        const clamped = clampToHalfCourt(rawXM, rawYM, 'near');
        onMovePlayer(clamped.xM, clamped.yM);
      } else if (target === 'opponent') {
        const clamped = clampToHalfCourt(rawXM, rawYM, 'far');
        onMoveOpponent(clamped.xM, clamped.yM);
      } else if (target === 'shuttle' && onMoveShuttle) {
        const clamped = clampToHalfCourt(rawXM, rawYM, 'near');
        onMoveShuttle(clamped.xM, clamped.yM);
      }
    },
    [onMoveOpponent, onMovePlayer, onMoveShuttle]
  );

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) {
        return;
      }

      const svgEl = svgRef.current ?? e.currentTarget;
      if (!svgEl || typeof svgEl.getBoundingClientRect !== 'function') {
        return;
      }

      const rect = svgEl.getBoundingClientRect();
      const { xM, yM } = svgToMeters(e.clientX, e.clientY, rect);

      const directPuck = resolvePuckTarget(e.target);
      const target: PointerTarget =
        directPuck ?? (yM <= COURT.netYM ? 'player' : 'opponent');

      activePointersRef.current.set(e.pointerId, target);

      if (typeof svgEl.setPointerCapture === 'function') {
        try {
          svgEl.setPointerCapture(e.pointerId);
        } catch {
          // Safe no-op in jsdom or synthetic events
        }
      }

      dispatchTargetMove(target, xM, yM);
    },
    [dispatchTargetMove, svgRef]
  );

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      const target = activePointersRef.current.get(e.pointerId);
      if (!target) {
        return;
      }
      if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) {
        return;
      }

      const svgEl = svgRef.current ?? e.currentTarget;
      if (!svgEl || typeof svgEl.getBoundingClientRect !== 'function') {
        return;
      }

      const rect = svgEl.getBoundingClientRect();
      const { xM, yM } = svgToMeters(e.clientX, e.clientY, rect);
      dispatchTargetMove(target, xM, yM);
    },
    [dispatchTargetMove, svgRef]
  );

  const releasePointer = useCallback(
    (e: ReactPointerEvent<SVGSVGElement>) => {
      activePointersRef.current.delete(e.pointerId);
      const svgEl = svgRef.current ?? e.currentTarget;
      if (svgEl && typeof svgEl.releasePointerCapture === 'function') {
        try {
          svgEl.releasePointerCapture(e.pointerId);
        } catch {
          // Safe no-op if pointer was not captured
        }
      }
    },
    [svgRef]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: releasePointer,
    onPointerCancel: releasePointer,
  };
}
