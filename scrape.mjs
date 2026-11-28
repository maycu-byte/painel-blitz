// Sonda: um navegador headless (Chromium real) renderiza a live-map da Waze para passar o anti-bot,
// e então chama o georss de dentro da página (mesma origem, com cookie). Só loga o resultado.
import { chromium } from 'playwright';

const BBOX = { top: -3.70, bottom: -3.82, left: -38.62, right: -38.44 }; // Fortaleza (teste)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();

let saiu = { status: 'nao-rodou' };
try {
  const resp = await page.goto('https://www.waze.com/live-map', { waitUntil: 'domcontentloaded', timeout: 60000 });
  console.log('pagina live-map status:', resp && resp.status());
  await page.waitForTimeout(9000); // deixa o desafio do Cloudflare/JS assentar e setar cookie

  const url = `https://www.waze.com/live-map/api/georss?top=${BBOX.top}&bottom=${BBOX.bottom}&left=${BBOX.left}&right=${BBOX.right}&env=row&types=alerts`;
  saiu = await page.evaluate(async (u) => {
    try {
      const r = await fetch(u, { headers: { accept: 'application/json' } });
      if (r.status !== 200) return { status: r.status, amostra: (await r.text()).slice(0, 120) };
      const j = await r.json();
      const a = j.alerts || [];
      const pol = a.filter((x) => x.type === 'POLICE');
      return { status: 200, alertas: a.length, police: pol.length, exemplo: pol[0] ? { type: pol[0].type, subtype: pol[0].subtype, location: pol[0].location } : (a[0] ? Object.keys(a[0]) : null) };
    } catch (e) { return { status: 'erro-fetch', msg: String(e) }; }
  }, url);
} catch (e) {
  saiu = { status: 'erro-pagina', msg: String(e) };
} finally {
  await browser.close();
}
console.log('RESULTADO ' + JSON.stringify(saiu));
