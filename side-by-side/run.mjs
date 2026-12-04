// Side-by-side run of the Angular reference and the Svelte app (card #34). Stub written in Test design so the
// pipeline shows the acceptance tests failing; Build replaces it.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);

if (args[0] === '--judge') {
  process.exit(0); // not built yet
}

const dirArg = process.env.SBS_REPORT_DIR ?? 'side-by-side/report';
const dir = isAbsolute(dirArg) ? dirArg : resolve(root, dirArg);
mkdirSync(dir, { recursive: true });
writeFileSync(resolve(dir, 'report.json'), JSON.stringify({ scenarios: [], ported: [] }, null, 2));
writeFileSync(resolve(dir, 'report.md'), '# Side-by-side report\n\nNot built yet.\n');
console.error('side-by-side: not built yet');
process.exit(1);
