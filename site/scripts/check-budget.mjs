// Fails if the entry JS exceeds 200 KB gzip (AC-46).
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMIT = 200 * 1024;
const html = readFileSync('dist/index.html', 'utf8');
const m = html.match(/<script[^>]*type="module"[^>]*src="([^"]+)"/);
if (!m) {
  console.error('check-budget: entry script not found in dist/index.html');
  process.exit(1);
}
const rel = m[1].slice(m[1].indexOf('assets/'));
const size = gzipSync(readFileSync(`dist/${rel}`)).length;
console.log(`entry JS ${rel}: ${(size / 1024).toFixed(1)} KB gzip (limit 200 KB)`);
if (size > LIMIT) {
  console.error('check-budget: entry JS over budget');
  process.exit(1);
}
