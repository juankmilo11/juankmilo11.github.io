// Reproducible offline renderer. Requires Playwright + Chromium, then ffmpeg.
// NODE_PATH=<your Playwright installation> node scripts/render-fontana.cjs --frames
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const mobile = process.argv.includes('--mobile');
const sequence = process.argv.includes('--frames');
const out = process.env.PARK_RENDER_DIR || path.join('/workspace/research/fontana-park', (mobile ? 'mobile' : 'desktop') + (sequence ? '' : '-samples'));
const width = mobile ? 720 : 1280, height = mobile ? 1280 : 706, fps = 20;
const mime = { '.js': 'text/javascript', '.webp': 'image/webp' };
const harness = `<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><script type="module">
import * as THREE from '/pages/paula/js/vendor/three.module.js';
import {loadFontanaPark,PARK_PERIOD} from '/shared/fontana-park.js';
const factory=await loadFontanaPark(THREE),park=factory.create();
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);
document.body.append(renderer.domElement);park.resize(innerWidth,innerHeight);
window.renderFrame=t=>{park.animate(t,{dt:1/20});renderer.render(park.scene,park.camera);return renderer.domElement.toDataURL('image/png').split(',')[1];};
window.parkSnapshot=()=>park.snapshot();window.parkReady=true;
</script></html>`;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(harness);
  const file = path.resolve(root, '.' + decodeURIComponent(pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });fs.createReadStream(file).pipe(res);
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', headless: true, args: ['--no-sandbox', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.parkReady, null, { timeout: 60000 });
    const times = sequence ? Array.from({ length: 40 * fps }, (_, i) => i / fps) : [0, 3.5, 12, 20, 30, 39.95, 40];
    for (let i = 0; i < times.length; i++) {
      const bytes = await page.evaluate(time => window.renderFrame(time), times[i]);
      fs.writeFileSync(path.join(out, `frame-${String(i).padStart(4, '0')}.png`), Buffer.from(bytes, 'base64'));
      if (i % 100 === 0) console.log(`${mobile ? 'mobile' : 'desktop'} ${i}/${times.length} t=${times[i]}`);
    }
    fs.writeFileSync(path.join(out, 'render.json'), JSON.stringify({ width, height, fps, duration: 40, times, errors, snapshot: await page.evaluate(() => parkSnapshot()) }, null, 2));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`Rendered ${times.length} frames: ${out}`);
  } finally { await browser.close();server.close(); }
})().catch(error => { console.error(error);server.close();process.exitCode = 1; });
