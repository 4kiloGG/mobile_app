import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '..');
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
const report: Record<string,string[]> = {};
const distinct = new Set<string>();

for (const f of files) {
  if (ALLOW.includes(f)) continue;
  const txt = fs.readFileSync(f, 'utf8');
  const matches = txt.match(HEX_RE);
  if (matches) {
    const filtered = matches.filter(h => !/^#(000000|ffffff)$/i.test(h));
    if (filtered.length) {
      report[f] = filtered;
      filtered.forEach(h => distinct.add(h));
    }
  }
}

console.log('Distinct hex count:', distinct.size);
console.log([...distinct].sort().join(', '));
console.log('\nDetailed occurrences:\n');
let violationCount = 0;
for (const [file, hexes] of Object.entries(report)) {
  console.log(file);
  const uniq = [...new Set(hexes)];
  console.log('  ', uniq.join(', '));
  violationCount += uniq.length;
}

if (violationCount > 0) {
  console.error(`\nToken audit failed: ${violationCount} hex occurrences (distinct ${distinct.size}).`);
  process.exit(1);
} else {
  console.log('\nToken audit passed: no disallowed raw hex values.');
}
