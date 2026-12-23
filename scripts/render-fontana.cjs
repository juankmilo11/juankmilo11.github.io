// Reproducible offline renderer. Requires Playwright + Chromium, then ffmpeg.
// NODE_PATH=<your Playwright installation> node scripts/render-fontana.cjs --frames
const { chromium } = require('playwright');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const {spawn}=require('node:child_process');
const root = path.resolve(__dirname, '..');
const mobile = process.argv.includes('--mobile');
const sequence = process.argv.includes('--frames');
const out = process.env.PARK_RENDER_DIR || path.join('/workspace/research/fontana-park', (mobile ? 'mobile' : 'desktop') + (sequence ? '' : '-samples'));
const width = Number(process.env.PARK_RENDER_WIDTH||(mobile?720:1280)), height = Number(process.env.PARK_RENDER_HEIGHT||(mobile?1280:706)), fps = Number(process.env.PARK_RENDER_FPS||15);
const extension=sequence?'jpg':'png';
const stream=sequence&&process.env.PARK_RENDER_STREAM==='1';
const backend=process.env.PARK_RENDER_BACKEND||'headless';
if(!['headless','mesa'].includes(backend))throw Error('PARK_RENDER_BACKEND must be headless or mesa');
if(backend==='mesa'&&!process.env.DISPLAY)throw Error('Mesa rendering needs an existing private X11 DISPLAY');
const detailCamera=process.env.PARK_RENDER_CAMERA?JSON.parse(process.env.PARK_RENDER_CAMERA):null;
if(detailCamera&&(!Array.isArray(detailCamera)||detailCamera.length!==6||detailCamera.some(n=>!Number.isFinite(n))))throw Error('PARK_RENDER_CAMERA needs six finite position/target coordinates');
let capturePaused=false;process.on('SIGUSR2',()=>{capturePaused=!capturePaused;console.log(capturePaused?'Capture paused at next frame boundary':'Capture resumed');});
const mime = { '.js': 'text/javascript', '.webp': 'image/webp' };
const harness = `<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}canvas{display:block}</style><script type="module">
import * as THREE from '/pages/paula/js/vendor/three.module.js';
import {loadFontanaPark,PARK_PERIOD} from '/shared/fontana-park.js';
const factory=await loadFontanaPark(THREE),park=factory.create();
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;park.configureRenderer?.(renderer);renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(1);
document.body.append(renderer.domElement);park.resize(innerWidth,innerHeight);
window.renderFrame=t=>{park.animate(t,{dt:1/20});${detailCamera?`park.camera.position.set(${detailCamera.slice(0,3).join(',')});park.camera.lookAt(${detailCamera.slice(3).join(',')});park.camera.fov=40;park.camera.updateProjectionMatrix();`:''}renderer.render(park.scene,park.camera);return renderer.domElement.toDataURL(${sequence?"'image/jpeg',.97":"'image/png'"}).split(',')[1];};
window.parkSnapshot=()=>({...park.snapshot(),renderStats:{drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures}});window.parkReady=true;
</script></html>`;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if(pathname==='/favicon.ico')return res.writeHead(204).end();
  if (pathname === '/') return res.writeHead(200, { 'Content-Type': 'text/html' }).end(harness);
  const file = path.resolve(root, '.' + decodeURIComponent(pathname));
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });fs.createReadStream(file).pipe(res);
});
(async () => {
  fs.mkdirSync(out, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:backend!=='mesa',
    args:backend==='mesa'?['--no-sandbox','--use-gl=angle','--use-angle=gl-egl','--ozone-platform=x11','--disable-features=Vulkan','--ignore-gpu-blocklist','--disable-gpu-watchdog','--enable-webgl']:['--no-sandbox','--enable-unsafe-swiftshader'],
    ...(backend==='mesa'?{env:{...process.env,LIBGL_ALWAYS_SOFTWARE:'1',GALLIUM_DRIVER:'llvmpipe',LP_NUM_THREADS:process.env.LP_NUM_THREADS||'2'}}:{})
  });
  let encoder;
  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];page.on('pageerror', error => errors.push(error.message));page.on('console',message=>{if(message.type()==='error'){errors.push(message.text());console.error(message.text());}});
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.parkReady, null, { timeout: 60000 });
    const gpu=await page.evaluate(()=>{const g=document.querySelector('canvas').getContext('webgl2'),d=g.getExtension('WEBGL_debug_renderer_info');return d?String(g.getParameter(d.UNMASKED_RENDERER_WEBGL)):'unknown';});
    if(backend==='mesa'&&!/llvmpipe/i.test(gpu))throw Error('Mesa requested but expected CPU renderer was not selected: '+gpu);
    const captureStarted=Date.now();console.log('Backend',backend,gpu);
    const times = process.env.PARK_RENDER_SAMPLES ? process.env.PARK_RENDER_SAMPLES.split(',').map(Number) : sequence ? Array.from({ length: 40 * fps }, (_, i) => i / fps) : [0, 3.5, 12, 20, 30, 39.95, 40];
    let encoded,encoderLog='';
    if(stream){
      if(times.length!==40*fps)throw Error('Streaming requires the complete forty-second sequence');
      const output=process.env.PARK_RENDER_STREAM_OUTPUT||path.join(root,'img/fondos/fontana',mobile?'fontana-park-mobile.mp4':'fontana-park.mp4');
      encoder=spawn('ffmpeg',['-hide_banner','-loglevel','warning','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=pc:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','2','-crf','21','-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart','-an',output],{stdio:['pipe','ignore','pipe']});
      encoder.stderr.on('data',chunk=>{encoderLog=(encoderLog+chunk.toString()).slice(-6000);});
      encoder.stdin.on('error',()=>{});
      encoded=new Promise((resolve,reject)=>{encoder.once('error',reject);encoder.once('close',code=>code===0?resolve():reject(Error('Streaming encoder failed: '+encoderLog)));});
      // Attach immediately so a process failure cannot become an unhandled rejection.
      encoded.catch(()=>{});
    }
    for (let i = 0; i < times.length; i++) {
      while(capturePaused)await new Promise(resolve=>setTimeout(resolve,100));
      const bytes = await page.evaluate(time => window.renderFrame(time), times[i]);
      if(errors.length)throw Error(errors.join('\n'));
      const data=Buffer.from(bytes,'base64');
      if(!stream||i===0||i===times.length-1)fs.writeFileSync(path.join(out, `frame-${String(i).padStart(4, '0')}.${extension}`), data);
      if(stream)await new Promise((resolve,reject)=>encoder.stdin.write(data,error=>error?reject(error):resolve()));
      if(sequence&&i%10===0)fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify({completed:i+1,total:times.length,time:times[i],elapsedSeconds:(Date.now()-captureStarted)/1000}));
      if (i % 100 === 0) console.log(`${mobile ? 'mobile' : 'desktop'} ${i}/${times.length} t=${times[i]}`);
    }
    if(stream){encoder.stdin.end();await encoded;}
    if(sequence)fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify({completed:times.length,total:times.length,time:times.at(-1),elapsedSeconds:(Date.now()-captureStarted)/1000}));
    fs.writeFileSync(path.join(out, 'render.json'), JSON.stringify({ width, height, fps, extension, backend, gpu, captureMilliseconds:Date.now()-captureStarted, streamEncoded:stream, duration: 40, times, errors, snapshot: await page.evaluate(() => parkSnapshot()) }, null, 2));
    if (errors.length) throw new Error(errors.join('\n'));
    console.log(`Rendered ${times.length} frames: ${out}`);
  } finally { if(encoder&&encoder.exitCode===null)encoder.kill();await browser.close();server.close(); }
})().catch(error => { console.error(error);server.close();process.exitCode = 1; });
