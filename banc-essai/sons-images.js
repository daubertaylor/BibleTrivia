/* ====== LE SON PART AVEC L'IMAGE (v447) ======
   « Vérifie la cohérence son des animations partout. » (Taylor) Deux animations bougeaient en silence : la
   pierre suivante du Parcours qui s'ouvre, et le bandeau d'un objectif débloqué.
     1. de retour d'une leçon, d'un jeu, d'une quête : « lecon » quand la pierre se gonfle, « ouvre » quand le
        cadenas tremble, chacun une seule fois, à moins de 60 ms de son image ;
     2. une pierre sans suivante (une quête) : un seul des deux sons ;
     3. un simple retour au Parcours, ou un aller-retour entre les onglets : rien ;
     4. le bandeau d'un objectif : « objectif », une fois, quand il descend ;
     5. le son du jeu pas encore ouvert (personne n'a touché l'écran) : rien, et rien en retard au premier toucher ;
     6. les effets éteints : rien ;
     7. aucune erreur.
   Usage : node banc-essai/sons-images.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ouvrir = async (faites, sfx) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(([k, sfx]) => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx, music: false })); const f = {}; for (let i = 1; i <= k; i++) f['genese:' + i] = '2026-12-30'; localStorage.setItem('bt_parcours', JSON.stringify({ v: 1, faites: f })); }, [faites, sfx]);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 }); await p.waitForTimeout(300);
    await p.evaluate(() => { window.__s = []; window.__a = []; const v = sonGeste; window.sonGeste = function (n) { if (settings.sfx) __s.push([n, Math.round(performance.now())]); return v.apply(this, arguments); };
      document.addEventListener('animationstart', e => { if (/^ch(Finit|FinitQ|Secoue)$/.test(e.animationName)) __a.push([e.animationName, Math.round(performance.now())]); }, true); });
    return { ctx, p };
  };
  const reveiller = async (p) => { await p.touchscreen.tap(196, 200); await p.waitForFunction(() => { try { return audioUnlocked && actx && actx.state === 'running'; } catch (e) { return false; } }, null, { timeout: 8000 }); await p.evaluate(() => { document.querySelectorAll('.sheet-veil, .modal-veil').forEach(v => v.remove()); }); await p.waitForTimeout(600); };
  /* Ce que fait vraiment le jeu en revenant : la leçon notée, cheminVient posé, le chemin dessiné. */
  const revenir = (p, quoi) => p.evaluate(async (quoi) => {
    const d = (ms) => new Promise(r => setTimeout(r, ms)), pr = loadParcours(); let q = positionParcours(pr, 0);
    if (quoi === 'jeu') { let n = 0; while (!q.jeu && n++ < 8) { pr.faites[cleLecon(q.u, q.l)] = dayKey(0); q = positionParcours(pr, 0); } }
    if (quoi !== 'quete' && quoi !== 'rien') { pr.faites[q.jeu ? cleJeuDuChemin(q.u, q.g) : cleLecon(q.u, q.l)] = dayKey(0); saveParcours(pr); }
    achToastPause = true; rattraperDiamants(); achToastQueue.length = 0;   // les gemmes sont déjà comptées à la fin de la leçon : pas leur bandeau ici
    clearSavedGame(); __s.length = 0; __a.length = 0;
    cheminVient = quoi === 'rien' ? null : quoi === 'quete' ? { u: 0, q: 0 } : q.jeu ? { u: q.u, g: q.g } : { u: q.u, l: q.l };
    etapeVue = null; state.screen = 'chemin'; render(); await d(2600); return { s: __s.slice(), a: __a.slice() };
  }, quoi);
  const ecart = (r, son, anims) => { const s = r.s.filter(x => x[0] === son), a = r.a.filter(x => anims.includes(x[0])); return s.length === 1 && a.length ? Math.abs(s[0][1] - a[0][1]) : null; };
  const noms = (r) => r.s.map(x => x[0]).join(' ');
  try {
    await Promise.all([
      (async () => { const { ctx, p } = await ouvrir(1, true); await reveiller(p);
        const l = await revenir(p, 'lecon'), e1 = ecart(l, 'lecon', ['chFinit']), e2 = ecart(l, 'ouvre', ['chSecoue']);
        dit('1. de retour d\'une leçon : « lecon », puis « ouvre », chacun avec son image', noms(l) === 'lecon ouvre' && e1 !== null && e1 <= 60 && e2 !== null && e2 <= 60, JSON.stringify({ ...l, ecarts: [e1, e2] }));
        const r = await revenir(p, 'rien'); await p.evaluate(async () => { const d = (ms) => new Promise(r => setTimeout(r, ms)); state.screen = 'jeux'; render(); await d(700); state.screen = 'chemin'; render(); await d(1500); });
        const r2 = await p.evaluate(() => __s.map(x => x[0]).join(' ')); dit('3. un simple retour, un aller-retour entre les onglets : rien', !r.s.length && !r2, noms(r) + '|' + r2);
        /* 4 */
        const o = await p.evaluate(async () => { const d = (ms) => new Promise(r => setTimeout(r, ms)); __s.length = 0; const t0 = performance.now(); achToastPause = false; achToastQueue.push(ACHIEVEMENTS[0]); pumpAchToast(); await d(900); const e = document.querySelector('.ach-toast').getBoundingClientRect(); return { s: __s.map(x => [x[0], x[1] - Math.round(t0)]), haut: Math.round(e.top) }; });
        dit('4. un objectif débloqué : « objectif », une fois, quand le bandeau descend', o.s.length === 1 && o.s[0][0] === 'objectif' && o.s[0][1] < 80 && o.haut > 0, JSON.stringify(o));
        await ctx.close(); })(),
      (async () => { const { ctx, p } = await ouvrir(2, true); await reveiller(p);
        const j = await revenir(p, 'jeu'), e1 = ecart(j, 'lecon', ['chFinit']), e2 = ecart(j, 'ouvre', ['chSecoue']);
        dit('1. de retour d\'un jeu : la même chose', noms(j) === 'lecon ouvre' && e1 <= 60 && e2 <= 60 && e1 !== null && e2 !== null, JSON.stringify({ ...j, ecarts: [e1, e2] }));
        const q = await revenir(p, 'quete'), e3 = ecart(q, 'lecon', ['chFinitQ']);
        dit('2. de retour d\'une quête : « lecon » seul, rien ne s\'ouvre derrière', noms(q) === 'lecon' && e3 !== null && e3 <= 60, JSON.stringify(q));
        await ctx.close(); })(),
      (async () => { const { ctx, p } = await ouvrir(1, true);
        const l = await revenir(p, 'lecon'); await p.evaluate(() => { achToastPause = false; achToastQueue.push(ACHIEVEMENTS[0]); pumpAchToast(); }); await p.waitForTimeout(500);
        const avant = await p.evaluate(() => __s.length); await p.touchscreen.tap(196, 120); await p.waitForTimeout(900); const apres = await p.evaluate(() => __s.map(x => x[0]));
        dit('5. le son pas encore ouvert : rien, et rien en retard au premier toucher', l.a.length >= 2 && !l.s.length && avant === 0 && !apres.some(n => /lecon|ouvre|objectif/.test(n)), JSON.stringify({ images: l.a.length, avant, apres }));
        await ctx.close(); })(),
      (async () => { const { ctx, p } = await ouvrir(1, false); const l = await revenir(p, 'lecon'); await p.evaluate(() => { achToastPause = false; achToastQueue.push(ACHIEVEMENTS[0]); pumpAchToast(); }); await p.waitForTimeout(400);
        dit('6. les effets éteints : rien', await p.evaluate(() => __s.length) === 0 && !l.s.length); await ctx.close(); })()
    ]);
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le son part avec l\'image'); process.exit(ko ? 1 : 0);
})();
