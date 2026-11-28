// Fase A (final): captura os HEADERS que a página manda ao georss + o corpo do 403, pra entender a proteção.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

page.on('request', (req) => {
  if (req.url().includes('/georss')) console.log('GEORSS-REQ ' + JSON.stringify({ url: req.url().slice(0, 90), headers: req.headers() }));
});
page.on('response', async (resp) => {
  if (!resp.url().includes('/georss')) return;
  let b = ''; try { b = await resp.text(); } catch (_) {}
  console.log('GEORSS-RESP ' + JSON.stringify({ status: resp.status(), len: b.length, body: b.slice(0, 180) }));
});

try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(8000);
  for (const [dx, dy] of [[120, 80], [-150, -60]]) {
    try { await page.mouse.move(683, 450); await page.mouse.down(); await page.mouse.move(683 + dx, 450 + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(5000); } catch (_) {}
  }
} catch (e) { console.log('erro', String(e)); } finally { await browser.close(); }
