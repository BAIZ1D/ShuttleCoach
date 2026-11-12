#!/usr/bin/env node
/**
 * Headless Mermaid Diagram Compilation Pipeline
 * Extracts Mermaid diagram blocks from .planning/specs/DIAGRAMS.md, compiles each
 * to standalone Classic Monochrome SVG vector assets, and verifies file integrity.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const REPO_ROOT = path.resolve(__dirname, '../../..');
const SPECS_DIR = path.join(REPO_ROOT, '.planning', 'specs');
const DIAGRAMS_MD_PATH = path.join(SPECS_DIR, 'DIAGRAMS.md');
const CONFIG_PATH = path.join(SPECS_DIR, 'config', 'mermaid-config.json');
const PUPPETEER_CONFIG_PATH = path.join(SPECS_DIR, 'scripts', 'puppeteer-config.json');
const OUTPUT_DIR = path.join(SPECS_DIR, 'diagrams');
const TEMP_DIR = path.join(SPECS_DIR, 'scripts', '.tmp');

const DIAGRAM_MAP = [
  { key: 'use-case-system', filename: 'use-case-system.svg' },
  { key: 'component-architecture', filename: 'component-architecture.svg' },
  { key: 'sequence-tactical-query', filename: 'sequence-tactical-query.svg' },
  { key: 'sequence-offline-cache', filename: 'sequence-offline-cache.svg' },
  { key: 'sequence-cold-boot', filename: 'sequence-cold-boot.svg' },
  { key: 'sequence-telemetry-sync', filename: 'sequence-telemetry-sync.svg' },
  { key: 'state-court-lifecycle', filename: 'state-court-lifecycle.svg' },
  { key: 'state-pwa-cache', filename: 'state-pwa-cache.svg' },
  { key: 'dfd-level-0', filename: 'dfd-level-0.svg' },
  { key: 'dfd-level-1', filename: 'dfd-level-1.svg' }
];

function main() {
  console.log('>>> Initializing Headless Mermaid SVG Compilation Pipeline...');

  if (!fs.existsSync(DIAGRAMS_MD_PATH)) {
    console.error(`FATAL: ${DIAGRAMS_MD_PATH} not found.`);
    process.exit(1);
  }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.mkdirSync(TEMP_DIR, { recursive: true });

  const content = fs.readFileSync(DIAGRAMS_MD_PATH, 'utf-8');

  // Parse markdown for sections and code blocks
  for (const item of DIAGRAM_MAP) {
    console.log(`\nCompiling diagram: ${item.filename} (key: ${item.key})...`);
    
    // Find the heading or comment containing the key, followed by ```mermaid ... ```
    const regex = new RegExp(`\`${item.key}\`[\\s\\S]*?\`\`\`mermaid([\\s\\S]*?)\`\`\``, 'm');
    const match = content.match(regex);

    if (!match || !match[1]) {
      console.error(`ERROR: Could not locate mermaid block for key '${item.key}' in DIAGRAMS.md`);
      process.exit(1);
    }

    const mermaidSource = match[1].trim();
    const tempInput = path.join(TEMP_DIR, `${item.key}.mmd`);
    const targetSvg = path.join(OUTPUT_DIR, item.filename);

    fs.writeFileSync(tempInput, mermaidSource, 'utf-8');

    const cmd = `npx @mermaid-js/mermaid-cli -i "${tempInput}" -o "${targetSvg}" -c "${CONFIG_PATH}" -p "${PUPPETEER_CONFIG_PATH}" -b "#ffffff" --quiet`;

    try {
      execSync(cmd, { stdio: 'inherit', cwd: REPO_ROOT });
    } catch (err) {
      console.error(`FATAL: Compilation failed for ${item.filename}:`, err);
      process.exit(1);
    }

    // Verify output
    if (!fs.existsSync(targetSvg)) {
      console.error(`ERROR: Target SVG was not generated at ${targetSvg}`);
      process.exit(1);
    }

    const stats = fs.statSync(targetSvg);
    const svgContent = fs.readFileSync(targetSvg, 'utf-8');

    if (stats.size < 1024) {
      console.error(`ERROR: ${item.filename} is too small (${stats.size} bytes, expected >1024)`);
      process.exit(1);
    }

    if (!svgContent.includes('<svg') || svgContent.includes('Syntax error') || svgContent.includes('Parse error')) {
      console.error(`ERROR: ${item.filename} failed SVG validation check.`);
      process.exit(1);
    }

    console.log(`  ✓ Generated: ${item.filename} (${stats.size} bytes)`);
  }

  // Clean up temp dir
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });

  console.log('\n>>> All 10 Classic Monochrome SVG assets successfully compiled and validated!');
}

main();
