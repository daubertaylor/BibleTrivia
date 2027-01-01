/* ====== LE LANCEMENT SANS SACCADE, ET LA CROIX QUI SUIT SON JOUEUR (v441) ======
   « Une fois sur deux à peu près, j'ai une petite saccade lorsque je lance
     l'application, vraiment au lancement. » (Taylor)
     1. iPhone installé : iOS donne d'abord une hauteur trop courte, puis la
        bonne ; ni la tête ni le nom ne bougent d'un pixel, et ils sont où
        l'image de lancement les montre ;
     2. ailleurs (navigateur, Android), rien ne change : mêmes places ;
     3. le fondu vers l'accueil : aucune image perdue au-delà de 50 ms ; et même
        si le téléphone est occupé sept dixièmes de seconde au pire moment, il
        se voit en entier (« j'ai perdu l'animation », v442) ;
        (la mise à jour qui rechargeait la page : reseau-faible.js, point 4)
   « Lorsque j'appuie sur un joueur, le joueur s'enfonce et la petite croix
     reste en place où elle était. »
     4. Mode Groupe : la croix descend et remonte avec son joueur, au pixel ;
        les croix des autres ne bougent pas ;
     5. aucune erreur.
   Usage : node banc-essai/lancement.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ouvrir = async (vue, installe) => {
    const ctx = await nav.newContext({ viewport: vue, screen: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript((i) => { if (i) Object.defineProperty(navigator, 'standalone', { get: () => true }); localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
      window.__m = []; let t0 = 0; (function f(t) { const d = document.querySelector('#depart.part'); if (d && t0) window.__m.push(Math.round(t - t0)); t0 = t; requestAnimationFrame(f); })(0); }, installe);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL, { waitUntil: 'commit' }); await p.waitForSelector('#depart .dp-mot', { state: 'attached' }); return { ctx, p };
  };
  const places = (p) => p.evaluate(() => { const q = (s) => { const r = document.querySelector('#depart ' + s).getBoundingClientRect(); return [r.top, r.left, r.width].map(x => +x.toFixed(1)); }; return q('.dp-tete').concat(q('.dp-mot')); });
  const ecart = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
  try {
    const [I, N] = await Promise.all([ouvrir({ width: 393, height: 793 }, true), ouvrir({ width: 393, height: 852 }, false)]);
    const i1 = await places(I.p), n1 = await places(N.p); await I.p.setViewportSize({ width: 393, height: 852 }); await I.p.waitForTimeout(120); const i2 = await places(I.p);
    dit('1. iPhone installé : la hauteur change en route, la tête et le nom ne bougent pas', ecart(i1, i2) < 0.6 && ecart(i2, n1) < 1.1, 'avant ' + i1 + ' · après ' + i2 + ' · écran entier ' + n1);
    dit('2. ailleurs : le calage d\'avant, sans hauteur forcée', await N.p.evaluate(() => !document.documentElement.classList.contains('ecran-entier')));
    await I.ctx.close(); const { p } = N;
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 });
    const m = await p.evaluate(() => window.__m); dit('3. le fondu vers l\'accueil : aucune image perdue', m.length > 10 && Math.max(...m) <= 50, m.length + ' images, la plus longue ' + Math.max(...m) + ' ms');
    { const O = await ouvrir({ width: 393, height: 852 }, false); await O.p.evaluate(() => { window.__o = []; const voir = () => { const d = document.getElementById('depart'); if (d && d.classList.contains('part')) window.__o.push(+getComputedStyle(d).opacity); if (d) requestAnimationFrame(voir); else window.__parti = true; }; requestAnimationFrame(voir);
        new MutationObserver((l, mo) => { const d = document.getElementById('depart'); if (d && d.classList.contains('part')) { mo.disconnect(); const f = performance.now() + 700; while (performance.now() < f) {} } }).observe(document.getElementById('depart'), { attributes: true, attributeFilter: ['class'] }); });
      await O.p.waitForFunction(() => window.__parti, null, { timeout: 30000 }); const o = await O.p.evaluate(() => window.__o), entre = o.filter(x => x > 0.03 && x < 0.97).length;
      dit('3 bis. téléphone occupé au pire moment : le fondu se voit quand même en entier', entre >= 12 && o[o.length - 1] < 0.1, entre + ' images de fondu, dernière à ' + o[o.length - 1]); await O.ctx.close(); }
    await p.evaluate(() => { state.mode = 'group'; state.teams = [{ name: 'Ana' }, { name: 'Léa' }, { name: 'Sam' }]; state.screen = 'setup'; render(); }); await p.waitForTimeout(900);
    const r = await p.evaluate(async () => { const P = [...document.querySelectorAll('.place')].filter(x => x.querySelector('.pl-x')), b = P[0].querySelector('.pl-btn'), x = P[0].querySelector('.pl-x'), y = P[1].querySelector('.pl-x'), h = (e) => e.getBoundingClientRect().top, d = (ms) => new Promise(r => setTimeout(r, ms)), b0 = h(b), x0 = h(x), y0 = h(y), q = b.getBoundingClientRect();
      const env = (t) => b.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 3, pointerType: 'touch', isPrimary: true, button: 0, clientX: q.left + q.width / 2, clientY: q.top + q.height - 12 }));
      env('pointerdown'); await d(260); const bas = [h(b) - b0, h(x) - x0, h(y) - y0]; env('pointerup'); let pire = 0; for (let i = 0; i < 24; i++) { await d(12); pire = Math.max(pire, Math.abs((h(b) - b0) - (h(x) - x0))); } await d(200); return { bas: bas.map(v => +v.toFixed(2)), fin: [h(b) - b0, h(x) - x0].map(v => +v.toFixed(2)), pire: +pire.toFixed(2), n: P.length }; });
    dit('4. la croix descend et remonte avec son joueur', r.n === 3 && r.bas[0] >= 2 && Math.abs(r.bas[0] - r.bas[1]) < 0.2 && r.bas[2] === 0 && r.pire < 0.5 && Math.abs(r.fin[0]) < 0.1 && Math.abs(r.fin[1]) < 0.1, JSON.stringify(r));
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  /* Ce qu'Android montre avant la page : l'icône « any » du manifeste, posée sur la couleur du manifeste. */
  try {
    const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..'), man = JSON.parse(fs.readFileSync(path.join(R, 'manifest.json'), 'utf8')), any = man.icons.filter(x => x.purpose === 'any'), p = await nav.newPage();
    const r = await p.evaluate(async (L) => { const o = []; for (const [n, u] of L) { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'), t = c.width = c.height = i.naturalWidth, g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, t, t).data; let x0 = t, x1 = 0, y0 = t, y1 = 0, bord = 0; for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) if (d[(y * t + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (!x || !y || x === t - 1 || y === t - 1) bord++; } o.push({ n, t, bord, large: +((x1 - x0) / t).toFixed(3), milieu: +((y0 + y1) / 2 / t).toFixed(3) }); } return o; }, any.map(x => [x.src, 'data:image/png;base64,' + fs.readFileSync(path.join(R, x.src)).toString('base64')]));
    dit('4 bis. Android : la tête entière, sans carré, à la taille du chargement', man.background_color === '#0FA968' && r.length === 3 && r.every(x => !x.bord && Math.abs(x.large - 0.735) < 0.02 && Math.abs(x.milieu - 0.389) < 0.02), JSON.stringify(r));
  } catch (e) { dit('4 bis. Android : la tête entière, sans carré', false, e.message.slice(0, 200)); }
  dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le lancement est net'); process.exit(ko ? 1 : 0);
})();
