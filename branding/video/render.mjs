// Renders overview.html into the overview videos, the video poster and the social preview image.
//
//   npm install --prefix <somewhere> puppeteer-core@24 mp4-muxer@5
//   $env:VIDEO_DEPS = "<somewhere>"; node branding/video/render.mjs
//
// Uses the Chrome already installed on this PC (no browser download). Each frame is drawn with
// renderFrame(t), screenshotted, and encoded to H.264 by Chrome's WebCodecs; mp4-muxer writes the MP4.
// Output (in site/assets): popfold-overview.mp4, popfold-overview-pt.mp4, popfold-overview-poster.jpg, og.png
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..', '..');
const out = path.join(root, 'site', 'assets');
const deps = process.env.VIDEO_DEPS ? path.join(path.resolve(process.env.VIDEO_DEPS), 'x.js') : import.meta.url;
const req = createRequire(deps);
const puppeteer = req('puppeteer-core');
const muxerPath = req.resolve('mp4-muxer');

const FPS = 30, W = 1920, H = 1080, BITRATE = 3_000_000;
const only = process.argv.slice(2); // e.g. "en", "pt", "stills" or "thumb"
const want = k => !only.length || only.includes(k);

const chrome = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => p && fs.existsSync(p));

// Tiny static server for the repo (fonts and icons are loaded by relative path).
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.ttf': 'font/ttf', '.css': 'text/css', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root)) { r.writeHead(403); return r.end(); }
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/branding/video/overview.html`;

const browser = await puppeteer.launch({
  executablePath: chrome, headless: true,
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
  args: ['--hide-scrollbars', '--force-color-profile=srgb'],
});

async function open(lang) {
  const page = await browser.newPage();
  await page.goto(`${base}?lang=${lang}`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.SCENE_READY);
  return page;
}

async function renderVideo(lang, file, music) {
  const page = await open(lang);
  await page.addScriptTag({ path: muxerPath });
  if (music) await page.addScriptTag({ path: path.join(here, 'soundtrack.js') });
  const ok = await page.evaluate(async (W, H, FPS, BITRATE, music) => {
    const config = { codec: 'avc1.640028', width: W, height: H, bitrate: BITRATE, framerate: FPS, avc: { format: 'avc' } };
    const sup = await VideoEncoder.isConfigSupported(config);
    if (!sup.supported) return 'H.264 encoding not supported by this browser';
    let audio = null, audioCfg = null, sound = null;
    if (music) {
      sound = await window.renderSoundtrack(window.DURATION, 48000);
      for (const codec of ['mp4a.40.2', 'opus']) {
        const c = { codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 };
        if ((await AudioEncoder.isConfigSupported(c)).supported) { audioCfg = c; break; }
      }
      if (!audioCfg) return 'No AAC/Opus audio encoder in this browser';
      audio = { codec: audioCfg.codec === 'opus' ? 'opus' : 'aac', sampleRate: 48000, numberOfChannels: 2 };
    }
    const muxer = new Mp4Muxer.Muxer({ target: new Mp4Muxer.ArrayBufferTarget(), video: { codec: 'avc', width: W, height: H, frameRate: FPS }, audio: audio || undefined, fastStart: 'in-memory', firstTimestampBehavior: 'offset' });
    const encoder = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => { window.__encError = String(e); } });
    encoder.configure(config);
    window.__enc = { muxer, encoder };
    if (sound) {
      const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => { window.__encError = String(e); } });
      ae.configure(audioCfg);
      const L = sound.getChannelData(0), R = sound.getChannelData(1), N = 4800;
      for (let i = 0; i < sound.length; i += N) {
        const n = Math.min(N, sound.length - i), data = new Float32Array(n * 2);
        data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
        ae.encode(new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48000 * 1e6), data }));
      }
      await ae.flush();
      window.__soundInfo = audioCfg.codec + ' ' + JSON.stringify(sound.stats);
    }
    return true;
  }, W, H, FPS, BITRATE, !!music);
  if (ok !== true) throw new Error(ok);
  if (music) console.log('  audio:', await page.evaluate(() => window.__soundInfo));

  const frames = Math.round(await page.evaluate(() => window.DURATION) * FPS);
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.renderFrame(t), i / FPS);
    const shot = await page.screenshot({ type: 'jpeg', quality: 95, encoding: 'base64' });
    await page.evaluate(async (b64, i, FPS) => {
      const blob = await (await fetch('data:image/jpeg;base64,' + b64)).blob();
      const bmp = await createImageBitmap(blob);
      const vf = new VideoFrame(bmp, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      window.__enc.encoder.encode(vf, { keyFrame: i % (FPS * 2) === 0 });
      vf.close(); bmp.close();
      while (window.__enc.encoder.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 4));
    }, shot, i, FPS);
    if (i % 60 === 0) process.stdout.write(`  ${lang}: ${i}/${frames}\r`);
  }
  const b64 = await page.evaluate(async () => {
    await window.__enc.encoder.flush();
    if (window.__encError) throw new Error(window.__encError);
    window.__enc.muxer.finalize();
    const buf = new Uint8Array(window.__enc.muxer.target.buffer);
    let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(s);
  });
  fs.writeFileSync(path.join(out, file), Buffer.from(b64, 'base64'));
  console.log(`  ${lang}: ${frames} frames → site/assets/${file} (${(fs.statSync(path.join(out, file)).size / 1e6).toFixed(1)} MB)`);
  await page.close();
}

async function renderStills() {
  const page = await open('en');
  await page.evaluate(() => window.renderFrame(9.6));
  await page.screenshot({ path: path.join(out, 'popfold-overview-poster.jpg'), type: 'jpeg', quality: 82 });
  await page.evaluate(() => window.renderFrame(27.5));
  await page.screenshot({ path: path.join(out, 'og.png'), clip: { x: 0, y: 36, width: 1920, height: 1008, scale: 0.625 } });
  await page.close();
  const pt = await open('pt');
  await pt.evaluate(() => window.renderFrame(9.6));
  await pt.screenshot({ path: path.join(out, 'popfold-overview-poster-pt.jpg'), type: 'jpeg', quality: 82 });
  await pt.close();
  console.log('  stills → site/assets/popfold-overview-poster(-pt).jpg, og.png');
}

// YouTube thumbnail (1280×720) from thumbnail.html → branding/youtube-thumbnail.png
async function renderThumb() {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.goto(base.replace('overview.html', 'thumbnail.html'), { waitUntil: 'networkidle0' });
  await page.evaluate(() => window.THUMB_READY);
  await new Promise(r => setTimeout(r, 300));
  await page.screenshot({ path: path.join(root, 'branding', 'youtube-thumbnail.png') });
  await page.close();
  console.log('  thumb → branding/youtube-thumbnail.png');
}

try {
  if (want('thumb')) await renderThumb();
  if (want('stills')) await renderStills();
  if (want('en')) await renderVideo('en', 'popfold-overview.mp4', true);
  if (want('pt')) await renderVideo('pt', 'popfold-overview-pt.mp4', true);
} finally {
  await browser.close();
  server.close();
}
