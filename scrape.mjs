// Fase A — descoberta: captura TODA XHR/fetch da live-map (sem filtrar "POLICE") e destaca as que parecem feed de alerta.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

const reqs = [], cands = [];
page.on('response', async (resp) => {
  const req = resp.request();
  const rt = req.resourceType();
  if (rt !== 'xhr' && rt !== 'fetch') return;
  const url = resp.url();
  if (!/waze\.com/.test(url)) return;
  const ct = (resp.headers()['content-type'] || '').slice(0, 28);
  let t = '';
  try { t = await resp.text(); } catch (_) { /* binario */ }
  const compact = t.replace(/\s+/g, ' ');
  reqs.push({ m: req.method(), s: resp.status(), ct, len: t.length, url: url.slice(0, 115) });
  if (/-3[.,]\d{2}|-38[.,]\d{2}|"alerts"|"type"|reportRating|reportBy|"wazeData"|"location"/i.test(compact)) {
    cands.push({ url: url.slice(0, 130), s: resp.status(), ct, len: t.length, amostra: compact.slice(0, 600) });
  }
});

try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(8000);
  for (const [dx, dy] of [[120, 80], [-150, -60], [90, -120], [-60, 140]]) {
    try { await page.mouse.move(683, 450); await page.mouse.down(); await page.mouse.move(683 + dx, 450 + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(4000); } catch (_) {}
  }
  try { await page.mouse.move(683, 450); await page.mouse.wheel(0, -300); await page.waitForTimeout(4000); } catch (_) {}
} catch (e) { console.log('erro', String(e)); } finally { await browser.close(); }

console.log('=== CANDIDATOS (cara de feed de alerta) ===');
for (const c of cands.slice(0, 8)) console.log('CAND ' + JSON.stringify(c));
console.log('=== TODAS AS XHR/FETCH waze (' + reqs.length + ') ===');
for (const r of reqs.slice(0, 40)) console.log('REQ ' + JSON.stringify(r));
