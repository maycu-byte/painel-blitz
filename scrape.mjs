// Captura a URL COMPLETA que a página pede ao georss (pro parâmetro types exato que a Waze usa).
import { chromium } from 'playwright';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();
const urls = new Set();
page.on('request', (req) => { if (req.url().includes('/georss')) urls.add(req.url()); });
try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(9000);
  for (const [dx, dy] of [[120, 80], [-150, -60]]) { try { await page.mouse.move(683, 450); await page.mouse.down(); await page.mouse.move(683 + dx, 450 + dy, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(4000); } catch (_) {} }
} catch (e) { console.log('erro', String(e)); } finally { await browser.close(); }
for (const u of urls) console.log('GEORSS-URL ' + u);
