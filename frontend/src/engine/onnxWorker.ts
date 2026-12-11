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

const BASE_URL = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

// Configure single-threaded Wasm with self-hosted assets (D-01, D-02, D-03)
ort.env.wasm.wasmPaths = `${BASE_URL}ort/`;
ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.wasm.proxy = false;

interface OnnxSessions {
  stroke: ort.InferenceSession;
  landing: ort.InferenceSession;
  win: ort.InferenceSession;
  kinematic: ort.InferenceSession;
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

    const [stroke, landing, win, kinematic] = await Promise.all([
      ort.InferenceSession.create(`${BASE_URL}models/stroke_classifier.onnx`, options),
      ort.InferenceSession.create(`${BASE_URL}models/landing_mlp.onnx`, options),
      ort.InferenceSession.create(`${BASE_URL}models/win_predictor.onnx`, options),
      ort.InferenceSession.create(`${BASE_URL}models/kinematic_classifier.onnx`, options),
    ]);

    sessions = { stroke, landing, win, kinematic };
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

async function runKinematicClassify(features: Float32Array): Promise<{
  probabilities: number[];
  predictedClass: number;
}> {
  if (!sessions) {
    throw new Error('ONNX sessions are not initialized');
  }
  if (!features || features.length !== 8) {
    throw new Error('KINEMATIC_CLASSIFY requires exactly 8 float32 features');
  }

  const safeFeatures = new Float32Array(8);
  for (let i = 0; i < 8; i++) {
    const val = features[i];
    safeFeatures[i] = Number.isFinite(val) ? val : 0.0;
  }

  const out = await sessions.kinematic.run({
    features: new ort.Tensor('float32', safeFeatures, [1, 8]),
  });
  const probTensor = out.probabilities ?? out[Object.keys(out)[1]];
  const rawProbs = probTensor?.data as Float32Array | undefined;
  const probabilities = rawProbs
    ? Array.from(rawProbs, (v) => (Number.isFinite(v) ? v : 0))
    : Array<number>(10).fill(0.1);

  let predictedClass = 0;
  let bestProb = -Infinity;
  for (let i = 0; i < probabilities.length; i++) {
    if (probabilities[i] > bestProb) {
      bestProb = probabilities[i];
      predictedClass = i;
    }
  }

  return { probabilities, predictedClass };
}

self.onmessage = async (event: MessageEvent<WorkerInboundMessage>) => {
  const msg = event.data;
  if (msg.type === 'KINEMATIC_CLASSIFY') {
    const t0 = performance.now();
    try {
      const { probabilities, predictedClass } = await runKinematicClassify(
        msg.features
      );
      const latencyMs = Number((performance.now() - t0).toFixed(1));
      post({
        type: 'KINEMATIC_RESULT',
        id: msg.id,
        probabilities,
        predictedClass,
        latencyMs,
      });
    } catch (err) {
      post({
        type: 'ERROR',
        id: msg.id,
        message: err instanceof Error ? err.message : String(err),
      });
    }
    return;
  }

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
