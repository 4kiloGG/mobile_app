import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';

// Simple gate: reuse audit script output but fail if distinct > threshold
const ROOT = path.resolve(__dirname, '..');
const auditPath = path.join(__dirname, 'audit-tokens.ts');
try {
  // Dynamically import TypeScript via ts-node register if available
  require('ts-node/register');
} catch {}

// Inline minimal audit to avoid depending on printing format
const ALLOW = [
  path.join(ROOT, 'theme', 'colors.ts'),
  path.join(ROOT, 'tailwind.config.js'),
  path.join(ROOT, 'theme', 'gradients.ts'),
];
const HEX_RE = /#[0-9a-fA-F]{6}\b/g;

function walk(dir: string, acc: string[] = []) {
  for (const entry of fs.readdirSync(dir)) {
    if (entry.startsWith('.') || entry === 'node_modules' || entry === 'dist') continue;
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full, acc);
    else if (/\.(tsx?|jsx?)$/.test(entry)) acc.push(full);
  }
  return acc;
}

const files = walk(ROOT);
const distinct = new Set<string>();
for (const f of files) {
  if (ALLOW.includes(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  const matches = txt.match(HEX_RE);
  if (matches) {
    matches.filter(h => !/^#(000000|ffffff)$/i.test(h)).forEach(h => distinct.add(h));
  }
}

const limit = 8; // Phase 1 target threshold
if (distinct.size > limit) {
  console.error(`Token enforcement failed: found ${distinct.size} distinct hex values (limit ${limit}).`);
  console.error([...distinct].sort().join(', '));
  process.exit(1);
} else {
  console.log(`Token enforcement passed: ${distinct.size} distinct hex values (limit ${limit}).`);
}
