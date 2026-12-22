// node render.mjs stills <outDir> t1,t2,...   |   node render.mjs video <out.mp4> [scale] [from-to]
import {bundle} from '@remotion/bundler';
import {openBrowser, renderMedia, renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';

const [mode, out, a, b] = process.argv.slice(2);
const browserExecutable = process.env.CHROME ?? null; // optional path to a Chrome / headless-shell binary
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const composition = await selectComposition({serveUrl, id: 'IQ', browserExecutable});
if (mode === 'stills') {
  const browser = await openBrowser('chrome', {browserExecutable});
  const ts = a.split(',');
  let i = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (i < ts.length) {
      const t = +ts[i++];
      await renderStill({serveUrl, composition, frame: Math.min(1799, Math.round(t * 30)), output: path.join(out, `s_${t.toFixed(2).padStart(5, '0')}.png`), puppeteerInstance: browser, browserExecutable});
    }
  }));
  await browser.close({silent: true});
} else {
  let last = 0;
  await renderMedia({
    serveUrl, composition, codec: 'h264', outputLocation: out, muted: true, crf: 16, pixelFormat: 'yuv420p', colorSpace: 'bt709',
    imageFormat: 'jpeg', jpegQuality: 95, scale: a ? +a : 1, frameRange: b ? b.split('-').map(Number) : null, concurrency: 4,
    browserExecutable, x264Preset: 'medium',
    onProgress: ({renderedFrames}) => { if (renderedFrames - last >= 300) { last = renderedFrames; console.log('frames', renderedFrames); } },
  });
}
console.log('done', out);
