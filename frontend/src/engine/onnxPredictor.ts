import type {
  ITacticalPredictor,
  TacticalQuery,
  TacticalRecommendation,
} from '../types/tactical';
import { mockPredictor } from './mockPredictor';

export type EngineStatus = 'warming' | 'ready' | 'fallback';
export type StatusListener = (status: EngineStatus) => void;

export interface WorkerInboundMessage {
  type: 'PREDICT';
  id: number;
  query: TacticalQuery;
}

export type WorkerOutboundMessage =
  | { type: 'READY' }
  | {
      type: 'RESULT';
      id: number;
      recommendation: TacticalRecommendation;
      latencyMs: number;
    }
  | { type: 'ERROR'; id?: number; message: string };

interface InFlightRequest {
  id: number;
  query: TacticalQuery;
  resolvers: Array<(rec: TacticalRecommendation) => void>;
}

interface PendingRequest {
  query: TacticalQuery;
  resolvers: Array<(rec: TacticalRecommendation) => void>;
}

function defaultWorkerFactory(): Worker {
  if (typeof Worker === 'undefined') {
    throw new Error('Web Worker is not available in this environment');
  }
  return new Worker(new URL('./onnxWorker.ts', import.meta.url), {
    type: 'module',
  });
}

/**
 * In-browser ONNX predictor backed by a single-threaded Wasm Web Worker,
 * latest-wins request coalescing (D-03), and instant MockTacticalPredictor fallback (D-04).
 */
export class OnnxTacticalPredictor implements ITacticalPredictor {
  private status: EngineStatus = 'warming';
  private lastLatencyMs: number | null = null;
  private nextRequestId = 1;
  private worker: Worker | null = null;
  private inFlight: InFlightRequest | null = null;
  private pending: PendingRequest | null = null;
  private listeners = new Set<StatusListener>();
  private readonly fallbackPredictor: ITacticalPredictor;

  constructor(
    workerFactory: () => Worker = defaultWorkerFactory,
    fallbackPredictor: ITacticalPredictor = mockPredictor
  ) {
    this.fallbackPredictor = fallbackPredictor;

    try {
      this.worker = workerFactory();
      this.worker.onmessage = (event: MessageEvent<WorkerOutboundMessage>) => {
        this.handleWorkerMessage(event.data);
      };
      this.worker.onerror = () => {
        this.transitionToFallback();
      };
    } catch {
      this.status = 'fallback';
    }
  }

  getStatus(): EngineStatus {
    return this.status;
  }

  getLastLatencyMs(): number | null {
    return this.lastLatencyMs;
  }

  subscribeStatus(listener: StatusListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  predict(query: TacticalQuery): Promise<TacticalRecommendation> {
    if (this.status !== 'ready' || !this.worker) {
      return this.fallbackPredictor.predict(query);
    }

    return new Promise<TacticalRecommendation>((resolve) => {
      if (!this.inFlight) {
        this.dispatchToWorker(query, [resolve]);
        return;
      }

      if (this.pending) {
        // Drop intermediate query, keep resolvers so no caller hangs
        this.pending.query = query;
        this.pending.resolvers.push(resolve);
      } else {
        this.pending = { query, resolvers: [resolve] };
      }
    });
  }

  dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.listeners.clear();
    this.inFlight = null;
    this.pending = null;
  }

  private dispatchToWorker(
    query: TacticalQuery,
    resolvers: Array<(rec: TacticalRecommendation) => void>
  ): void {
    if (!this.worker || this.status !== 'ready') {
      void this.resolveWithFallback(query, resolvers);
      return;
    }

    const id = this.nextRequestId;
    this.nextRequestId += 1;
    this.inFlight = { id, query, resolvers };

    const msg: WorkerInboundMessage = { type: 'PREDICT', id, query };
    this.worker.postMessage(msg);
  }

  private handleWorkerMessage(msg: WorkerOutboundMessage): void {
    if (msg.type === 'READY') {
      this.setStatus('ready');
      return;
    }

    if (msg.type === 'ERROR') {
      this.transitionToFallback();
      return;
    }

    if (msg.type === 'RESULT') {
      this.lastLatencyMs = msg.latencyMs;

      if (this.inFlight && this.inFlight.id === msg.id) {
        const completed = this.inFlight;
        this.inFlight = null;
        for (const resolve of completed.resolvers) {
          resolve(msg.recommendation);
        }
      }

      if (this.pending) {
        const next = this.pending;
        this.pending = null;
        this.dispatchToWorker(next.query, next.resolvers);
      }
    }
  }

  private transitionToFallback(): void {
    this.setStatus('fallback');

    if (this.inFlight) {
      const stale = this.inFlight;
      this.inFlight = null;
      void this.resolveWithFallback(stale.query, stale.resolvers);
    }

    if (this.pending) {
      const next = this.pending;
      this.pending = null;
      void this.resolveWithFallback(next.query, next.resolvers);
    }
  }

  private async resolveWithFallback(
    query: TacticalQuery,
    resolvers: Array<(rec: TacticalRecommendation) => void>
  ): Promise<void> {
    const rec = await this.fallbackPredictor.predict(query);
    for (const resolve of resolvers) {
      resolve(rec);
    }
  }

  private setStatus(next: EngineStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.listeners) {
      listener(next);
    }
  }
}

export const onnxPredictor = new OnnxTacticalPredictor();
