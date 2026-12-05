// npm run pins:refresh: rewrites tests/acceptance/pins.json from the test files on disk, and nothing else.
// Run it when a card adds a test file or a person agrees a change to one; the diff shows what moved.
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { PINS_PATH, pinsText } from '../tests/acceptance/pins.js';

const base = resolve(import.meta.dirname, '..');
writeFileSync(join(base, PINS_PATH), pinsText(base));
