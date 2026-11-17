import { describe, expect, it, vi } from 'vitest';
import type { ITacticalPredictor, TacticalQuery, TacticalRecommendation } from '../types/tactical';
import { MockTacticalPredictor } from './mockPredictor';
import { OnnxTacticalPredictor, type WorkerInboundMessage, type WorkerOutboundMessage } from './onnxPredictor';

function makeQuery(overrides: Partial<TacticalQuery> = {}): TacticalQuery {
  return {
    player_x_m: 2.59,
    player_y_m: 3.35,
    opponent_x_m: 2.59,
    opponent_y_m: 10.05,
    incoming_core_type_code: 2,
    incoming_landing_x_m: 2.59,
    incoming_landing_y_m: 3.35,
    incoming_landing_zone: 10,
    acting_score: 5,
    opponent_score: 4,
    ball_round: 3,
    persona: 'Neutral',
    ...overrides,
  };
}

class FakeWorker {
  onmessage: ((ev: MessageEvent<WorkerOutboundMessage>) => void) | null = null;
  onerror: ((ev: ErrorEvent) => void) | null = null;
  posted: WorkerInboundMessage[] = [];
  terminated = false;

  postMessage(msg: WorkerInboundMessage): void {
    this.posted.push(msg);
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(data: WorkerOutboundMessage): void {
    this.onmessage?.({ data } as MessageEvent<WorkerOutboundMessage>);
  }

  emitError(message = 'Wasm load failed'): void {
    this.onerror?.({ message } as ErrorEvent);
  }
}

describe('OnnxTacticalPredictor', () => {
  it('Test 1: delegates to MockTacticalPredictor during warming state before READY', async () => {
    const worker = new FakeWorker();
    const fallback = new MockTacticalPredictor();
    const fallbackSpy = vi.spyOn(fallback, 'predict');

    const predictor = new OnnxTacticalPredictor(
      () => worker as unknown as Worker,
      fallback
    );

    expect(predictor.getStatus()).toBe('warming');
    const rec = await predictor.predict(makeQuery());
    expect(rec.primary.stroke_name).toBeTruthy();
    expect(fallbackSpy).toHaveBeenCalledTimes(1);
    expect(worker.posted).toHaveLength(0);
  });

  it('Test 2: transitions to ready on READY, notifies subscribers, and updates lastLatencyMs', async () => {
    const worker = new FakeWorker();
    const fallback = new MockTacticalPredictor();
    const predictor = new OnnxTacticalPredictor(
      () => worker as unknown as Worker,
      fallback
    );

    const statuses: string[] = [];
    const unsubscribe = predictor.subscribeStatus((s) => statuses.push(s));

    worker.emit({ type: 'READY' });
    expect(predictor.getStatus()).toBe('ready');
    expect(statuses).toEqual(['ready']);

    const mockRec: TacticalRecommendation = await fallback.predict(makeQuery());
    const promise = predictor.predict(makeQuery({ player_x_m: 1.5 }));

    expect(worker.posted).toHaveLength(1);
    const req = worker.posted[0];
    expect(req.type).toBe('PREDICT');

    worker.emit({
      type: 'RESULT',
      id: req.id,
      recommendation: mockRec,
      latencyMs: 14.2,
    });

    const result = await promise;
    expect(result).toEqual(mockRec);
    expect(predictor.getLastLatencyMs()).toBe(14.2);

    unsubscribe();
  });

  it('Test 3: coalesces rapid consecutive predict() calls via latest-wins queue', async () => {
    const worker = new FakeWorker();
    const fallback = new MockTacticalPredictor();
    const predictor = new OnnxTacticalPredictor(
      () => worker as unknown as Worker,
      fallback
    );
    worker.emit({ type: 'READY' });

    const rec1 = await fallback.predict(makeQuery({ player_x_m: 1.0 }));
    const rec3 = await fallback.predict(makeQuery({ player_x_m: 3.0 }));

    // Fire 3 rapid requests while Worker is busy with the 1st
    const p1 = predictor.predict(makeQuery({ player_x_m: 1.0 }));
    const p2 = predictor.predict(makeQuery({ player_x_m: 2.0 }));
    const p3 = predictor.predict(makeQuery({ player_x_m: 3.0 }));

    // Only 1st request should be in-flight
    expect(worker.posted).toHaveLength(1);
    const firstMsg = worker.posted[0];
    expect(firstMsg.type).toBe('PREDICT');
    if (firstMsg.type === 'PREDICT') {
      expect(firstMsg.query.player_x_m).toBe(1.0);
    }

    // Complete 1st request
    worker.emit({
      type: 'RESULT',
      id: firstMsg.id,
      recommendation: rec1,
      latencyMs: 12,
    });

    await expect(p1).resolves.toEqual(rec1);

    // Intermediate query (2.0) was dropped; only latest (3.0) is dispatched next
    expect(worker.posted).toHaveLength(2);
    const secondMsg = worker.posted[1];
    expect(secondMsg.type).toBe('PREDICT');
    if (secondMsg.type === 'PREDICT') {
      expect(secondMsg.query.player_x_m).toBe(3.0);
    }

    worker.emit({
      type: 'RESULT',
      id: worker.posted[1].id,
      recommendation: rec3,
      latencyMs: 11,
    });

    await expect(p2).resolves.toEqual(rec3);
    await expect(p3).resolves.toEqual(rec3);
  });

  it('Test 4: transitions to fallback on Worker ERROR and delegates without rejecting', async () => {
    const worker = new FakeWorker();
    const fallback: ITacticalPredictor = new MockTacticalPredictor();
    const fallbackSpy = vi.spyOn(fallback, 'predict');

    const predictor = new OnnxTacticalPredictor(
      () => worker as unknown as Worker,
      fallback
    );

    worker.emit({ type: 'ERROR', message: 'Failed to load .wasm' });
    expect(predictor.getStatus()).toBe('fallback');

    const rec = await predictor.predict(makeQuery());
    expect(rec.primary).toBeDefined();
    expect(fallbackSpy).toHaveBeenCalledTimes(1);
  });
});
