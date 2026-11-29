/* ====== (v386) SUR IPHONE, LE GLISSEMENT PART QUAND L'ÉCRAN EST PEINT ======
   « Sur iOS, j'ai l'impression que les transitions du jeu vont beaucoup plus
     vite que sur Android. »
   Safari date une animation confiée au processeur graphique de l'instant où
   il la confie, avant d'avoir peint l'écran qui arrive : le début du ressort
   était sauté (voir SUR IPHONE, LE GLISSEMENT PART QUAND L'ÉCRAN EST PEINT).
   Sur Safari, le glissement attend donc deux images, posé à son départ, puis
   part — avec ce qui glisse avec lui. Chromium n'est pas Safari : le banc
   force ce mode (window.__peintAvant) et vérifie la mécanique, avec de vrais
   touchers sur la barre du bas :
     1. Chromium n'est pas pris pour Safari (le mode n'y est pas actif seul) ;
     2. mode Safari : le glissement attend au départ (au moins une image
        immobile, l'écran qui arrive à son point de départ), puis le ressort
        part de zéro — aucune image ne saute plus d'un tiers du chemin ;
     3. la barre du bas part AVEC l'écran qu'elle quitte (le Mode Solo) :
        image par image, au même endroit que lui ;
     4. deux onglets touchés coup sur coup : on arrive au second, tout posé
        (un seul écran, sans translation, la barre à sa place) ;
     5. mode Chrome : rien n'attend, le glissement part à la première image ;
     6. aucune erreur.
   Usage : node banc-essai/peint-avant.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

const ouvrir = async (nav, errs, force) => {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: AND, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
  await p.addInitScript((force) => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
    localStorage.setItem('bt_groupes_sonde', JSON.stringify({ installe: true, ouverts: true, version: 1, modo: false, quand: Date.now() }));
    if (force !== null) window.__peintAvant = force;
  }, force);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('barreBas').classList.contains('cachee'); } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.waitForTimeout(1500);
  return { ctx, p };
};
/* Le film d'un passage : à chaque image, où en sont l'écran qui arrive, celui
   qui part et la barre, et l'état de leurs animations. */
const FILMER = (ms) => new Promise(res => {
  const l = []; const t0 = performance.now();
  const x = (el) => { if (!el) return null; const v = getComputedStyle(el).translate; return (!v || v === 'none') ? 0 : parseFloat(v); };
  const tic = () => {
    const pa = typeof passage !== 'undefined' ? passage : null;
    l.push({ t: Math.round(performance.now() - t0), p: !!pa,
      de: pa ? pa.entrantDe : null, W: pa ? pa.W : null,
      ent: pa ? x(pa.entrant) : null, sor: pa ? x(pa.sortant) : null,
      bar: x(document.getElementById('barreBas')),
      etats: pa ? pa.anims.map(a => a.playState).join(',') : '' });
    if (performance.now() - t0 < ms) requestAnimationFrame(tic); else res(l);
  };
  requestAnimationFrame(tic);
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    /* ---- 1 ---- */
    let { ctx, p } = await ouvrir(nav, errs, null);
    const seul = await p.evaluate(() => ({ supports: CSS.supports('-webkit-touch-callout', 'none'), mode: peintAvant() }));
    dit('1. Chromium n\'est pas pris pour Safari', !seul.supports && seul.mode === false, JSON.stringify(seul));
    /* ---- 5 : mode Chrome ---- */
    let film = p.evaluate(FILMER, 1400);
    await p.waitForTimeout(60);
    await p.tap('.bb-onglet[data-o="jeux"]');
    let l = (await film).filter(i => i.p);
    const enPause = l.filter(i => /paused/.test(i.etats)).length;
    dit('5. mode Chrome : rien n\'attend, le glissement part à la première image', l.length > 5 && enPause === 0, 'images en pause ' + enPause + ' sur ' + l.length);
    await ctx.close();

    /* ---- 2 : mode Safari ---- */
    ({ ctx, p } = await ouvrir(nav, errs, true));
    film = p.evaluate(FILMER, 1600);
    await p.waitForTimeout(60);
    await p.tap('.bb-onglet[data-o="jeux"]');
    l = (await film).filter(i => i.p && i.ent !== null);
    const immobiles = l.filter(i => /paused/.test(i.etats) && Math.abs(i.ent - i.de) < 1).length;
    const prog = l.map(i => (i.ent - i.de) / (0 - i.de));
    let saut = 0; for (let k = 1; k < prog.length; k++) saut = Math.max(saut, prog[k] - prog[k - 1]);
    const premier = prog.find(v => v > 0.001);
    dit('2. mode Safari : le glissement attend au départ, puis le ressort part de zéro, sans image qui saute',
      immobiles >= 1 && saut < 0.34 && premier !== undefined && premier < 0.3 && l.length > 8,
      'images immobiles au départ ' + immobiles + ', plus grand pas ' + (saut * 100).toFixed(1) + ' %, premier pas ' + ((premier || 0) * 100).toFixed(1) + ' %, ' + l.length + ' images');
    await p.waitForTimeout(700);
    await p.tap('.bb-onglet[data-o="accueil"]');
    await p.waitForTimeout(1400);

    /* ---- 3 : la barre part avec l'écran qu'elle quitte ---- */
    film = p.evaluate(FILMER, 1600);
    await p.waitForTimeout(60);
    await p.evaluate(() => { const c = document.querySelector('.mode-card[onclick*="solo"]'); if (c) c.click(); else selectMode('solo'); });
    l = (await film).filter(i => i.p && i.sor !== null);
    let ecartMax = 0, bougent = 0;
    l.forEach(i => { if (Math.abs(i.sor) > 0.5) bougent++; ecartMax = Math.max(ecartMax, Math.abs(i.bar - i.sor)); });
    const ecran3 = await p.evaluate(() => state.screen);
    dit('3. la barre du bas part avec l\'écran qu\'elle quitte, image par image', l.length > 5 && bougent > 3 && ecartMax <= 1.5,
      'écran ' + ecran3 + ', écart max ' + ecartMax.toFixed(2) + ' px sur ' + l.length + ' images (' + bougent + ' en mouvement)');
    await p.waitForTimeout(800);
    await p.evaluate(() => { state.screen = 'mode'; render(); });
    await p.waitForTimeout(1400);

    /* ---- 4 : deux onglets coup sur coup ---- */
    await p.tap('.bb-onglet[data-o="jeux"]');
    await p.waitForTimeout(90);
    await p.tap('.bb-onglet[data-o="groupes"]');
    await p.waitForTimeout(2200);
    const pose = await p.evaluate(() => {
      const ecrans = [...document.querySelectorAll('#app > .screen')];
      const t = (el) => { const v = getComputedStyle(el).translate; return (!v || v === 'none') ? 0 : parseFloat(v); };
      const b = document.getElementById('barreBas');
      return { ecran: state.screen, passage: !!passage, n: ecrans.length, x: ecrans.map(t), barre: t(b), cachee: b.classList.contains('cachee'),
               enPause: document.getAnimations().filter(a => a.playState === 'paused').length };
    });
    dit('4. deux onglets touchés coup sur coup : on arrive au second, tout posé', pose.ecran === 'groupes' && !pose.passage && pose.n === 1 && pose.x[0] === 0 && pose.barre === 0 && !pose.cachee && pose.enPause === 0,
      JSON.stringify(pose));
    await ctx.close();
  } catch (e) {
    console.log('  KO  le banc s\'est arrêté : ' + (e.stack || e).toString().slice(0, 400)); ko++;
  }
  dit('6. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — sur Safari, le glissement part quand l\'écran est peint, avec tout ce qui glisse avec lui');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
