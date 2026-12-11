import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendRoot = path.resolve(__dirname, '..');
const distDir = path.join(frontendRoot, 'dist');
const assetsDir = path.join(distDir, 'assets');
const indexHtmlPath = path.join(distDir, 'index.html');

const BUDGET_KB = 200;
const BUDGET_BYTES = BUDGET_KB * 1024;
const STRICT = process.argv.includes('--strict');

if (!fs.existsSync(indexHtmlPath)) {
  console.error(
    '[bundle-budget] ERROR: dist/index.html not found. Run `npm run build` first.'
  );
  process.exit(1);
}

function normalizeBasePath(raw) {
  const trimmed = (raw || '/').trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  return `/${trimmed.replace(/^\/+|\/+$/g, '')}/`;
}

const normalizedBase = normalizeBasePath(process.env.VITE_BASE_PATH);

function isExternalUrl(url) {
  return /^(https?:)?\/\//i.test(url.trim());
}

function resolveDistAsset(href) {
  let cleanHref = href.split(/[?#]/)[0];
  if (normalizedBase !== '/' && cleanHref.startsWith(normalizedBase)) {
    cleanHref = cleanHref.slice(normalizedBase.length);
  }
  cleanHref = cleanHref.replace(/^\/+/, '');
  const resolved = path.resolve(distDir, cleanHref);
  if (!resolved.startsWith(distDir + path.sep)) {
    throw new Error(
      `Refusing to read asset outside frontend/dist/: ${href} -> ${resolved}`
    );
  }
  return resolved;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const entryAssets = [];

for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)) {
  const href = match[1];
  if (!isExternalUrl(href)) {
    entryAssets.push({ kind: 'Entry JS', href });
  }
}

for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
  const tag = match[0];
  if (!/\brel="stylesheet"/i.test(tag)) {
    continue;
  }
  const hrefMatch = tag.match(/\bhref="([^"]+)"/i);
  if (hrefMatch && !isExternalUrl(hrefMatch[1])) {
    entryAssets.push({ kind: 'Entry CSS', href: hrefMatch[1] });
  }
}

if (entryAssets.length === 0) {
  console.error(
    '[bundle-budget] ERROR: No local Entry JS or Entry CSS assets found in dist/index.html.'
  );
  process.exit(1);
}

let totalRawBytes = 0;
let totalGzBytes = 0;
let entryJsText = '';

console.log('[bundle-budget] Main-Shell Entry Breakdown:');
for (const item of entryAssets) {
  const fullPath = resolveDistAsset(item.href);
  if (!fs.existsSync(fullPath)) {
    console.error(
      `[bundle-budget] ERROR: Referenced entry asset not found: ${item.href}`
    );
    process.exit(1);
  }
  const buf = fs.readFileSync(fullPath);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  totalRawBytes += buf.length;
  totalGzBytes += gz;
  if (item.kind === 'Entry JS') {
    entryJsText += buf.toString('utf8');
  }
  console.log(
    `[bundle-budget]   ${item.kind.padEnd(9)} ${path
      .basename(fullPath)
      .padEnd(36)} ${formatKb(buf.length).padStart(10)} raw | ${formatKb(
      gz
    ).padStart(10)} gz`
  );
}

const totalGzKb = totalGzBytes / 1024;
const overBudget = totalGzBytes > BUDGET_BYTES;
const isolationIssues = [];

const allAssets = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const lazyDock = allAssets.find(
  (file) => file.startsWith('PersistentMediaDockHost-') && file.endsWith('.js')
);
const lazyVision = allAssets.find(
  (file) => file.startsWith('vision_bundle-') && file.endsWith('.js')
);

const lazyChecks = [
  { name: 'PersistentMediaDockHost', file: lazyDock },
  { name: 'vision_bundle', file: lazyVision },
];

for (const { name, file } of lazyChecks) {
  if (!file) {
    isolationIssues.push(`${name} lazy chunk not found in dist/assets/`);
    continue;
  }
  const referencedInHtml =
    entryAssets.some((asset) => asset.href.includes(file)) ||
    html.includes(file);
  const fullPath = resolveDistAsset(path.join('assets', file));
  const buf = fs.readFileSync(fullPath);
  const gz = zlib.gzipSync(buf, { level: 9 }).length;
  if (referencedInHtml) {
    isolationIssues.push(
      `Lazy chunk ${file} is eagerly referenced in dist/index.html`
    );
  } else {
    console.log(
      `[bundle-budget]   Lazy JS   ${file.padEnd(36)} ${formatKb(
        buf.length
      ).padStart(10)} raw | ${formatKb(gz).padStart(10)} gz [ISOLATED]`
    );
  }
}

if (
  entryAssets.some(
    (asset) =>
      asset.href.includes('PersistentMediaDockHost') ||
      asset.href.includes('vision_bundle')
  ) ||
  html.includes('PersistentMediaDockHost') ||
  html.includes('vision_bundle')
) {
  isolationIssues.push(
    'Heavy dock/vision chunk is eagerly referenced in dist/index.html'
  );
}

if (
  entryJsText.includes('PoseLandmarker') ||
  entryJsText.includes('@mediapipe/tasks-vision')
) {
  isolationIssues.push(
    'MediaPipe vision symbol leaked into main entry JS chunk'
  );
}

console.log(
  `[bundle-budget] Combined Entry Total: ${formatKb(
    totalRawBytes
  )} raw | ${totalGzKb.toFixed(2)} KB gz (target: <= ${BUDGET_KB} KB gz)`
);

if (overBudget) {
  console.warn(
    `[bundle-budget] WARNING: Combined Entry JS + Entry CSS (${totalGzKb.toFixed(
      2
    )} KB gz) exceeds ${BUDGET_KB} KB gzipped advisory target.`
  );
}

for (const issue of isolationIssues) {
  console.warn(`[bundle-budget] WARNING: ${issue}`);
}

const hasIssues = overBudget || isolationIssues.length > 0;

if (hasIssues && STRICT) {
  console.error('[bundle-budget] STRICT mode failed.');
  process.exit(1);
}

if (!hasIssues) {
  console.log(
    `[bundle-budget] OK: Main shell is within ${BUDGET_KB} KB gz target and lazy chunks are isolated.`
  );
} else {
  console.warn(
    '[bundle-budget] Advisory mode: exiting 0 (run with --strict to fail on budget/isolation warnings).'
  );
}

process.exit(0);
