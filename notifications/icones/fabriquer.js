/* ====== LES VIGNETTES DES NOTIFICATIONS (v335) ======
   L'image à droite d'une notification Android, une par sorte (voir ICONES
   dans sw.js). Elles ne sont pas dessinées à part : ce sont les pastilles du
   JEU, lues dans le jeu lui-même — la palette (--pal-*), les icônes (ICONS,
   LOGOS_GROUPE, ACH_ICONS) —, puis posées sur une page vierge, fond
   transparent, et photographiées. Une couleur ou une icône change dans le
   jeu : on relance, et les notifications suivent.
     — une pastille du jeu : coins de 14 px pour 43 (--r-ico), l'icône
       blanche et PLEINE dedans avec la marge de .mode-icon, le rebord du
       bas de la DA (v432) au lieu de l'ancien reflet du haut ;
     — 168 px de côté : la grande image d'une notification fait 64 dp, et
       Chrome RÉDUIT SANS LISSER une image plus grande que l'écran ne la
       montre (NotificationBuilderBase.ensureNormalizedIcon) ; 168, c'est
       64 dp sur les écrans les plus courants (2,625) : pas de réduction là,
       ni sur tout écran plus dense ;
     — la pastille occupe 64 % de l'image : à côté du rond de l'app, à
       gauche, elle a la même présence, pas celle d'une photo.
   Le petit pictogramme (badge.png) se fait à part, voir badge.js.
   Usage : node notifications/icones/fabriquer.js http://127.0.0.1:8099/index.html */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const ICI = __dirname;
const PART = 0.64, PX = 168;
/* La sorte, sa teinte, son icône — la même que celle qui la porte dans le
   jeu : la flamme (le logo de groupe, plein : la flamme du compteur est en
   couleurs), la cible de la page À revoir, la coupe de la Progression, le
   parchemin pour le verset, la bougie et le livre des rappels de prière et
   de lecture (Réglages), la cloche des Notifications, les bulles de l'onglet
   des groupes, la manette d'une partie, le bouclier de la modération. */
const SORTES = [
  ['flamme',     'feu',     'LOGOS_GROUPE[5].svg'],   // (v393) la flamme ; (v432) pleine, comme tout logo de groupe
  ['revoir',     'pourpre', "plein('cible')"],
  ['absence',    'vert',    "plein('trophy')"],   // (v437) gardée : un téléphone encore à une version d'avant la demande (voir humeurs.js)
  ['verset',     'or',      'ACH_ICONS.scroll'],      // (v392) le rouleau de la Torah ; (v432) plein
  ['priere',     'indigo',  "plein('priere')"],      // (v391) la bougie des Réglages ; (v432) pleine
  ['lecture',    'rose',    "plein('book')"],
  ['rappels',    'jade',    "plein('bell')"],
  ['message',    'corail',  "plein('bulles')"],
  ['partie',     'corail',  "plein('manette')"],
  ['moderation', 'ardoise', "plein('bouclier')"],
];
/* Le feu n'est pas dans la palette des pastilles (--feu est une teinte de
   verre) : son dégradé est posé ici, à la manière des autres. */
const FEU = ['#F7883F', '#E25A12'];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const ctx = await nav.newContext({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 4, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.route('**/supabase-js@2*', (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
    const lu = await p.evaluate(([sortes, feu]) => {
      const cs = getComputedStyle(document.documentElement);
      const v = (n) => cs.getPropertyValue(n).trim();
      return sortes.map(([nom, teinte, expr]) => ({ nom, svg: eval(expr),
        a: teinte === 'feu' ? feu[0] : v('--pal-' + teinte + '-a'),
        b: teinte === 'feu' ? feu[1] : v('--pal-' + teinte + '-b') }));
    }, [SORTES, FEU]);
    const q = await ctx.newPage();
    await q.setContent('<!doctype html><html style="background:transparent"><body style="margin:0;background:transparent"></body></html>');
    for (const s of lu) {
      await q.evaluate(([s, part, px]) => {
        document.body.innerHTML = '';
        /* (v432) Des mesures entières (en pixels de l'écran × 4) : une pastille
           de 26,88 px était posée au demi-pixel près, et le glyphe tombait
           0,5 px à droite et en bas. Et le glyphe est centré sur la FACE, au-
           dessus du rebord (comme dans le jeu), pas sur la pastille entière. */
        const cote = px / 4, t = 28, k = t / 43.2, pad = 6, levre = 2.5;   // pastille à 7 px du bord, glyphe de 16 px à 13 px : tout tombe sur des pixels entiers (Chromium cale un <svg> sur le pixel entier)
        const d = document.createElement('div');
        d.id = 'v';
        d.style.cssText = `width:${cote}px;height:${cote}px;display:flex;align-items:center;justify-content:center;`;
        d.innerHTML = `<span style="width:${t}px;height:${t}px;border-radius:9px;padding:${pad}px;box-sizing:border-box;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(180deg, ${s.a}, ${s.b});box-shadow:inset 0 -${levre}px 0 rgba(0,0,0,0.16);">${s.svg}</span>`;
        const g = d.querySelector('svg'); g.style.width = '100%'; g.style.height = '100%'; g.style.display = 'block'; g.style.translate = '0 ' + (-levre / 2) + 'px';
        document.body.appendChild(d);
      }, [s, PART, PX]);
      await q.locator('#v').screenshot({ path: path.join(ICI, s.nom + '.png'), omitBackground: true });
      console.log('  ' + s.nom + '.png   ' + s.a + ' → ' + s.b);
    }
  } finally { await nav.close(); }
})();
