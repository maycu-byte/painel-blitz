// Sonda 2: intercepta a rede da live-map pra descobrir QUAL endpoint traz os alertas (o georss antigo dá 403).
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

const achados = [];
page.on('response', async (resp) => {
  const url = resp.url();
  const ct = (resp.headers()['content-type'] || '').toLowerCase();
  if (!ct.includes('json')) return;
  if (!/waze\.com/.test(url)) return;
  try {
    const t = await resp.text();
    if (/\bPOLICE\b|"alerts"/.test(t)) {
      achados.push({ url: url.slice(0, 130), status: resp.status(), police: (t.match(/POLICE/g) || []).length, len: t.length });
    }
  } catch (_) { /* corpo nao legivel */ }
});

try {
  const r = await page.goto('https://www.waze.com/pt-BR/live-map/directions?to=&from=&lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('pagina status:', r && r.status());
  await page.waitForTimeout(12000); // deixa a página puxar os alertas da área
  // dá um empurrãozinho no mapa pra forçar recarregar os alertas
  try { await page.mouse.move(683, 450); await page.mouse.down(); await page.mouse.move(740, 470, { steps: 5 }); await page.mouse.up(); } catch (_) {}
  await page.waitForTimeout(6000);
} catch (e) {
  console.log('erro-pagina', String(e));
} finally {
  await browser.close();
}
console.log('RESULTADO ' + JSON.stringify(achados.slice(0, 10)));
