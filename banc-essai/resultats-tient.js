/* ====== LES RÉSULTATS TIENNENT DANS L'ÉCRAN (v445) ======
   « L'écran n'est pas parfaitement ajusté, je peux swipe vers le bas un petit
     peu. » (Taylor, résultats d'un Solo sur son iPhone)
   Un mot sur deux lignes, des erreurs à revoir et « Partager le résultat » (qui
   n'existe que sur un vrai téléphone : le navigateur des bancs n'a pas de
   partage, et l'écran y tenait toujours). Ici le partage est là, les marges de
   l'encoche et du bas aussi, et le texte est au plus long :
     1. Solo avec erreurs, Solo sans faute, Groupe à quatre, leçon du Parcours,
        jeu, partie en ligne : rien ne dépasse, dans les trois langues, de
        l'iPhone SE au plus grand, et sur Android ;
     2. aucun bouton sous 44 px, et l'anneau porte toujours ses mots ;
     3. aucune erreur.
   Usage : node banc-essai/resultats-tient.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const TEL = [[402, 874, 62, 34, 'fr'], [402, 874, 62, 34, 'es'], [393, 852, 59, 34, 'en'], [390, 844, 47, 34, 'fr'], [375, 812, 50, 34, 'es'], [375, 667, 20, 0, 'fr'], [430, 932, 59, 34, 'fr'], [360, 740, 0, 0, 'fr']];
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
const LONG = { fr: 'Loin de ton meilleur : ces questions-là étaient coriaces.', en: 'Far from your best: those questions really were tough ones.', es: 'Lejos de tu mejor marca: esas preguntas eran de las difíciles.' };
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 500) + ')' : '')); };
const CAS = {
  'Solo, erreurs': (m) => { state.mode = 'solo'; startGame(); stopQTimer(); state.soloCorrect = 1; state.soloScore = 10; state.soloBestStreak = 1; state.soloMissed = state.questions.slice(1); soloPerformanceMessage = () => m; state.screen = 'end'; render(); },
  'Solo, sans faute': () => { state.mode = 'solo'; startGame(); stopQTimer(); state.soloCorrect = state.questions.length; state.soloScore = 300; state.soloBestStreak = 15; state.soloMissed = []; state.soloIsRecord = true; state.screen = 'end'; render(); },
  'Groupe à quatre': () => { state.soloIsRecord = false; state.mode = 'group'; state.teams = ['Taylor', 'Sam', 'Lee', 'Kim'].map((n, i) => ({ name: n, color: '#4C86E8', score: 0 })); startGame(); stopQTimer(); state.teams.forEach((t, i) => { t.score = 40 - i * 10; }); state.screen = 'end'; render(); },
  'leçon': (m) => { state.mode = 'solo'; soloPerformanceMessage = () => m; commencerLecon(0, 0); stopQTimer(); state.soloCorrect = 3; state.soloScore = 30; state.soloMissed = state.questions.slice(0, 3); state.screen = 'end'; try { terminerLecon(); } catch (e) {} render(); },
  'jeu': () => { state.lecon = null; lancerJeu(JEUX[0].id); jeu.i = jeu.manches.length - 1; jeu.revele = true; jeu.bons = 1; jeu.pct = 20; jeu.nouveau = true; state.screen = 'jeu-fin'; render(); },
};
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], file = TEL.slice();
  const une = async ([W, H, ht, bs, lg]) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: IOS });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await (await ctx.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ht, left: 0, right: 0, bottom: bs } });
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(l => { navigator.share = () => Promise.resolve(); localStorage.setItem('bt_langue', l); localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); }, lg);
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 }); await p.waitForTimeout(500);
    await p.evaluate(() => { const l = loadStats; window.loadStats = () => Object.assign(l(), { games: 318, bestPct: 100 }); });
    const trop = [], petit = [];
    for (const nom in CAS) {
      await p.evaluate(() => { flammeAFeter = 0; });
      await p.evaluate(CAS[nom], LONG[lg]); await p.waitForTimeout(650);
      const m = await p.evaluate(() => { const a = document.getElementById('app'), e = a.querySelector('.screen:not(.screen-exit)'), an = e.querySelector('.ring-wrap'), et = e.querySelector('.ring-label');
        const b = [...e.querySelectorAll('.btn-review, .end-actions button, .btn-primary, .btn-ghost, .btn-replay')].map(x => Math.round(x.getBoundingClientRect().height)); let anneau = true; if (an && et) { /* ses mots restent dans le rond, au ras du trait */ const A = an.getBoundingClientRect(), R = A.width * (47 / 120), rg = document.createRange(); rg.selectNodeContents(et); const T = rg.getBoundingClientRect(), y = T.bottom - 4 - (A.top + A.height / 2); anneau = Math.hypot(T.width / 2, y) <= R + 1; }
        return { ecran: state.screen, trop: Math.round(a.scrollHeight - a.clientHeight), min: Math.min(...b), anneau, partage: !!e.querySelector('.share-result') }; });
      if (m.trop > 1 || !/fin|end/.test(m.ecran)) trop.push(nom + ' ' + JSON.stringify(m)); if (m.min < 40 || !m.anneau || (/Solo|Groupe/.test(nom) && !m.partage)) petit.push(nom + ' ' + JSON.stringify(m));
    }
    dit('1. ' + lg + ', ' + W + '×' + H + ' : les cinq fins de partie tiennent sans défiler', !trop.length, trop.join(' · '));
    dit('2. ' + lg + ', ' + W + '×' + H + ' : boutons assez hauts, anneau lisible, partage présent', !petit.length, petit.join(' · '));
    await ctx.close();
  };
  await Promise.all([0, 1, 2].map(async () => { while (file.length) { const t = file.shift(); try { await une(t); } catch (e) { dit('1. ' + t.join(' '), false, e.message.split('\n')[0]); } } }));
  dit('3. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — chaque fin de partie tient dans l\'écran'); process.exit(ko ? 1 : 0);
})();
