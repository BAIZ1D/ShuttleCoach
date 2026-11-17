import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react';
import { useCourtPointers } from './useCourtPointers';

function createMockSvgRef(
  rect: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> = {
    left: 0,
    top: 0,
    width: 718,
    height: 1540,
  }
): RefObject<SVGSVGElement | null> {
  const setPointerCapture = vi.fn();
  const releasePointerCapture = vi.fn();
  const el = {
    getBoundingClientRect: () => rect as DOMRect,
    setPointerCapture,
    releasePointerCapture,
  } as unknown as SVGSVGElement;

  return { current: el };
}

/**
 * Helper to convert physical meters (xM, yM) to clientX/clientY for the 718x1540 mock SVG rect
 * with viewBox="-100 -100 718 1540" (1m = 100px, origin at (100, 1440)).
 */
function metersToClient(xM: number, yM: number): { clientX: number; clientY: number } {
  return {
    clientX: 100 + xM * 100,
    clientY: 100 + (13.4 - yM) * 100,
  };
}

function createPointerEvent(
  pointerId: number,
  clientX: number,
  clientY: number,
  puckTarget?: 'player' | 'opponent' | 'shuttle'
): ReactPointerEvent<SVGSVGElement> {
  const target = puckTarget
    ? ({
        closest: (selector: string) =>
          selector === '[data-puck]'
            ? { getAttribute: (attr: string) => (attr === 'data-puck' ? puckTarget : null) }
            : null,
      } as unknown as EventTarget)
    : ({
        closest: () => null,
      } as unknown as EventTarget);

  return {
    pointerId,
    clientX,
    clientY,
    target,
    currentTarget: {} as SVGSVGElement,
  } as unknown as ReactPointerEvent<SVGSVGElement>;
}

describe('useCourtPointers', () => {
  it('taps empty near-court space (y <= 6.70m) to snap player clamped to y <= 6.60m', () => {
    const svgRef = createMockSvgRef();
    const onMovePlayer = vi.fn();
    const onMoveOpponent = vi.fn();
    const onMoveShuttle = vi.fn();

    const { result } = renderHook(() =>
      useCourtPointers({
        svgRef,
        onMovePlayer,
        onMoveOpponent,
        onMoveShuttle,
      })
    );

    const { clientX, clientY } = metersToClient(2.59, 6.68);
    act(() => {
      result.current.onPointerDown(createPointerEvent(1, clientX, clientY));
    });

    expect(onMovePlayer).toHaveBeenCalledTimes(1);
    const [xM, yM] = onMovePlayer.mock.calls[0];
    expect(xM).toBeCloseTo(2.59, 2);
    expect(yM).toBeLessThanOrEqual(6.6);
    expect(onMoveOpponent).not.toHaveBeenCalled();
    expect(onMoveShuttle).not.toHaveBeenCalled();
  });

  it('taps empty far-court space (y > 6.70m) to snap opponent clamped to y >= 6.80m', () => {
    const svgRef = createMockSvgRef();
    const onMovePlayer = vi.fn();
    const onMoveOpponent = vi.fn();

    const { result } = renderHook(() =>
      useCourtPointers({
        svgRef,
        onMovePlayer,
        onMoveOpponent,
      })
    );

    const { clientX, clientY } = metersToClient(3.5, 6.75);
    act(() => {
      result.current.onPointerDown(createPointerEvent(1, clientX, clientY));
    });

    expect(onMoveOpponent).toHaveBeenCalledTimes(1);
    const [xM, yM] = onMoveOpponent.mock.calls[0];
    expect(xM).toBeCloseTo(3.5, 2);
    expect(yM).toBeGreaterThanOrEqual(6.8);
    expect(onMovePlayer).not.toHaveBeenCalled();
  });

  it('supports simultaneous multi-touch dragging of player (pointerId 1) and opponent (pointerId 2) without cross-talk', () => {
    const svgRef = createMockSvgRef();
    const onMovePlayer = vi.fn();
    const onMoveOpponent = vi.fn();

    const { result } = renderHook(() =>
      useCourtPointers({
        svgRef,
        onMovePlayer,
        onMoveOpponent,
      })
    );

    const p1Start = metersToClient(1.5, 3.0);
    const p2Start = metersToClient(4.0, 10.0);
    const p1Move = metersToClient(1.8, 4.2);
    const p2Move = metersToClient(3.2, 11.5);

    act(() => {
      result.current.onPointerDown(
        createPointerEvent(1, p1Start.clientX, p1Start.clientY, 'player')
      );
      result.current.onPointerDown(
        createPointerEvent(2, p2Start.clientX, p2Start.clientY, 'opponent')
      );
      result.current.onPointerMove(
        createPointerEvent(1, p1Move.clientX, p1Move.clientY)
      );
      result.current.onPointerMove(
        createPointerEvent(2, p2Move.clientX, p2Move.clientY)
      );
    });

    expect(svgRef.current?.setPointerCapture).toHaveBeenCalledWith(1);
    expect(svgRef.current?.setPointerCapture).toHaveBeenCalledWith(2);

    expect(onMovePlayer).toHaveBeenCalledTimes(2);
    expect(onMovePlayer.mock.calls[1][0]).toBeCloseTo(1.8, 2);
    expect(onMovePlayer.mock.calls[1][1]).toBeCloseTo(4.2, 2);

    expect(onMoveOpponent).toHaveBeenCalledTimes(2);
    expect(onMoveOpponent.mock.calls[1][0]).toBeCloseTo(3.2, 2);
    expect(onMoveOpponent.mock.calls[1][1]).toBeCloseTo(11.5, 2);

    // Release pointer 1, pointer 2 continues moving
    const p2Move2 = metersToClient(2.1, 9.0);
    act(() => {
      result.current.onPointerUp(
        createPointerEvent(1, p1Move.clientX, p1Move.clientY)
      );
      result.current.onPointerMove(
        createPointerEvent(1, p1Start.clientX, p1Start.clientY)
      );
      result.current.onPointerMove(
        createPointerEvent(2, p2Move2.clientX, p2Move2.clientY)
      );
    });

    expect(onMovePlayer).toHaveBeenCalledTimes(2);
    expect(onMoveOpponent).toHaveBeenCalledTimes(3);
    expect(onMoveOpponent.mock.calls[2][0]).toBeCloseTo(2.1, 2);
    expect(onMoveOpponent.mock.calls[2][1]).toBeCloseTo(9.0, 2);
  });

  it('rejects NaN or non-finite coordinates without updating positions', () => {
    const svgRef = createMockSvgRef();
    const onMovePlayer = vi.fn();
    const onMoveOpponent = vi.fn();

    const { result } = renderHook(() =>
      useCourtPointers({
        svgRef,
        onMovePlayer,
        onMoveOpponent,
      })
    );

    act(() => {
      result.current.onPointerDown(createPointerEvent(1, Number.NaN, 500));
      result.current.onPointerDown(createPointerEvent(2, 300, Number.POSITIVE_INFINITY));
    });

    expect(onMovePlayer).not.toHaveBeenCalled();
    expect(onMoveOpponent).not.toHaveBeenCalled();
  });

  it('locks and drags optional shuttle puck on near court', () => {
    const svgRef = createMockSvgRef();
    const onMovePlayer = vi.fn();
    const onMoveOpponent = vi.fn();
    const onMoveShuttle = vi.fn();

    const { result } = renderHook(() =>
      useCourtPointers({
        svgRef,
        onMovePlayer,
        onMoveOpponent,
        onMoveShuttle,
      })
    );

    const start = metersToClient(2.59, 3.35);
    const draggedAcrossNet = metersToClient(1.2, 8.5);

    act(() => {
      result.current.onPointerDown(
        createPointerEvent(3, start.clientX, start.clientY, 'shuttle')
      );
      result.current.onPointerMove(
        createPointerEvent(3, draggedAcrossNet.clientX, draggedAcrossNet.clientY)
      );
    });

    expect(onMoveShuttle).toHaveBeenCalledTimes(2);
    expect(onMoveShuttle.mock.calls[1][0]).toBeCloseTo(1.2, 2);
    expect(onMoveShuttle.mock.calls[1][1]).toBeLessThanOrEqual(6.6);
    expect(onMovePlayer).not.toHaveBeenCalled();
    expect(onMoveOpponent).not.toHaveBeenCalled();
  });
});
