// Usage: node render.js <outDir> <t0> <t1> <fps> [page]
// Uses local Chrome with the GPU. Serve this folder first: npx http-server -p 8765  (or python -m http.server 8765)
const { chromium } = require('playwright-core');
const fs = require('fs');
(async () => {
  const [,, outDir, t0s, t1s, fpsS, pageName = 'anim.html'] = process.argv;
  const fps = +fpsS, t0 = +t0s, t1 = +t1s; fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => console.log('ERR', e.message));
  await page.goto('http://localhost:8765/' + pageName);
  await page.waitForFunction('window.READY === true', null, { timeout: 180000 });
  console.log('GPU:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const d = gl.getExtension('WEBGL_debug_renderer_info'); return gl.getParameter(d.UNMASKED_RENDERER_WEBGL); }));
  const n = Math.round((t1 - t0) * fps); const st = Date.now();
  for (let i = 0; i < n; i++) { const t = t0 + i / fps;
    await page.evaluate(t => window.renderAt(t), t);
    await page.screenshot({ path: `${outDir}/f_${String(Math.round(t * fps)).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
    if ((i + 1) % 30 === 0) console.log(i + 1, '/', n, ((Date.now() - st) / (i + 1) / 1000).toFixed(2) + 's/frame'); }
  await browser.close();
})();
