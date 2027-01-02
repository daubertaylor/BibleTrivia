/* ====== « REJOUER » PART TOUT DE SUITE (v364, revu le 13/12/2026) ======
   « Le bouton Rejouer prend du temps à se lancer lorsque je clique dessus. »
   Quitter l'écran des résultats passait par une demande d'annonce à
   l'ancienne régie ; quand elle ne répondait pas, le jeu attendait une
   seconde et demie, à chaque fois. La régie a été retirée le 13/12/2026 ;
   il ne reste que le point d'accroche neutre (partieFinie / pubAvant).
   Ce banc vérifie que la sortie des résultats est immédiate :
     1. Rejouer, Quitter, Rejouer un jeu partent tout de suite
        (moins d'une demi-seconde, le temps que le bouton finisse son geste, v451), et aucune demande ne part vers un domaine
        publicitaire ;
     2. le point d'accroche est bien là, et (v424) NEUTRE : depuis la coupure
        de la publicité (v422), il n'arme plus rien à la fin d'une partie —
        aucune annonce n'attend le joueur ;
     3. aucune erreur.
   Usage : node banc-essai/rejouer-vite.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

const PREPARER = () => {
  if (!/^http/.test(location.protocol)) return;
  localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
  localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
};
const FINIR = async (p, quoi) => {
  await p.evaluate((quoi) => {
    document.querySelectorAll('#modalVeil').forEach(e => e.remove());
    if (quoi === 'solo') { state.mode = 'solo'; state.revision = false; startGame(); state.soloScore = 120; state.soloCorrect = 9; partieFinie(); state.screen = 'end'; render(); }
    else if (quoi === 'groupe') { state.revision = false; state.mode = 'group'; state.teams = [{ name: 'Taylor' }, { name: 'Benoît' }]; state.scores = [40, 30]; partieFinie(); state.screen = 'end'; render(); }
    else { jeu = null; state.screen = 'jeux'; render(); lancerJeu(quoi); jeu.pct = 80; jeu.bons = jeu.manches.length - 1; jeu.points = 50; jeu.meilleure = 3; jeu.nouveau = false; jeu.record = 60; partieFinie(); state.screen = 'jeu-fin'; render(); }
  }, quoi);
  await p.waitForFunction(() => document.querySelectorAll('#app > .screen').length === 1, null, { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('#modalVeil').forEach(e => e.remove()));
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    const pub = []; p.on('request', r => { if (/googlesyndication|doubleclick|adtrafficquality|adservice\.google|adinplay|venatus/.test(r.url())) pub.push(r.url().slice(0, 90)); });
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
    await p.addInitScript(PREPARER);
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.waitForTimeout(700);
    const accroche = await p.evaluate(() => typeof partieFinie + '/' + typeof pubAvant);
    const mesures = [];
    for (const [fin, bouton, apres] of [['solo', '.end-actions .btn-replay', 'play'], ['groupe', '.end-actions .btn-quit', 'setup'], ['combien', '.jx-rejouer', 'jeu']]) {
      await FINIR(p, fin);
      const arme = await p.evaluate(() => pubDue);
      const t = Date.now();
      await p.locator(bouton).first().tap();
      await p.waitForFunction((apres) => state.screen === apres, apres, { timeout: 4000 }).catch(() => {});
      mesures.push({ fin, ms: Date.now() - t, ecran: await p.evaluate(() => state.screen), arme });
      await p.evaluate(() => { try { jeu = null; } catch (e) {} state.screen = 'mode'; render(); });
      await p.waitForTimeout(400);
    }
    dit('1. Rejouer, Quitter, Rejouer un jeu partent tout de suite (moins de 0,5 s), sans aucune demande publicitaire',
      mesures.every(m => m.ms < 500) && mesures.map(m => m.ecran).join() === 'play,setup,jeu' && pub.length === 0,
      JSON.stringify({ mesures, pub: pub.slice(0, 2) }));
    dit('2. le point d\'accroche neutre est là, et n\'arme rien à la fin d\'une partie (publicité coupée)',
      accroche === 'function/function' && mesures.every(m => m.arme === false), JSON.stringify({ accroche, mesures }));
    await ctx.close();
  } catch (e) { errs.push('banc : ' + e.message); }
  dit('3. aucune erreur', errs.length === 0, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' KO' : '\n  OK — Rejouer part tout de suite, aucune régie ne fait attendre');
  process.exit(ko ? 1 : 0);
})();
