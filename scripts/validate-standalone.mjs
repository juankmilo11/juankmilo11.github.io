import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const app = process.argv[2];
if (!['jk', 'vacata'].includes(app)) throw new Error('Expected jk or vacata');
const tests = app === 'vacata'
  ? readdirSync(new URL('tests/', import.meta.url)).filter(name => /^lbds.*\.test\.mjs$/.test(name)).map(name => 'scripts/tests/' + name)
  : ['scripts/tests/api-client.test.cjs'];
for (const args of [['--test', ...tests], [app === 'jk' ? 'scripts/build-jk.mjs' : 'scripts/build-lbds.mjs']]) {
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
