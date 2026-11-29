/* ====== ANDROID : LA BARRE DU BAS NE BOUGE PAS ENTRE DEUX ONGLETS (v386) ======
   « La barre en bas de navigation, pour aller dans l'accueil, groupe, etc., à
     certains moments, elle saute légèrement, elle clignote, lorsque je clique
     dessus, lorsque je me déplace. » (Taylor, après les v343 et v359)
   Le saut venait du plein écran qu'Android installait après le changement
   d'écran : la fenêtre grandissait, la barre se recalait. Depuis la v386, le
   jeu ne demande plus le plein écran (voir ANDROID : PLUS DE PLEIN ÉCRAN
   IMMERSIF). Ce banc filme la barre, image par image, processeur ralenti six
   fois comme un téléphone modeste, avec de vrais touchers sur ses onglets :
     1. entre deux onglets, la barre ne bouge pas d'un pixel (seule sa
        pastille glisse), et la fenêtre ne change pas de taille ;
     2. deux onglets touchés coup sur coup : pareil ;
     3. aucune demande de plein écran, nulle part ;
     4. aucune erreur.
   Usage : node banc-essai/plein-ecran-passage.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 400) + ')' : '')); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, userAgent: AND, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
  await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
    localStorage.setItem('bt_groupes_sonde', JSON.stringify({ installe: true, ouverts: true, version: 1, modo: false, quand: Date.now() }));
    window.__demandes = 0;
    const o = Element.prototype.requestFullscreen;
    Element.prototype.requestFullscreen = function () { window.__demandes++; return o.apply(this, arguments); }; });
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('barreBas').classList.contains('cachee'); } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.waitForTimeout(1500);
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  /* Le film : le haut, la gauche et la hauteur de la barre, et la fenêtre, à chaque image. */
  const filmer = (ms) => p.evaluate((ms) => new Promise(res => {
    const l = []; const t0 = performance.now();
    const tic = () => { const b = document.getElementById('barreBas').getBoundingClientRect();
      l.push([+b.top.toFixed(2), +b.left.toFixed(2), +b.height.toFixed(2), innerHeight]);
      if (performance.now() - t0 < ms) requestAnimationFrame(tic); else res(l); };
    requestAnimationFrame(tic); }), ms);
  const ecart = (l) => { const t = l.map(x => x[0]), g = l.map(x => x[1]), h = l.map(x => x[2]), f = l.map(x => x[3]);
    const e = (a) => Math.max(...a) - Math.min(...a); return { haut: +e(t).toFixed(2), gauche: +e(g).toFixed(2), hauteur: +e(h).toFixed(2), fenetre: e(f), images: l.length }; };

  /* 1 */
  const fautes = [], vus = [];
  for (const o of ['jeux', 'groupes', 'parcours', 'accueil']) {
    const film = filmer(2600);
    await p.waitForTimeout(80);
    await p.tap('.bb-onglet[data-o="' + o + '"]');
    const e = ecart(await film);
    vus.push(o + ' ' + JSON.stringify(e));
    if (e.haut > 0.5 || e.gauche > 0.5 || e.hauteur > 0.5 || e.fenetre !== 0 || e.images < 10) fautes.push(o + ' ' + JSON.stringify(e));
    await p.waitForTimeout(600);
  }
  dit('1. entre deux onglets, la barre ne bouge pas d\'un pixel, la fenêtre ne change pas', !fautes.length, fautes[0] || vus.join(' · '));

  /* 2 */
  const film2 = filmer(3600);
  await p.waitForTimeout(80);
  await p.tap('.bb-onglet[data-o="jeux"]');
  await p.waitForTimeout(250);
  await p.tap('.bb-onglet[data-o="groupes"]');
  const e2 = ecart(await film2);
  const ou = await p.evaluate(() => state.screen);
  dit('2. deux onglets touchés coup sur coup : la barre ne bouge pas', ou === 'groupes' && e2.haut <= 0.5 && e2.gauche <= 0.5 && e2.fenetre === 0, ou + ' ' + JSON.stringify(e2));

  /* 3 */
  const d = await p.evaluate(() => ({ demandes: window.__demandes, fs: !!document.fullscreenElement }));
  dit('3. aucune demande de plein écran, nulle part', d.demandes === 0 && !d.fs, JSON.stringify(d));

  dit('4. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la barre du bas reste où elle est, d\'un onglet à l\'autre');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
