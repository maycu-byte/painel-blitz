// Sonda 4 (último tiro): com a página já carregada (passou o anti-bot), testa os endpoints clássicos do rtserver da Waze.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

let out = [];
try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=16', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(9000);
  out = await page.evaluate(async () => {
    const bbox = 'bottom=-3.82&top=-3.70&left=-38.62&right=-38.44';
    const tries = [
      '/row-rtserver/web/TGeoRSS?format=JSON&types=alerts,traffic&' + bbox,
      '/rtserver/web/TGeoRSS?format=JSON&types=alerts&' + bbox,
      '/live-map/api/georss?types=alerts&env=row&' + bbox,
      '/row-Descartes/app/Archive/GeoRSS?types=alerts&' + bbox,
    ];
    const res = [];
    for (const u of tries) {
      try {
        const r = await fetch(u, { headers: { accept: 'application/json, text/plain, */*' } });
        const txt = await r.text();
        res.push({ u: u.split('?')[0], s: r.status, pol: (txt.match(/POLICE/g) || []).length, len: txt.length, head: txt.slice(0, 70) });
      } catch (e) { res.push({ u: u.split('?')[0], err: String(e).slice(0, 50) }); }
    }
    return res;
  });
} catch (e) { out = [{ erro: String(e).slice(0, 80) }]; } finally { await browser.close(); }

console.log('RESULTADO ' + JSON.stringify(out));
