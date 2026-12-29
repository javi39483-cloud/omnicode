import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const profilesDefault = read('.omnicode/model-profiles.yaml').match(/^default:\s*(\S+)/m)[1];
assert.equal(JSON.parse(read('omnicode.config.json')).routing.profile, profilesDefault);
assert.equal(read('omnicode.config.yaml').match(/^  profile:\s*(\S+)/m)[1], profilesDefault);
assert.equal(profilesDefault, 'local_ollama');

const example = read('.omnicode/providers.example.yaml');
assert.match(example, /^  openai:\s*$/m);
assert.doesNotMatch(example, /openai_compatible:/);
assert.match(example, /^  ollama:\s*$/m);
assert.doesNotMatch(example, /ollama_local:/);

console.log('OK config-align');
