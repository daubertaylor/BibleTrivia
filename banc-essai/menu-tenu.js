/* ====== BANC « LE MENU NE SE ROUVRE PLUS » (v385) ======
   « Les volets déroulants du bas vers le haut, une fois qu'ils sont
     totalement ouverts, ils se relancent une deuxième fois, comme s'ils se
     rouvraient. Règle ça, c'est pas corrigé. »
   Chromium ne montre pas le défaut : la montée y est d'un seul tenant. Ce banc
   vérifie donc ce qui ne doit plus arriver, quel que soit le navigateur :
     1. le menu (celui d'un message) monte du même chemin qu'avant, image par
        image, et se pose à la même place ;
     2. au départ, la valeur de base de son « transform » ne change pas —
        rien que Safari pourrait transitionner en même temps que la montée ;
     3. la montée se fait sur sa propre propriété (translate) ;
     4. à l'arrivée, la montée garde la main (« both ») : aucun passage de
        témoin au style de base, et plus rien ne bouge ensuite ;
     5. le doigt tire encore le menu (son « transform » s'ajoute à la montée
        tenue) ;
     6. aucune erreur.
   Usage : node banc-essai/menu-tenu.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
/* Le chemin d'avant (v384), relevé image par image : le haut du menu, en px. */
const CHEMIN = [837, 819, 796, 769, 742, 715, 689, 665, 643, 623, 605, 590, 576, 565, 554, 546, 538, 532, 526, 522, 518, 514, 511, 509, 507, 505, 504, 503, 502, 501, 500, 500, 499];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => new Promise(res => {
      const t0 = performance.now(), haut = [], bases = [];
      const v = ouvrirFeuilleGroupe('grpActionsVeil', 'Essai', '', '<div style="height:260px">contenu</div>');
      const f = v.querySelector('.settings-sheet');
      /* La valeur de base du transform, animations retirées du calcul : on la lit sur un jumeau sans animation. */
      const base = () => { const c = f.cloneNode(false); c.style.animation = 'none'; c.style.transition = 'none'; f.parentNode.appendChild(c); const t = getComputedStyle(c).transform; c.remove(); return t; };
      bases.push(base());
      const avant = new MutationObserver(() => { if (f.classList.contains('monte') && bases.length < 2) bases.push(base()); });
      avant.observe(f, { attributes: true, attributeFilter: ['class'] });
      const image = () => {
        haut.push(Math.round(f.getBoundingClientRect().top));
        if (performance.now() - t0 < 1500) requestAnimationFrame(image);
        else {
          avant.disconnect();
          const a = f.getAnimations().find(x => x.animationName === 'sheetIn');
          const kf = a ? a.effect.getKeyframes() : [];
          res({ haut, bases, anim: a ? { etat: a.playState, remplit: a.effect.getComputedTiming().fill } : null,
                prop: kf.length ? Object.keys(kf[0]).filter(k => /translate|transform/.test(k)) : [] });
        }
      };
      requestAnimationFrame(image);
    }));
    const enMouvement = r.haut.filter(h => h < 844);
    const ecart = enMouvement.slice(0, CHEMIN.length).reduce((m, h, i) => Math.max(m, Math.abs(h - CHEMIN[i])), 0);
    dit('1. le menu monte du même chemin qu\'avant, image par image, et se pose à la même place (499 px)',
      enMouvement.length >= CHEMIN.length && ecart <= 2 && r.haut[r.haut.length - 1] === 499, 'écart max ' + ecart + ' px · ' + enMouvement.slice(0, 12).join(' ') + ' … ' + r.haut[r.haut.length - 1]);
    dit('2. au départ, la valeur de base de son « transform » ne change pas (rien à transitionner en même temps que la montée)',
      r.bases.length === 2 && r.bases[0] === r.bases[1], JSON.stringify(r.bases));
    dit('3. la montée se fait sur sa propre propriété (translate)', r.prop.length && r.prop.every(k => k === 'translate'), JSON.stringify(r.prop));
    const fin = r.haut.slice(-30);
    dit('4. à l\'arrivée, la montée garde la main (« both ») et plus rien ne bouge ensuite',
      !!r.anim && r.anim.remplit === 'both' && r.anim.etat === 'finished' && fin.every(h => h === 499), JSON.stringify(r.anim) + ' · fin ' + [...new Set(fin)].join(','));
    /* 5 : le doigt tire le menu */
    const tire = await p.evaluate(() => { const f = document.querySelector('#grpActionsVeil .settings-sheet'); const h0 = f.getBoundingClientRect().top;
      /* comme attachSheetDrag : « dragging » (sans transition), puis le transform du doigt */
      f.classList.add('dragging'); f.style.transform = 'translateZ(0) translateY(80px)'; const h1 = f.getBoundingClientRect().top;
      f.style.transform = ''; f.classList.remove('dragging'); return { h0: Math.round(h0), h1: Math.round(h1) }; });
    dit('5. le doigt tire encore le menu (son « transform » s\'ajoute à la montée tenue)', tire.h1 - tire.h0 === 80, JSON.stringify(tire));
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('6. aucune erreur', errs.length === 0, errs.join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le menu monte d\'un seul geste et garde la main jusqu\'au bout');
  process.exit(ko ? 1 : 0);
})();
