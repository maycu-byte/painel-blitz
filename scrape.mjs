// Sonda 3: varre TODA resposta que contém "POLICE" + lista websockets, pra achar de onde a live-map puxa as blitz hoje.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

const ws = [];
page.on('websocket', (w) => ws.push(w.url().slice(0, 90)));
const hits = [];
page.on('response', async (resp) => {
  const ct = (resp.headers()['content-type'] || '').toLowerCase();
  if (!/json|text|javascript|octet|plain/.test(ct)) return;
  try {
    const t = await resp.text();
    if (/\bPOLICE\b/.test(t)) hits.push({ url: resp.url().slice(0, 130), status: resp.status(), ct: ct.slice(0, 24), pol: (t.match(/POLICE/g) || []).length });
  } catch (_) { /* binario/sem corpo */ }
});

try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=16', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(10000);
  for (const [dx, dy] of [[60, 40], [-90, -30], [40, -70]]) {
    try { await page.mouse.move(683, 450); await page.mouse.down(); await page.mouse.move(683 + dx, 450 + dy, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(3800); } catch (_) {}
  }
} catch (e) { console.log('erro', String(e)); } finally { await browser.close(); }

console.log('WEBSOCKETS ' + JSON.stringify([...new Set(ws)]));
console.log('RESULTADO ' + JSON.stringify(hits.slice(0, 10)));
