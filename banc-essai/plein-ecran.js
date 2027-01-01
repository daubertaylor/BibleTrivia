/* ====== ANDROID, DANS UN ONGLET : LE JEU NE CACHE PAS LES BARRES DU SYSTÈME (v386) ======
   « Lorsqu'on ouvre le clavier, la barre native d'Android s'affiche, et ça
     fait bugger tout l'écran. » — « La barre en bas de navigation, à
     certains moments, elle saute légèrement, elle clignote. » (Taylor)
   Jusqu'à la v385, le jeu passait en plein écran immersif dans Chrome (au
   premier changement d'écran) et s'installait en « fullscreen » : Android
   rendait ses barres avec le clavier, la fenêtre changeait de taille, tout
   se recalait. Depuis la v386, il ne les cache plus (voir ANDROID : PLUS DE
   PLEIN ÉCRAN IMMERSIF). Un téléphone Android, Chrome, de vrais touchers :
     1. une puce et la croix d'un joueur : la puce est prise, le joueur part,
        aucune demande de plein écran ;
     2. la flèche du retour : l'accueil arrive en un seul rendu, toujours sans
        plein écran ;
     3. le Mode Groupe rouvert, chacun des quatre onglets de la barre : jamais
        de plein écran ;
     4. le premier toucher sur la croix d'un joueur : CE joueur part, la carte
        reste la même, sans être reconstruite ni rebondir (v311) ;
     5. (v437) INSTALLÉ, lui, le jeu couvre tout l'écran (voir plein-tenu.js) :
        le manifeste le dit, et c'est le seul chemin vers le plein écran ;
     6. aucune erreur.
   Usage : node banc-essai/plein-ecran.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + d + ')' : '')); };

/* Les demandes de plein écran sont comptées. */
const preparer = () => {
  localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
  localStorage.setItem('bt_groupes_sonde', JSON.stringify({ installe: true, ouverts: true, version: 1, modo: false, quand: Date.now() }));
  window.__demandes = 0;
  const o = Element.prototype.requestFullscreen;
  Element.prototype.requestFullscreen = function () { window.__demandes++; return o.apply(this, arguments); };
};
const centre = (p, sel, n) => p.evaluate(([s, i]) => { const el = document.querySelectorAll(s)[i || 0]; if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, [sel, n || 0]);
const toucher = async (cdp, p, pos, attente) => {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pos.x, y: pos.y }] });
  await p.waitForTimeout(70);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await p.waitForTimeout(attente || 900);
};
const etat = (p) => p.evaluate(() => ({ fs: !!document.fullscreenElement, demandes: window.__demandes, rendus: window.__rendus, ecran: state.screen }));

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, userAgent: UA, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
    await p.addInitScript(preparer);
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 20000 });
    await p.evaluate(() => { state.teams = [{ name: 'Anne' }, { name: 'Benoît' }, { name: 'Chloé' }]; selectMode('group'); });
    await p.waitForTimeout(1800);
    await p.evaluate(() => { window.__rendus = 0; const r0 = window.render; window.render = function () { window.__rendus++; return r0.apply(this, arguments); }; });
    const cdp = await ctx.newCDPSession(p);
    /* ---- 1 ---- */
    await toucher(cdp, p, await centre(p, '[data-group="len"][data-k="courte"]'));
    await toucher(cdp, p, await centre(p, '#teamCard .pl-x', 2));
    const e1 = await etat(p);
    const pris = await p.evaluate(() => ({ courte: state.lengthKey, noms: state.teams.map(t => t.name).join(',') }));
    dit('1. une puce et une croix : choisies, retirée — et aucune demande de plein écran', pris.courte === 'courte' && pris.noms === 'Anne,Benoît' && e1.demandes === 0 && !e1.fs,
      'durée ' + pris.courte + ', joueurs ' + pris.noms + ', demandes ' + e1.demandes);
    /* ---- 2 ---- */
    await p.evaluate(() => { window.__rendus = 0; });
    await toucher(cdp, p, await centre(p, '.app-header .icon-btn'), 1200);
    const e2 = await etat(p);
    dit('2. la flèche du retour : l\'accueil arrive en un seul rendu, sans plein écran', e2.ecran === 'mode' && !e2.fs && e2.demandes === 0 && e2.rendus === 1,
      JSON.stringify(e2));
    /* ---- 3 ---- */
    await toucher(cdp, p, await centre(p, '.mode-card[onclick*="group"]'), 1500);
    const e3 = await etat(p);
    await toucher(cdp, p, await centre(p, '.app-header .icon-btn'), 1200);
    const vus = [];
    for (const o of ['jeux', 'groupes', 'parcours', 'accueil']) {
      const pos = await centre(p, '.bb-onglet[data-o="' + o + '"]');
      if (pos) { await toucher(cdp, p, pos, 1400); vus.push(o + ' ' + (await etat(p)).ecran); }
    }
    const e4 = await etat(p);
    dit('3. le Mode Groupe rouvert, puis les quatre onglets : jamais de plein écran', e3.ecran === 'setup' && vus.length === 4 && !e4.fs && e4.demandes === 0,
      'Mode Groupe ' + e3.ecran + ' · ' + vus.join(', ') + ' · demandes ' + e4.demandes);
    await ctx.close();

    /* ---- 4 : le premier toucher est la croix d'un joueur ---- */
    const ctx2 = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, userAgent: UA, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const q = await ctx2.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await q.route('**/pagead2.googlesyndication.com/**', r => r.abort());
    await q.addInitScript(preparer);
    await q.goto(URL);
    await q.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 20000 });
    await q.evaluate(() => { state.teams = [{ name: 'Anne' }, { name: 'Benoît' }, { name: 'Chloé' }, { name: 'Damien' }]; selectMode('group'); });
    await q.waitForTimeout(1800);
    const c2 = await ctx2.newCDPSession(q);
    const croix = await q.evaluate(() => { window.__carte = document.getElementById('teamCard'); const b = document.querySelectorAll('#teamCard .pl-x')[2].getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; });
    const film = q.evaluate(() => new Promise(res => { const l = []; const t0 = performance.now(); const tic = () => { const c = document.getElementById('teamCard'); l.push(c ? c.getBoundingClientRect().height : -1); if (performance.now() - t0 < 1400) requestAnimationFrame(tic); else res(l); }; requestAnimationFrame(tic); }));
    await c2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: croix.x, y: croix.y }] });
    await q.waitForTimeout(70);
    await c2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const h = await film;
    const fin = await q.evaluate(() => ({ meme: document.contains(window.__carte), noms: state.teams.map(t => t.name).join(','), lignes: document.querySelectorAll('#teamCard .pl-joueur').length, fs: !!document.fullscreenElement, demandes: window.__demandes }));
    let remonte = 0; for (let i = 1; i < h.length; i++) if (h[i] > h[i - 1] + 0.5) remonte = Math.max(remonte, h[i] - h[i - 1]);
    dit('4. premier toucher sur la croix d\'un joueur : CE joueur part, la carte reste la même (sans être reconstruite ni bouger), sans plein écran',
      fin.noms === 'Anne,Benoît,Damien' && fin.lignes === 3 && fin.meme && remonte === 0 && !fin.fs && fin.demandes === 0,
      fin.noms + ', même carte ' + fin.meme + ', plus grand rebond ' + remonte.toFixed(1) + ' px, demandes ' + fin.demandes);
    await ctx2.close();

    /* ---- 5 : le manifeste ---- */
    const man = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
    dit('5. le jeu installé, lui, s\'ouvre en plein écran par son manifeste, « standalone » en repli',
      man.display === 'fullscreen' && JSON.stringify(man.display_override) === '["fullscreen","standalone"]', JSON.stringify({ display: man.display, display_override: man.display_override }));
  } catch (e) {
    console.log('  KO  le banc s\'est arrêté : ' + (e.stack || e).toString().slice(0, 400)); ko++;
  }
  dit('6. aucune erreur', errs.length === 0, errs.slice(0, 2).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ECHEC — ' + ko + ' point(s)' : '\n  OK — Android garde ses barres : le clavier n\'en fait plus surgir aucune');
  process.exit(ko ? 1 : 0);
})();
