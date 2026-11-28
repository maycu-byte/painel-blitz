// Fase A (prova): gera o token reCAPTCHA na página e chama o georss com o header x-recaptcha-token.
import { chromium } from 'playwright';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-blink-features=AutomationControlled'] });
const ctx = await browser.newContext({ locale: 'pt-BR', userAgent: UA, viewport: { width: 1366, height: 900 } });
const page = await ctx.newPage();

let out = { status: 'nao-rodou' };
try {
  await page.goto('https://www.waze.com/live-map?lat=-3.742&lon=-38.52&zoom=15', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(9000);
  out = await page.evaluate(async () => {
    const s = [...document.scripts].map((x) => x.src).find((u) => /recaptcha.*render=/.test(u));
    const key = s ? new URL(s).searchParams.get('render') : null;
    const g = window.grecaptcha && (window.grecaptcha.enterprise || window.grecaptcha);
    if (!key || !g || !g.execute) return { erro: 'sem grecaptcha', key, ent: !!(window.grecaptcha && window.grecaptcha.enterprise) };
    let token = null;
    try { await new Promise((r) => g.ready(r)); token = await g.execute(key, { action: 'get_georss' }); } catch (e) { return { erro: 'token ' + e, key }; }
    const u = '/live-map/api/georss?top=-3.736&bottom=-3.748&left=-38.531&right=-38.510&env=row&types=alerts,traffic';
    try {
      const r = await fetch(u, { headers: { 'x-recaptcha-token': token, accept: 'application/json, text/plain, */*' } });
      const t = await r.text();
      let alertas = 0, police = 0, tipos = '';
      try { const j = JSON.parse(t); const a = j.alerts || []; alertas = a.length; const pol = a.filter((x) => x.type === 'POLICE'); police = pol.length; tipos = JSON.stringify([...new Set(a.map((x) => x.type))].slice(0, 8)); } catch (_) {}
      return { key: key.slice(0, 10) + '...', status: r.status, len: t.length, alertas, police, tipos, head: t.slice(0, 100) };
    } catch (e) { return { erro: 'fetch ' + e, key }; }
  });
} catch (e) { out = { erro: 'pagina ' + e }; } finally { await browser.close(); }

console.log('PROVA ' + JSON.stringify(out));
