const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const frames = process.env.PARK_RENDER_DIR || '/workspace/research/fontana-park/desktop';
const report = path.join(path.dirname(frames), 'render-validation.json');
const output = path.join(root, 'img/fondos/fontana');
const meta = JSON.parse(fs.readFileSync(path.join(frames, 'render.json')));
if (meta.times.length !== 800 || meta.errors.length || !fs.existsSync(path.join(frames, 'frame-0799.png'))) throw new Error('Render the complete 800-frame sequence first');
function run(args) {
  const result = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'warning', '-y', '-threads', '2', ...args], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('ffmpeg failed: ' + result.status);
}
const mp4 = path.join(output, 'fontana-park.mp4'), gif = path.join(output, 'fontana-park.gif');
run(['-framerate', '20', '-i', path.join(frames, 'frame-%04d.png'), '-c:v', 'libx264', '-threads', '2', '-crf', '21', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
const palette = path.join(path.dirname(frames), 'palette.png');
run(['-i', mp4, '-vf', 'fps=10,scale=960:-2:flags=lanczos,palettegen=max_colors=256:stats_mode=full', '-filter_threads', '1', '-frames:v', '1', '-update', '1', palette]);
run(['-i', mp4, '-i', palette, '-lavfi', 'fps=10,scale=960:-2:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', '-filter_complex_threads', '1', '-loop', '0', gif]);
const validation = [];
for (const file of [mp4, gif]) {
  const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' });
  if (probe.status !== 0) throw new Error(probe.stderr);
  const data = JSON.parse(probe.stdout), video = data.streams.find(stream => stream.codec_type === 'video');
  if (data.streams.some(stream => stream.codec_type === 'audio')) throw new Error('Unexpected audio');
  if (Math.abs(Number(data.format.duration) - 40) > .11) throw new Error('Wrong duration');
  if (Number(video.nb_read_frames) !== (file === mp4 ? 800 : 400)) throw new Error('Incomplete animation');
  const bytes = fs.readFileSync(file);
  if (bytes.length > 45 * 1024 * 1024) throw new Error('Media exceeds the 45 MiB asset budget');
  validation.push({ file: path.basename(file), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
    width: video.width, height: video.height, fps: video.avg_frame_rate, frames: Number(video.nb_read_frames), duration: Number(data.format.duration), audio: false });
}
fs.writeFileSync(report, JSON.stringify(validation, null, 2));
console.log(JSON.stringify(validation, null, 2));
