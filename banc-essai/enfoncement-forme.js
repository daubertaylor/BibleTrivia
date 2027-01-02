/* ====== BANC « ENFONCÉ, IL GARDE SA FORME » (v451) ======
   « Corrige ce petit défaut. » (Taylor, la photo d'une pierre du Parcours enfoncée : son bas était coupé tout
   droit.) Un bouton enfoncé descend dans son rebord : son contour du bas ne doit pas bouger, ni s'aplatir.
     1. les ronds (pierre, disque) : enfoncés, leur bas n'a plus de morceau plat (moins d'un cinquième de la largeur
        à un quart de point du plus bas), il ne descend pas de plus d'un point, et les flancs ne bougent pas (« juste
        ça, pas autre chose ») ; les autres (pilule, carte, pastille, bouton) gardent leur bas du repos ;
     2. le haut, lui, descend de la hauteur du rebord, et garde son arrondi ;
     3. les vraies pierres du Parcours, photographiées ; 4. aucune erreur.
   Usage : node banc-essai/enfoncement-forme.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html', E = 4;
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 500) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: E, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 40000 });
    /* Le contour : pour chaque colonne, la première et la dernière ligne qui ne sont pas le fond. L'ombre portée est
       coupée pour la mesure (elle s'éteint pendant l'appui). */
    const contour = (clip) => p.screenshot({ clip }).then(b => p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, c.width, c.height).data, f = [a[0], a[1], a[2]], h = [], b = [];
      for (let x = 0; x < c.width; x++) { let y0 = -1, y1 = -1; for (let y = 0; y < c.height; y++) { const k = (y * c.width + x) * 4; if (Math.abs(a[k] - f[0]) + Math.abs(a[k + 1] - f[1]) + Math.abs(a[k + 2] - f[2]) > 90) { if (y0 < 0) y0 = y; y1 = y; } } h.push(y0); b.push(y1); } return { h, b }; }, b.toString('base64')));
    const juger = async (r, prise) => { const clip = { x: Math.floor(r.x) - 3, y: Math.floor(r.y) - 3, width: Math.ceil(r.w) + 6, height: Math.ceil(r.h) + 6 }; const repos = await contour(clip); await prise(); await p.waitForTimeout(160); const bas = await contour(clip); const ec = [], de = [], platDe = (t) => { const m = Math.max(...t); return t.filter(y => y >= m - 0.25 * E).length / E; }, chute = (Math.max(...bas.b) - Math.max(...repos.b)) / E, pl = (t) => t.reduce((a, y, x) => y < 0 ? a : [Math.min(a[0], x), Math.max(a[1], x)], [1e9, -1]), [g0, d0] = pl(repos.b), [g1, d1] = pl(bas.b), marge = (d0 - g0) * 0.27;
      for (let x = 0; x < repos.b.length; x++) { if (repos.b[x] < 0 || x < g0 + marge || x > d0 - marge) continue;   /* le bas ; les flancs se jugent en largeur */ if (bas.b[x] >= 0) ec.push(Math.abs(bas.b[x] - repos.b[x]) / E); de.push((bas.h[x] - repos.h[x]) / E); } ec.sort((a, b) => a - b); de.sort((a, b) => a - b); return { plat: +(platDe(bas.b) / r.w).toFixed(3), chute: +chute.toFixed(2), flanc: +(Math.max(g1 - g0, d0 - d1) / E).toFixed(2), pire: +ec[Math.floor(ec.length * 0.995)].toFixed(2), haut: +de[de.length >> 1].toFixed(2) }; };
    const formes = [['pierre ovale', 62, 57, '50%'], ['rond', 54, 54, '50%'], ['pilule', 190, 48, '999px'], ['carte', 300, 92, '22px'], ['pastille', 58, 58, '24px'], ['bouton', 260, 54, '16px']], res = [];
    for (const [nom, w, h, ray] of formes) {
      await p.evaluate(([w, h, ray]) => { document.querySelectorAll('.forme-banc').forEach(x => x.remove()); const v = document.createElement('div'); v.className = 'forme-banc'; v.style.cssText = 'position:fixed;inset:0;background:#fff;z-index:99999'; const b = document.createElement('button'); b.id = 'fb'; b.style.cssText = 'position:absolute;left:40px;top:200px;border:0;padding:0;background:#3B82DB;box-shadow:inset 0 -6px 0 rgba(0,0,0,.18);width:' + w + 'px;height:' + h + 'px;border-radius:' + ray; v.appendChild(b); document.body.appendChild(v); }, [w, h, ray]); await p.waitForTimeout(80);
      const m = await juger({ x: 40, y: 200, w, h }, () => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 40 + w / 2, y: 200 + h / 2 }] })); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(350); res.push([nom, m]);
    }
    dit('1. enfoncé, un rond reste rond en bas, et rien d\'autre ne change', res.every(([n, m]) => m.flanc <= 0.25 && (/pierre|rond/.test(n) ? m.plat <= 0.2 && m.chute <= 1 : m.pire <= 0.5)), res.map(([n, m]) => n + ' plat ' + m.plat + ', bas ' + m.chute + ', flanc ' + m.flanc).join(' · '));
    dit('2. le haut descend de la hauteur du rebord', res.every(([, m]) => Math.abs(m.haut - 5) <= 0.5), res.map(([n, m]) => n + ' ' + m.haut).join(', '));
    await p.evaluate(() => { document.querySelectorAll('.forme-banc').forEach(x => x.remove()); const q = loadParcours(); for (let u = 0; u < 2; u++) for (let l = 0; l < (u ? 2 : 5); l++) q.faites[cleLecon(u, l)] = dayKey(0); saveParcours(q); allerOnglet('parcours'); }); await p.waitForTimeout(1500); await p.addStyleTag({ content: '.ch-pierre{ filter:none !important; animation:none !important } .ch-pierre, .ch-pierre *{ transition:none !important }' });
    const pr = await p.evaluate(() => { const e = [...document.querySelectorAll('.ch-pierre')].filter(x => { const r = x.getBoundingClientRect(); return r.top > 150 && r.bottom < innerHeight - 120 && !x.disabled && x.closest('.ch-noeud') && x.closest('.ch-noeud').classList.contains('faite') && /-\d/.test(getComputedStyle(x).boxShadow); }); return e.slice(0, 1).map(x => { const r = x.getBoundingClientRect(), c = getComputedStyle(x); return { x: r.left, y: r.top, w: r.width, h: r.height, ray: c.borderBottomLeftRadius, cls: x.className }; }); });
    if (pr.length) { const m = await juger(pr[0], () => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pr[0].x + pr[0].w / 2, y: pr[0].y + pr[0].h / 2 }] })); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); dit('3. une vraie pierre du Parcours garde son bas arrondi', m.plat <= 0.2 && m.chute <= 1 && m.flanc <= 0.25, JSON.stringify({ ...m, ...pr[0] })); } else dit('3. une pierre à toucher', false);
    dit('4. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { dit('le banc va au bout', false, e.message); }
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  tout est bon'); process.exit(ko ? 1 : 0);
})();
