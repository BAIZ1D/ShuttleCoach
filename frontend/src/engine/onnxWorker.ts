import * as ort from 'onnxruntime-web';
import type { TacticalQuery } from '../types/tactical';
import { COURT, discretizeZone } from '../utils/courtGeometry';
import {
  applyRegionalBoosts,
  buildLandingCategoricals,
  buildLandingContinuous,
  buildStrokeFeatures,
  buildTacticalRecommendation,
  buildWinProbFeatures,
  sanitizeQuery,
  selectTop3StrokeCodes,
  snapLandingToLegalCourt,
  type CandidateInferenceInput,
} from './onnxFeatures';
import type {
  WorkerInboundMessage,
  WorkerOutboundMessage,
} from './onnxPredictor';

// Configure single-threaded Wasm with self-hosted assets (D-01, D-02)
ort.env.wasm.wasmPaths = '/ort/';
ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.wasm.proxy = false;

interface OnnxSessions {
  stroke: ort.InferenceSession;
  landing: ort.InferenceSession;
  win: ort.InferenceSession;
}

let sessions: OnnxSessions | null = null;

function post(msg: WorkerOutboundMessage): void {
  self.postMessage(msg);
}

async function initSessions(): Promise<void> {
  try {
    const options: ort.InferenceSession.SessionOptions = {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    };

    const [stroke, landing, win] = await Promise.all([
      ort.InferenceSession.create('/models/stroke_classifier.onnx', options),
      ort.InferenceSession.create('/models/landing_mlp.onnx', options),
      ort.InferenceSession.create('/models/win_predictor.onnx', options),
    ]);

    sessions = { stroke, landing, win };
    post({ type: 'READY' });
  } catch (err) {
    post({
      type: 'ERROR',
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

async function runInference(query: TacticalQuery) {
  if (!sessions) {
    throw new Error('ONNX sessions are not initialized');
  }

  const sanitized = sanitizeQuery(query);

  // 1. Stroke classifier
  const strokeOut = await sessions.stroke.run({
    features: new ort.Tensor('float32', buildStrokeFeatures(sanitized), [1, 17]),
  });
  const strokeProbs = strokeOut.probabilities.data as Float32Array;

  let baselineProbs: Float32Array = strokeProbs;
  if (sanitized.persona !== 'Neutral') {
    const baseOut = await sessions.stroke.run({
      features: new ort.Tensor(
        'float32',
        buildStrokeFeatures(sanitized, 3),
        [1, 17]
      ),
    });
    baselineProbs = baseOut.probabilities.data as Float32Array;
  }

  const adjustedProbs = applyRegionalBoosts(strokeProbs, sanitized.persona);
  const top3Codes = selectTop3StrokeCodes(adjustedProbs);

  // 2. Landing MLP + 3. Win Predictor for each Top-3 candidate
  const contData = buildLandingContinuous(sanitized);
  const contTensor = new ort.Tensor('float32', contData, [1, 10]);

  const candidates: CandidateInferenceInput[] = [];
  for (const strokeCode of top3Codes) {
    const cats = buildLandingCategoricals(sanitized, strokeCode);
    const landingOut = await sessions.landing.run({
      continuous: contTensor,
      inc_type: new ort.Tensor('int64', cats.inc_type, [1]),
      inc_zone: new ort.Tensor('int64', cats.inc_zone, [1]),
      player_iso: new ort.Tensor('int64', cats.player_iso, [1]),
      cand_stroke: new ort.Tensor('int64', cats.cand_stroke, [1]),
    });

    const coords = landingOut.coords.data as Float32Array;
    const normX = (coords[0] + 1.0) / 2.0;
    const normY = (coords[1] + 1.0) / 2.0;
    const rawXm = normX * COURT.widthM;
    const rawYm = normY * COURT.lengthM;

    const snapped = snapLandingToLegalCourt(rawXm, rawYm);
    const zoneId = discretizeZone(snapped.xM, snapped.yM);

    const winFeats = buildWinProbFeatures(
      sanitized,
      strokeCode,
      snapped.xM,
      snapped.yM,
      zoneId
    );
    const winOut = await sessions.win.run({
      features: new ort.Tensor('float32', winFeats, [1, 25]),
    });
    const winProb = Number((winOut.win_prob.data as Float32Array)[0]);

    candidates.push({
      strokeCode,
      classifierProb: adjustedProbs[strokeCode],
      safeXm: snapped.xM,
      safeYm: snapped.yM,
      zoneId,
      hasMarginWarning: snapped.hasMarginWarning,
      winProb,
    });
  }

  return buildTacticalRecommendation({
    query: sanitized,
    adjustedProbs,
    baselineProbs,
    candidates,
  });
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (msg.type !== 'PREDICT') {
    return;
  }

  const t0 = performance.now();
  try {
    const recommendation = await runInference(msg.query);
    const latencyMs = Number((performance.now() - t0).toFixed(1));
    post({
      type: 'RESULT',
      id: msg.id,
      recommendation,
      latencyMs,
    });
  } catch (err) {
    post({
      type: 'ERROR',
      id: msg.id,
      message: err instanceof Error ? err.message : String(err),
    });
  }
};

void initSessions();
