/* ====== BANC « UN CHOIX SE POSE D'UN COUP, PARTOUT » (v429) ======
   « Je pense qu'il faudrait faire en sorte que la sélection se remplisse
     d'un coup et plus progressivement, et carrément même retirer beaucoup,
     voire totalement, les remplissages […] fais ça partout sur le jeu,
     partout partout. » (Taylor)
   Ce banc remplace les trois qui exigeaient l'inverse — une encre qui
   s'étale par paliers puis se retire (puce-dun-coup, puce-sans-saut,
   remplir-pages, v325 à v383) — et garde leurs familles de choix :
     — les puces des modes de jeu (durée de la partie, chrono, thème) ;
     — la tuile d'un livre, dans la page « Un livre » ;
     — des puces posées dans une page (Tout / Mentions / Muet).
   Pour chacune, sur iPhone et sur Android, le choix fait au toucher réel :
     1. à la PREMIÈRE image après le toucher, ce qu'on prend est déjà tel
        qu'au repos (sa couleur pleine), et ce qu'on quitte aussi (crème) —
        comparés, pixel à pixel, à leur image une seconde plus tard ;
     2. entre-temps rien ne bouge : à 120 ms et à 350 ms, mêmes images ;
     3. aucune animation de remplissage ne tourne sur eux (seul le voile du
        doigt, ::before, qui s'efface, en a le droit) ;
     4. aucune erreur.
   Le voile du doigt (la teinte posée sous le doigt, puis effacée) n'est pas
   un remplissage : les images sont donc prises hors de lui (zone du voile
   masquée par une règle de banc qui le cache).
   Usage : node banc-essai/choix-d-un-coup.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 360) + ')' : '')); };

const FAMILLES = [
  { nom: 'durée (Courte → Normale)', ouvrir: "state.mode='solo'; state.revision=false; state.screen='setup'; render(); setLength && setLength('courte');",
    prise: '.screen .chip[data-group="len"][data-k="normale"]', quittee: '.screen .chip[data-group="len"][data-k="courte"]' },
  { nom: 'chrono (15 s → 30 s)', ouvrir: "",
    prise: '.screen [data-group="tmr"][data-k="30"]', quittee: '.screen [data-group="tmr"][data-k="15"]', avant: '.screen [data-group="tmr"][data-k="15"]' },
  { nom: 'thème (Tout → AT)', ouvrir: "",
    prise: '.screen [data-group="theme"][data-k="at"]', quittee: '.screen [data-group="theme"][data-k="tout"]', avant: '.screen [data-group="theme"][data-k="tout"]' },
  { nom: 'livre, page « Un livre »', ouvrir: "state.livre='Ésaïe'; ouvrirLivreLocal();",
    prise: '#livreVeil .bk-choix[data-i="IJ"]', quittee: '#livreVeil .bk-choix[data-i="IE"]', attendre: '#livreVeil .bk-choix[data-i="IJ"]' },
  { nom: 'puces dans une page (Tout → Muet)', ouvrir: "fermerFeuilleGroupe && window.__fermer && window.__fermer('livreVeil'); ouvrirFeuilleGroupe('essaiVeil', 'Essai', ICONS.bell, '<div class=\"grp-types grp-notifs\" role=\"radiogroup\">' + ['tout','mentions','muet'].map((k,i)=>'<button class=\"len-chip'+(i===0?' sel':'')+'\" data-egroup=\"n\" data-k=\"'+k+'\" onclick=\"basculerChoix(\\'#essaiVeil [data-egroup=n]\\', \\'sel\\', \\''+k+'\\')\">'+['Tout','Mentions','Muet'][i]+'</button>').join('') + '</div>');",
    prise: '#essaiVeil [data-egroup="n"][data-k="muet"]', quittee: '#essaiVeil [data-egroup="n"][data-k="tout"]', attendre: '#essaiVeil [data-egroup="n"][data-k="muet"]' },
];

(async () => {
  const nav = await chromium.launch();
  for (const [os, ua] of [['iPhone', IOS], ['Android', AND]]) {
    console.log('— ' + os);
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Essai', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
    /* Le voile du doigt n'est pas un remplissage : caché pour la mesure. La
       page des livres reste ouverte après le choix (on la ferme à la main). */
    await p.addStyleTag({ content: '*::before{ visibility:hidden !important; }' });
    await p.evaluate(() => { const f = window.fermerFeuilleGroupe; window.__fermer = f; window.fermerFeuilleGroupe = (id) => { if (id !== 'livreVeil') f(id); }; });
    const pareil = (a, b) => p.evaluate(async ([a, b]) => {
      const lire = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const x = await lire(a), y = await lire(b); if (x.length !== y.length) return 999;
      let s = 0; for (let k = 0; k < x.length; k += 4) s += Math.abs(x[k] - y[k]) + Math.abs(x[k + 1] - y[k + 1]) + Math.abs(x[k + 2] - y[k + 2]);
      return Math.round(s / (x.length / 4) / 3 * 100) / 100;
    }, [a.toString('base64'), b.toString('base64')]);
    const iJ = await p.evaluate(() => BIBLE_BOOKS.indexOf('Jérémie')), iE = await p.evaluate(() => BIBLE_BOOKS.indexOf('Ésaïe'));
    for (const F0 of FAMILLES) {
      const F = Object.assign({}, F0);
      for (const c of ['prise', 'quittee', 'attendre']) if (F[c]) F[c] = F[c].replace('"IJ"', '"' + iJ + '"').replace('"IE"', '"' + iE + '"');
      try {
        if (F.ouvrir) await p.evaluate(F.ouvrir);
        if (F.avant) { await p.evaluate((s) => document.querySelector(s).click(), F.avant); }
        await p.waitForTimeout(900);
        if (F.attendre) await p.waitForSelector(F.attendre, { timeout: 4000 });
        const boite = (s) => p.evaluate((s) => { const e = document.querySelector(s); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + 3, y: r.top + 3, width: r.width - 6, height: r.height - 6 }; }, s);
        const bp = await boite(F.prise); const bq = await boite(F.quittee);
        await p.waitForTimeout(250);
        await p.touchscreen.tap(bp.x + bp.width / 2, bp.y + bp.height / 2);
        const t0 = Date.now();
        const p1 = await p.screenshot({ clip: bp }), q1 = await p.screenshot({ clip: bq });
        const anims = await p.evaluate(([a, b]) => document.getAnimations().filter(x => { const t = x.effect && x.effect.target; return (t && (t.matches(a) || t.matches(b) || t.closest(a) || t.closest(b))) && x.effect.pseudoElement !== '::before' && x.playState === 'running'; }).map(x => (x.animationName || x.transitionProperty || '?') + (x.effect.pseudoElement || '')), [F.prise, F.quittee]);
        await p.waitForTimeout(Math.max(0, 120 - (Date.now() - t0)));
        const p2 = await p.screenshot({ clip: bp }), q2 = await p.screenshot({ clip: bq });
        await p.waitForTimeout(Math.max(0, 350 - (Date.now() - t0)));
        const p3 = await p.screenshot({ clip: bp }), q3 = await p.screenshot({ clip: bq });
        await p.waitForTimeout(1000);
        const pf = await p.screenshot({ clip: bp }), qf = await p.screenshot({ clip: bq });
        const d1 = [await pareil(p1, pf), await pareil(q1, qf)];
        const d2 = [await pareil(p2, pf), await pareil(q2, qf), await pareil(p3, pf), await pareil(q3, qf)];
        const choisie = await p.evaluate((s) => { const e = document.querySelector(s); return e.classList.contains('active') || e.classList.contains('sel') || e.getAttribute('aria-checked') === 'true' || e.classList.contains('choisi') || e.classList.contains('on'); }, F.prise);
        dit('1. ' + F.nom + ' : plein et vidé dès la première image', d1.every(v => v < 2) && choisie, 'écart prise ' + d1[0] + ' · quittée ' + d1[1] + (choisie ? '' : ' · la prise n\'est pas retenue'));
        dit('2. ' + F.nom + ' : rien ne bouge ensuite (120 ms, 350 ms)', d2.every(v => v < 2), d2.join(' / '));
        dit('3. ' + F.nom + ' : aucune animation de remplissage', !anims.length, anims.join(', '));
      } catch (e) { dit(F.nom + ' : mesure impossible', false, e.message.split('\n')[0]); }
    }
    dit('4. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
    await ctx.close();
  }
  await nav.close();
  console.log(ko ? '\n' + ko + ' échec(s)' : '\n  OK — un choix se pose d\'un coup, partout');
  process.exit(ko ? 1 : 0);
})();
