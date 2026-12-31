// Read-only verification: compare frontend files with their public deployments.
import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const home = 'https://juankmilo11.github.io/';
const paca = 'https://paca-paula-daniela.pages.dev/';
const fct = 'https://fct-juankmilo.pages.dev/';
const api = 'https://juankmilo-apps-api.camilo200181.chatgpt.site';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fctBundles = (await readdir(new URL('FCT/assets/', root)))
  .filter(name => /\.(?:js|css)$/.test(name)).sort().map(name => 'FCT/assets/' + name);
const orbFallbackAssets=(await readdir(new URL('shared/assets/orb-fallback/',root))).filter(name=>/\.(webp|svg)$/.test(name)).map(name=>'shared/assets/orb-fallback/'+name);
const parkFiles=(await readdir(new URL('img/fondos/fontana/',root),{recursive:true})).filter(name=>/\.(webp|mp4|gif|json)$/.test(name)).map(name=>'img/fondos/fontana/'+name);
const vacataFiles=(await readdir(new URL('pages/sura/',root))).filter(n=>/\.(js|css|html|webmanifest)$/.test(n)).map(n=>'pages/sura/'+n);
const divinaFiles=(await readdir(new URL('pages/divina-esencia/',root),{recursive:true})).filter(n=>/\.(?:html|js|css|glb|webp|png|svg|woff2?)$/.test(n)).map(n=>'pages/divina-esencia/'+n);
const divinaCloudFiles=(await readdir(new URL('dist/divina-cloudflare/',root),{recursive:true})).filter(n=>/\.(?:html|js|css|glb|png|svg|woff2?)$/.test(n));
const unwindFiles=(await readdir(new URL('pages/unwind/',root),{recursive:true})).filter(n=>/\.(?:html|js|css|svg|webp|woff2|txt)$/.test(n)).map(n=>'pages/unwind/'+n);
const files = [
  ...unwindFiles.map(path=>[home,path,path]),
  ...divinaCloudFiles.map(path=>['https://divina-esencia-juankmilo.pages.dev/',path,'dist/divina-cloudflare/'+path]),
  ...divinaFiles.map(path=>[home,path,path]),
  ...[...vacataFiles,'pages/sura/assets/donation-qr.svg','pages/sura/assets/vacata-cursor.svg','pages/sura/assets/vacata-pointer.svg','pages/admin/index.html','pages/admin/admin.js','pages/admin/admin.css','pages/admin/workspace.js'].map(path=>[home,path,path]),
  ...['index.html', 'script.js', 'styles.css', 'shared/orb-physics.js', 'shared/orb-spin.js', 'shared/yin-sphere.js', 'shared/yin-cats.js', 'shared/assets/sleeping-cats/sleeping-cats.glb','shared/assets/sleeping-cats/sleeping-cats-lite.glb', 'shared/vendor/GLTFLoader.js','shared/vendor/SkeletonUtils.js', 'shared/vendor/BufferGeometryUtils.js', 'shared/vendor/three-addons-LICENSE.txt', 'shared/zero-gravity.js',
    'shared/zero-gravity.css', 'shared/desktop-depth.css', 'shared/tag-title.css', 'shared/clock-cinema.css', 'shared/cinematic-intro.css', 'shared/tag-title.js', 'shared/orb-life.js', 'shared/kinetic-trail.js', 'shared/orb-effects.js', 'shared/clock-ship.js', 'shared/ship-controls.js', 'shared/pixel-visitors.js', 'shared/jk-experience.js', 'shared/orb-surfaces.js', 'shared/orb-surfaces.css',
    'shared/assets/PermanentMarker-Regular.woff2', 'shared/assets/JK-Spray.woff', 'shared/assets/juanka-overspray.svg', 'shared/assets/juanka-tag.png', 'shared/assets/xp-pixel-landscape.png', 'shared/assets/permanent-marker-outlines.json', ...orbFallbackAssets, ...parkFiles, 'shared/fontana-park.js', 'shared/fontana-cinema.js', 'shared/curtain-atlas.js', 'shared/park-street-props.js', 'shared/sculpture-arrival.js', 'shared/park-timeline.js', 'shared/intro-dissolve.js', 'shared/fontana-architecture.js', 'shared/fontana-wildlife.js', 'shared/fontana-vegetation.js', 'shared/fontana-ambient-life.js', 'shared/fontana-street-life.js', 'img/juanka-yin-3d.svg', 'img/juanka-yin-3d.png', 'shared/assets/road-fighter-cursor.svg', 'shared/assets/hikari-cursor.svg',
    'shared/orb-feedback.js', 'shared/depth-wallpaper.js', 'pages/paula/js/vendor/three.module.js', 'pages/paula/index.html',
    'pages/paula/css/motion.css', 'FCT/index.html', 'FCT/tactics.html', ...fctBundles].map(path => [home, path, path]),
  ...['FCT/index.html','FCT/tactics.html',...fctBundles].map(path=>[fct, path, path]),
  ...['index.html', 'css/motion.css', 'js/catalog-motion.js', 'js/experience.js',
    'js/locales.js', 'js/app.js', 'js/motion-runtime.js', 'js/hero-motion.js',
    'js/text-motion.js', 'js/ambient-motion.js', 'js/services-motion.js', 'js/artist-motion.js', 'js/story-motion.js',
    'assets/avatar-paula.webp', 'assets/signature-paula.svg', 'assets/catalog.json', 'shared/api.js', 'shared/api-config.js',
    'admin/index.html', 'admin/admin.js', 'admin/admin.css', 'admin/workspace.js'].map(path => [paca, path, 'dist/paca/' + path])
];
async function request(url, headers = {}) {
  const response = await fetch(url, { headers: { 'Cache-Control': 'no-cache', ...headers }, signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  return response;
}
// Check local inputs first so a missing build cannot be mistaken for a deployment failure.
const inputs = await Promise.all(files.map(async ([origin, path, local]) => ({
  url: new URL(path, origin), local, bytes: await readFile(new URL(local, root))
})));
let failures = 0;
async function check(label, action) {
  try { await action(); console.log('OK: ' + label); }
  catch (error) { failures++; console.error('FAIL: ' + label + ': ' + error.message); }
}
// Bound concurrency avoids sending a burst of requests to the public apps.
for (let index = 0; index < inputs.length; index += 4) {
  await Promise.all(inputs.slice(index, index + 4).map(input => check(input.url.href, async () => {
    const response = await request(input.url);
    const actual = Buffer.from(await response.arrayBuffer());
    if (hash(actual) !== hash(input.bytes)) throw new Error(`Published bytes differ from ${input.local}; deployment is pending or serves another revision`);
  })));
}
await check('API health, public availability and PACA CORS', async () => {
  const headers = { Origin: new URL(paca).origin };
  const healthResponse = await request(api + '/health', headers);
  const health = await healthResponse.json();
  if (health.ok !== true || health.storage !== 'D1') throw new Error('Persistent API is not healthy');
  const availabilityResponse = await request(api + '/api/availability', headers);
  if (availabilityResponse.headers.get('access-control-allow-origin') !== headers.Origin) throw new Error('PACA origin is not allowed');
  const availability = await availabilityResponse.json();
  if (availability.timeZone !== 'America/New_York' || !Array.isArray(availability.blocked)) throw new Error('Invalid availability response');
});
await check('Unwind public calendar and scoped-access protection', async()=>{
  const headers={Origin:'https://jk-juankmilo.pages.dev'};
  const r=await request(api+'/api/business/cris/config',headers),d=await r.json();
  if(typeof d.config?.open!=='boolean'||d.id!=='cris'||r.headers.get('access-control-allow-origin')!==headers.Origin)throw Error('Invalid Unwind configuration or origin');
  for(const path of['/api/workspace/cris/appointments','/api/admin/businesses']){
    const blocked=await fetch(api+path,{headers,signal:AbortSignal.timeout(20000)});
    if(blocked.status!==401)throw Error('Anonymous access was not denied: '+path);
  }
  const page=await request('https://jk-juankmilo.pages.dev/unwind/');
  if(!page.headers.get('content-security-policy')?.includes("script-src 'self'"))throw Error('Unwind security policy missing');
});
await check('Vacatá ADMIN-only provisioning and anonymous private-route denial', async()=>{
  const headers={Origin:new URL(home).origin,'Content-Type':'application/json'};
  const blocked=await fetch(api+'/api/lbds/register',{method:'POST',headers,body:'{}',signal:AbortSignal.timeout(20000)});
  if(blocked.status!==403||(await blocked.json()).error?.code!=='admin_only')throw new Error('Public registration has not been disabled');
  for(const route of ['/api/admin/lbds/users','/api/admin/vacata/habits','/api/admin/vacata/sara','/api/lbds/social/messages']){
    const r=await fetch(api+route,{headers,signal:AbortSignal.timeout(20000)});
    if(r.status!==401)throw new Error('Anonymous private-route access was not denied: '+route);
  }
});
if (failures) {
  console.error(`${failures} checks failed. Do not report the intended revision as published.`);
  process.exitCode = 1;
} else console.log(`Verified public frontends against ${fileURLToPath(root)} and the existing API. No customer data was changed.`);
