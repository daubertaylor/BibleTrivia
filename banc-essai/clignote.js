/* ============ BANC « LE LOGO NE CLIGNOTE PAS » ============
   « Vérifie aussi l'icône et sa manière de clignoter. » La lueur qui répondait
   au doigt (v219) battait à huit hertz pendant une rafale de taps ; elle avait
   été apaisée. (v436) Sur le fond uni, le caméléon est posé seul : plus de
   lueur, plus d'aura qui tourne, plus d'ombre qui respire. Il ne reste qu'un
   ressort sous le doigt, et des yeux vivants. Le banc vérifie :
     1. aucune lueur derrière lui, ni au repos ni sous le doigt ;
     2. pendant une rafale de cinq taps, il reste plein : aucune image où il
        pâlit ou disparaît, jusqu'au verset ;
     3. un tap isolé : il s'enfonce, revient à sa taille, et s'y pose ;
     4. au repos, il flotte doucement (cinq secondes), et ses yeux bougent,
        rarement : pas plus d'un clignement toutes les sept secondes ; rien
        d'autre ne bouge dans le haut de l'Accueil ;
     5. à l'écran : entre deux mouvements d'yeux, l'image ne change pas d'un
        pixel ;
     6. aucune erreur.
   Usage : node banc-essai/clignote.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 380) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 20000 }); await p.waitForTimeout(600);
    const releve = (ms) => p.evaluate((ms) => new Promise(res => { const l = [], t0 = performance.now(); const tic = () => { const w = document.querySelector('.hero-icon-wrap'); if (w) { const m = new DOMMatrixReadOnly(getComputedStyle(w).transform), z = document.getElementById('heroZone'); l.push([Math.round(performance.now() - t0), +Math.hypot(m.a, m.b).toFixed(4), +(+getComputedStyle(w).opacity).toFixed(3), z && z.classList.contains('show-verse') ? 1 : 0]); } if (performance.now() - t0 < ms) requestAnimationFrame(tic); else res(l); }; requestAnimationFrame(tic); }), ms);
    const lueur = () => p.evaluate(() => ['.hero-icon-wrap', '.hero-zone', '.hero-icon'].flatMap(s => ['::before', '::after'].map(x => { const c = getComputedStyle(document.querySelector(s), x); return c.content === 'none' || c.display === 'none' ? '' : s + x; })).filter(Boolean));
    const boite = await p.locator('.hero-icon-btn').boundingBox(), cx = boite.x + boite.width / 2, cy = boite.y + boite.height / 2;
    const tap = async (ms) => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.waitForTimeout(ms); await p.mouse.up(); };
    const l0 = await lueur(); await p.mouse.move(cx, cy); await p.mouse.down(); const l1 = await lueur(); await p.mouse.up(); await p.waitForTimeout(700);
    dit('1. aucune lueur derrière lui, ni au repos ni sous le doigt', !l0.length && !l1.length, l0.concat(l1).join(' '));
    /* 3 */
    let cap = releve(1200); await tap(110); const seul = await cap, bas = Math.min(...seul.map(e => e[1])), apres = seul.filter(e => e[0] > 950).map(e => e[1]);
    dit('3. un tap isolé : il s\'enfonce, revient, et se pose', bas < 0.97 && apres.every(x => Math.abs(x - 1) < 0.002) && seul.every(e => e[2] === 1), 'au plus petit ' + bas + ', à la fin ' + apres[apres.length - 1]);
    /* 4 et 5 : au repos */
    const repos = await p.evaluate(() => { const l = []; document.getAnimations().forEach(a => { const e = a.effect, t = e && e.target; if (!t || !t.closest || !t.closest('.hero')) return; const g = e.getComputedTiming(); if (g.iterations !== Infinity) return; l.push([t.parentElement.className + ' > ' + t.tagName, Math.round(g.duration), a.animationName]); }); return l; });
    dit('4. au repos, il flotte, et ses yeux bougent rarement ; rien d\'autre', repos.length > 0 && repos.every(x => /^hero(Flotte|Float)$/.test(x[2]) ? x[1] >= 5000 : /dp-oeil/.test(x[0]) && x[1] >= 7000), JSON.stringify(repos));
    const ecart = await p.evaluate(() => document.getAnimations().filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.hero')).forEach(a => { a.pause(); a.currentTime = 0; })).then(async () => { const clip = { x: 0, y: 0, width: 393, height: 250 }, a = await p.screenshot({ clip }); await p.waitForTimeout(900); const b = await p.screenshot({ clip }); return Buffer.compare(a, b); });
    dit('5. entre deux mouvements d\'yeux, l\'image ne change pas d\'un pixel', ecart === 0); await p.evaluate(() => document.getAnimations().forEach(a => { try { if (a.playState === 'paused') a.play(); } catch (e) {} }));
    /* 2 : la rafale, en dernier (elle ouvre le verset) */
    await p.waitForTimeout(900); cap = releve(1000); for (let i = 0; i < 5; i++) { await tap(70); if (i < 4) await p.waitForTimeout(50); } const raf = await cap, v = raf.findIndex(e => e[3] === 1), avant = raf.slice(0, v >= 0 ? v : raf.length);
    dit('2. cinq taps de suite : il reste plein jusqu\'au verset', v > 0 && avant.length > 8 && avant.every(e => e[2] === 1 && e[1] > 0.8), avant.length + ' images, au plus pâle ' + Math.min(...avant.map(e => e[2])) + ', verset à ' + (v >= 0 ? raf[v][0] : '?') + ' ms');
  } catch (e) { dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false); }
  dit('6. aucune erreur', !errs.length, errs.slice(0, 2).join(' | '));
  await nav.close().catch(() => {}); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — il répond au doigt, et rien ne bat'); process.exit(ko ? 1 : 0);
})();
