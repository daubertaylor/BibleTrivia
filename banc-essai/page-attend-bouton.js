/* ====== BANC « LA PAGE ATTEND LE BOUTON » (v451) ======
   « Dans une partie, quand je clique sur Question suivante, je veux que le bruit du bouton se fasse
     entièrement, et pas que ça me fasse passer à la page d'après avant que le bruit soit terminé : le bruit
     du clic et du relâchement. »
     1. Solo, au doigt, toucher bref puis long : « enfonce », « remonte », puis seulement la question
        suivante, au moins 100 ms après le début du « remonte », et moins de 0,3 s après le lâcher ;
     2. le bouton est remonté (à moins d'un pixel) quand la page change ;
     3. deux touchers coup sur coup : une seule question d'avance ;
     4. l'écran se redessine pendant que le bouton remonte (un adversaire répond) : le toucher n'est pas perdu ;
     5. « Voir les résultats », « Rejouer », « Valider » et « Suivant » dans un jeu : même règle ;
     6. sans toucher (clavier), rien à attendre ; effets coupés : la page attend pareil, en silence ;
     7. un bouton en relief qui quitte l'écran aussitôt joue quand même son « remonte » ;
     8. aucune erreur.
   Usage : node banc-essai/page-attend-bouton.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 360) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return gestesPrets.size === Object.keys(GESTES_SON).length; } catch (e) { return false; } }, null, { timeout: 45000 });
    const cdp = await ctx.newCDPSession(p);
    await p.evaluate(() => { window.__s = []; const a = sonGeste; window.sonGeste = function (n) { if (settings.sfx) __s.push([n, performance.now()]); return a.apply(this, arguments); };
      const r = render; window.render = function () { __s.push(['PAGE', performance.now(), window.__btn && window.__btn.isConnected ? __btn.getBoundingClientRect().top - __haut : null]); return r.apply(this, arguments); };
      addEventListener('pointerup', () => __s.push(['leve', performance.now()]), true); });
    /* Un vrai doigt : posé, levé « ms » plus tard. */
    const toucher = async (sel, ms, fois) => {
      const c = await p.evaluate(s => { const b = [...document.querySelectorAll(s)].find(x => { const q = x.getBoundingClientRect(); return q.width > 0 && !x.closest('.screen-exit'); }); if (!b) return null; b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); window.__btn = b; window.__haut = q.top; __s.length = 0; return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel);
      if (!c) throw new Error('introuvable : ' + sel);
      for (let i = 0; i < (fois || 1); i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [c] }); await p.waitForTimeout(ms); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
      await p.waitForTimeout(700); return p.evaluate(() => __s.slice());
    };
    const lire = (r) => { const t = n => (r.find(x => x[0] === n) || [])[1], pg = r.find(x => x[0] === 'PAGE'); return { suite: r.map(x => x[0]).join(' '), apresRemonte: Math.round(pg ? pg[1] - t('remonte') : -1), apresLever: Math.round(pg ? pg[1] - t('leve') : -1), ecart: pg && pg[2] !== null ? Math.round(pg[2] * 10) / 10 : null }; };
    const bon = (m) => /^(enfonce leve remonte|enfonce remonte leve|leve enfonce remonte) PAGE/.test(m.suite) && m.apresRemonte >= 100 && m.apresLever <= 340;
    const reveler = () => p.evaluate(() => { const q = currentQ(); state.revealed = true; state.soloSelected = q.correct; render(); });
    await p.touchscreen.tap(200, 60); await p.waitForFunction(() => actx && actx.state === 'running' && audioUnlocked, null, { timeout: 8000 });
    await p.evaluate(() => { state.mode = 'solo'; settings.music = false; state.screen = 'mode'; render(); }); await p.waitForTimeout(900);
    await p.evaluate(() => { const c = [...document.querySelectorAll('.mode-card')].find(x => /Solo/.test(x.textContent)); c.click(); }); await p.waitForTimeout(1000);
    await p.evaluate(() => startGame()); await p.waitForTimeout(900);
    const mes = [];
    for (const ms of [25, 90, 260]) { await reveler(); await p.waitForTimeout(500); const i0 = await p.evaluate(() => state.currentIndex); const m = lire(await toucher('.btn-next', ms)); m.de = await p.evaluate(i => state.currentIndex - i, i0); m.ms = ms; mes.push(m); }
    dit('1. « Question suivante » : l\'appui et le relâchement en entier, puis la page', mes.every(m => bon(m) && m.de === 1), JSON.stringify(mes));
    dit('2. le bouton est remonté quand la page change', mes.every(m => m.ecart !== null && Math.abs(m.ecart) < 1), mes.map(m => m.ecart).join(', '));
    await reveler(); await p.waitForTimeout(500); let i0 = await p.evaluate(() => state.currentIndex); const deux = await toucher('.btn-next', 30, 2);
    dit('3. deux touchers coup sur coup : une seule question d\'avance', await p.evaluate(i => state.currentIndex - i, i0) === 1, deux.map(x => x[0]).join(' '));
    await reveler(); await p.waitForTimeout(500); i0 = await p.evaluate(() => state.currentIndex);
    await p.evaluate(() => addEventListener('pointerup', () => setTimeout(render, 60), { once: true, capture: true })); await toucher('.btn-next', 40);
    dit('4. l\'écran redessiné entre-temps : le toucher n\'est pas perdu', await p.evaluate(i => state.currentIndex - i, i0) === 1);
    await p.evaluate(() => { state.currentIndex = state.questions.length - 1; }); await reveler(); await p.waitForTimeout(500);
    await p.evaluate(() => { flammeAFeter = 0; window.feterLaFlamme && 0; }); const res = lire(await toucher('.btn-next', 60)); await p.waitForTimeout(1200);
    await p.evaluate(() => { document.querySelectorAll('.sheet-veil, .modal-veil').forEach(v => v.remove()); flammeDabord = false; state.screen = 'end'; render(); }); await p.waitForTimeout(900);
    const rej = lire(await toucher('.btn-replay', 60));
    const jx = await p.evaluate(() => { stopQTimer(); lancerJeu('livres'); return jeu && jeu.id; }); await p.waitForTimeout(1300);
    const val = await toucher('#jxValider', 60), ve = lire(val); const rev = await p.evaluate(() => jeu.revele);
    await p.waitForTimeout(400); const k0 = await p.evaluate(() => jeu.i), sui = lire(await toucher('.btn-next:not(.jx-valider)', 60)), k1 = await p.evaluate(() => jeu.i);
    dit('5. « Voir les résultats », « Rejouer », « Valider », « Suivant » : même règle', bon(res) && bon(rej) && jx === 'livres' && rev && /remonte/.test(ve.suite) && bon(sui) && k1 === k0 + 1, JSON.stringify({ res, rej, ve, sui }));
    await p.evaluate(() => { state.mode = 'solo'; startGame(); }); await p.waitForTimeout(900); await reveler(); await p.waitForTimeout(500);
    const clav = await p.evaluate(() => { const i = state.currentIndex; document.querySelector('.btn-next').click(); return state.currentIndex - i; });
    await p.evaluate(() => { settings.sfx = false; }); await p.waitForTimeout(500); await reveler(); await p.waitForTimeout(500); i0 = await p.evaluate(() => state.currentIndex);
    const muet = await toucher('.btn-next', 40), pm = muet.find(x => x[0] === 'PAGE'), lm = muet.find(x => x[0] === 'leve'); await p.evaluate(() => { settings.sfx = true; });
    dit('6. au clavier, tout de suite ; effets coupés, la même attente en silence', clav === 1 && muet.every(x => /PAGE|leve/.test(x[0])) && pm && pm[1] - lm[1] > 80 && await p.evaluate(i => state.currentIndex - i, i0) === 1, JSON.stringify([clav, pm && Math.round(pm[1] - lm[1])]));
    await p.evaluate(() => { stopQTimer(); const b = document.createElement('button'); b.id = 'fugace'; b.className = 'share-btn'; b.style.cssText = 'position:fixed;left:40px;top:300px;width:200px;height:52px;z-index:99999;box-shadow:inset 0 -4px 0 rgba(0,0,0,.1);background:#fff'; b.onclick = () => b.remove(); document.body.appendChild(b); });
    const fug = await toucher('#fugace', 30);
    dit('7. un bouton qui disparaît joue quand même son relâchement', /enfonce/.test(fug.map(x => x[0]).join()) && /remonte/.test(fug.map(x => x[0]).join()), fug.map(x => x[0]).join(' '));
    dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { dit('le banc va au bout', false, e.message); }
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  tout est bon'); process.exit(ko ? 1 : 0);
})();
