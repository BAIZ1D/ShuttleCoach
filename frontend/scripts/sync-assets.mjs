import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(frontendRoot, '..');

const MODEL_FILES = [
  'stroke_classifier.onnx',
  'landing_mlp.onnx',
  'win_predictor.onnx',
  'kinematic_classifier.onnx',
  'manifest.json',
];

const ORT_FILES = [
  'ort-wasm-simd-threaded.wasm',
  'ort-wasm-simd-threaded.mjs',
];

function copyDeterministic(srcDir, destDir, filenames) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const name of filenames) {
    const src = path.join(srcDir, name);
    const dest = path.join(destDir, name);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing required asset: ${src}`);
    }
    fs.copyFileSync(src, dest);
    const sizeKb = (fs.statSync(dest).size / 1024).toFixed(1);
    console.log(`[sync-assets] ${path.relative(frontendRoot, dest)} (${sizeKb} KB)`);
  }
}

const modelsSrc = path.join(repoRoot, 'models', 'onnx');
const modelsDest = path.join(frontendRoot, 'public', 'models');
copyDeterministic(modelsSrc, modelsDest, MODEL_FILES);

const ortSrc = path.join(frontendRoot, 'node_modules', 'onnxruntime-web', 'dist');
const ortDest = path.join(frontendRoot, 'public', 'ort');
copyDeterministic(ortSrc, ortDest, ORT_FILES);
