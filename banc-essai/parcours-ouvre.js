/* ====== ON FINIT, PUIS LA SUIVANTE S'OUVRE (v442) ======
   « Lorsque je termine un niveau, les petites bulles de niveau, on dirait
     qu'elles fonctionnent dans le sens inverse : lorsque le prochain niveau est
     censé apparaître, c'est le sens inverse qui se passe. » (Taylor)
   De retour au Parcours, image par image, d'une leçon à l'autre, d'une leçon à
   un jeu, d'un jeu à une leçon :
     1. à l'arrivée, le chemin est tel qu'on l'a quitté : la pierre finie encore
        une étoile, la suivante encore sous son cadenas, sans son bouton ;
     2. la pierre finie change d'abord, et ne redevient jamais petite ;
     3. la suivante ne s'ouvre qu'ensuite, grandit, puis son bouton se pose ;
     4. à la fin, rien ne reste des voiles, et un simple retour au Parcours ne
        rejoue rien ;
     5. aucune erreur.
   Usage : node banc-essai/parcours-ouvre.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const cas = async ([nom, faites]) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript((k) => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); const f = {}; for (let i = 1; i <= k; i++) f['genese:' + i] = '2026-12-30'; localStorage.setItem('bt_parcours', JSON.stringify({ v: 1, faites: f })); }, faites);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(nom + ' ' + e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 }); await p.waitForTimeout(300);
    const r = await p.evaluate(async (jeuFini) => {
      const d = (ms) => new Promise(r => setTimeout(r, ms)), pr = loadParcours(); let q = positionParcours(pr, 0);
      if (jeuFini) { let n = 0; while (!q.jeu && n++ < 8) { pr.faites[cleLecon(q.u, q.l)] = dayKey(0); q = positionParcours(pr, 0); } }
      state.screen = 'mode'; render(); await d(600);
      pr.faites[q.jeu ? cleJeuDuChemin(q.u, q.g) : cleLecon(q.u, q.l)] = dayKey(0); saveParcours(pr);
      clearSavedGame(); cheminVient = q.jeu ? { u: q.u, g: q.g } : { u: q.u, l: q.l }; etapeVue = null; state.screen = 'chemin'; render();
      const el = () => [...document.querySelectorAll('.chemin-ecran')].pop(), t0 = performance.now(), L = [];
      const op = (e) => e ? +getComputedStyle(e).opacity : null, ech = (e) => { const m = /matrix\(([\d.-]+)/.exec(getComputedStyle(e).transform); return m ? +m[1] : 1; };
      while (performance.now() - t0 < 2300) { const E = el(), a = E.querySelector('.s-allume'), b = E.querySelector('.ch-noeud.s-ouvre, .ch-jeu.s-ouvre'); if (a && b) { const pa = a.querySelector('.ch-pierre, .ch-tuile'), pb = b.querySelector('.ch-pierre, .ch-tuile'); L.push({ t: Math.round(performance.now() - t0), avant: op(pa.querySelector('.ch-avant')), ea: ech(pa), verrou: op(pb.querySelector('.ch-verrou')), eb: ech(pb), bulle: op(b.querySelector('.ch-bulle')) }); } await new Promise(r => requestAnimationFrame(r)); }
      const vu = (() => { const E = el(), a = E.querySelector('.s-allume').getBoundingClientRect(), b = E.querySelector('.ch-noeud.s-ouvre, .ch-jeu.s-ouvre').getBoundingClientRect(); return a.top > 90 && b.bottom < innerHeight - 70; })();
      state.screen = 'jeux'; render(); await d(700); state.screen = 'chemin'; render(); await d(500); const rejoue = el().querySelectorAll('.s-allume, .s-ouvre').length;
      return { L, vu, rejoue }; }, nom.startsWith('jeu'));
    await ctx.close(); const L = r.L, tot = L[0], finiA = L.find(x => x.avant !== null ? x.avant < 0.05 : x.ea < 1.05 && x.t > 600), ouvreB = L.find(x => x.verrou < 0.95), fin = L[L.length - 1];
    dit(nom + ' : 1. à l\'arrivée, tel qu\'on l\'a quitté', tot && (tot.avant === null || tot.avant === 1) && tot.ea > 1.1 && tot.verrou === 1 && tot.eb < 0.9 && tot.bulle === 0, JSON.stringify(tot));
    dit(nom + ' : 2. la finie change d\'abord, sans jamais redevenir petite', finiA && ouvreB && finiA.t < ouvreB.t && Math.min(...L.map(x => x.ea)) > 0.94, finiA && ouvreB ? 'finie à ' + finiA.t + ' ms, la suivante s\'ouvre à ' + ouvreB.t + ' ms, échelle mini ' + Math.min(...L.map(x => x.ea)).toFixed(2) : 'pas vue');
    dit(nom + ' : 3. la suivante grandit, puis son bouton se pose, les deux à l\'écran', fin.verrou < 0.02 && Math.max(...L.map(x => x.eb)) > 1.08 && fin.eb > 0.99 && fin.bulle === 1 && r.vu, JSON.stringify(fin) + ' visibles ' + r.vu);
    dit(nom + ' : 4. un simple retour ne rejoue rien', r.rejoue === 0, r.rejoue);
  };
  try { await Promise.all([['leçon → leçon', 1], ['leçon → jeu', 2], ['jeu → leçon', 2]].map(cas)); } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — on finit, puis la suivante s\'ouvre'); process.exit(ko ? 1 : 0);
})();
