// Fase A (prova): token reCAPTCHA Enterprise (key fixo) + georss com header x-recaptcha-token.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const KEY = '6Lf4WdUqAAAAAEUYUvzyLYIkO3PoFAqi8ZHGiDLW'; // site key público da Waze
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

let out = { status: 'nao-rodou' };
try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(12000);
  out = await page.evaluate(async (key) => {
    let g = null;
    for (let i = 0; i < 40; i++) {
      g = window.grecaptcha && (window.grecaptcha.enterprise || window.grecaptcha);
      if (g && g.execute) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (!g || !g.execute) return { erro: 'grecaptcha nao carregou' };
    let token = null;
    try { await new Promise((r) => g.ready(r)); token = await g.execute(key, { action: 'get_georss' }); } catch (e) { return { erro: 'token ' + e }; }
    const u = '/live-map/api/georss?top=-3.736&bottom=-3.748&left=-38.531&right=-38.510&env=row&types=alerts,traffic';
    try {
      const r = await fetch(u, { headers: { 'x-recaptcha-token': token, accept: 'application/json, text/plain, */*' } });
      const t = await r.text();
      let alertas = 0, police = 0, tipos = '';
      try { const j = JSON.parse(t); const a = j.alerts || []; alertas = a.length; police = a.filter((x) => x.type === 'POLICE').length; tipos = JSON.stringify([...new Set(a.map((x) => x.type))].slice(0, 8)); } catch (_) {}
      return { status: r.status, len: t.length, alertas, police, tipos, head: t.slice(0, 90) };
    } catch (e) { return { erro: 'fetch ' + e }; }
  }, KEY);
} catch (e) { out = { erro: 'pagina ' + e }; } finally { await browser.close(); }

console.log('PROVA ' + JSON.stringify(out));
