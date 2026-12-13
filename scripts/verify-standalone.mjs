// Compare every public asset with the local build, then verify CORS/auth without
// submitting passwords, creating accounts, or changing production records.
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('../', import.meta.url);
const apiConfig = await readFile(new URL('shared/api-config.js', root), 'utf8');
const api = apiConfig.match(/baseURL:\s*'([^']+)'/)?.[1];
if (!api) throw new Error('Public API address is missing');
const apps = [['JK', process.env.JK_DEPLOYMENT_URL, 'dist/jk/'], ['Vacatá', process.env.VACATA_DEPLOYMENT_URL, 'dist/lbds/']];
for (const [name, url] of apps) {
  if (!url || new URL(url).protocol !== 'https:' || new URL(url).pathname !== '/') {
    throw new Error(`Set the verified HTTPS root URL for ${name} using JK_DEPLOYMENT_URL and VACATA_DEPLOYMENT_URL`);
  }
}
const hash = value => createHash('sha256').update(value).digest('hex');
async function files(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('_')) continue;
    if (entry.isDirectory()) result.push(...await files(new URL(entry.name + '/', directory), prefix + entry.name + '/'));
    else result.push(prefix + entry.name);
  }
  return result;
}
let failures = 0;
async function check(label, action) {
  try { await action(); console.log('OK: ' + label); }
  catch (error) { failures++; console.error('FAIL: ' + label + ': ' + error.message); }
}
for (const [name, origin, build] of apps) {
  const directory = new URL(build, root);
  const assets = (await files(directory)).filter(file => file !== '404.html');
  for (let index = 0; index < assets.length; index += 4) {
    await Promise.all(assets.slice(index, index + 4).map(file => check(name + ' ' + file, async () => {
      const response = await fetch(new URL(file, origin), { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(20000) });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      if (hash(Buffer.from(await response.arrayBuffer())) !== hash(await readFile(new URL(file, directory)))) {
        throw new Error('Published content differs from the checked build');
      }
    })));
  }
  await check(name + ' API preflight and protected access', async () => {
    const expectedOrigin = new URL(origin).origin;
    const route = name === 'JK' ? '/api/admin/lbds/users' : '/api/lbds/profile';
    const preflight = await fetch(api + route, {
      method: 'OPTIONS', headers: { Origin: expectedOrigin, 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization,content-type' },
      signal: AbortSignal.timeout(20000)
    });
    if (preflight.status !== 204 || preflight.headers.get('access-control-allow-origin') !== expectedOrigin || !/authorization/i.test(preflight.headers.get('access-control-allow-headers') || '')) {
      throw new Error('The exact frontend origin is not configured on the existing API');
    }
    const response = await fetch(api + route, { headers: { Origin: expectedOrigin }, signal: AbortSignal.timeout(20000) });
    if (response.status !== 401 || response.headers.get('access-control-allow-origin') !== expectedOrigin) {
      throw new Error('Anonymous access must be denied with HTTP 401 and the expected CORS origin');
    }
  });
}
if (failures) process.exitCode = 1;
else console.log('Both standalone frontends match their local builds; protected routes and CORS passed. No production records changed.');
