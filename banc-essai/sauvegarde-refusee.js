/* ====== BANC « UNE SAUVEGARDE REFUSÉE N'EMPORTE PLUS LA FLAMME » (v435) ======
   « Rajoute-moi mes flammes, je les ai perdues juste en me connectant
     ailleurs, et fais en sorte que cela ne se produise plus. » (Taylor)
   Le serveur refusait les grosses sauvegardes depuis vingt jours ; le jeu
   disait « Pas de réseau », et un autre appareil retrouvait une vieille
   flamme. Sur le Supabase de poche, avec un serveur qui refuse au-delà d'une
   taille (faux-supabase.js, refuseAuDela) :
     1. le téléphone A, 50 jours d'affilée, sa sauvegarde passe ;
     2. son carnet et ses questions vues grossissent, la série monte à 57 :
        le tout est refusé, l'ESSENTIEL passe quand même — la série, ses
        jours, les livres —, et le carnet du serveur n'est pas effacé ;
     3. le refus est noté dans les rapports de bug, et le jeu ne parle pas
        de réseau ;
     4. un autre appareil se connecte : la flamme y est, 57 jours ;
     5. si même l'essentiel est refusé, le jeu le DIT, une seule fois, et
        rien ne bouge sur le téléphone ;
     6. sans réseau, il dit « Pas de réseau », sans rien noter ; au bout de
        deux jours sans sauvegarde, il prévient ;
     7. la limite levée, tout remonte : le carnet entier, les questions vues ;
     8. aucune erreur.
   Avant : 2 à 5 rouges — la série du serveur restait à 50.
   Usage : node banc-essai/sauvegarde-refusee.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const FAUX = require('./faux-supabase.js');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 360) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  const telephone = async () => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, userAgent: IOS, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => erreurs.push(e.message));
    await p.route('**/supabase-js@2**', r => r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: FAUX }));
    await p.route('**/auth/v1/settings', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ external: { email: true, google: false } }) }));
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Lina', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && typeof compteDemarrer === 'function'; } catch (e) { return false; } }, null, { timeout: 30000 });
    return p;
  };
  const connecter = async (p) => {
    await p.evaluate(() => { state.screen = 'profile'; render(); }); await p.waitForTimeout(600);
    await p.evaluate(() => compteOuvrir()); await p.waitForTimeout(150);
    await p.evaluate(() => { document.getElementById('compteMail').value = 'lina@essai.test'; envoyerCode(); }); await p.waitForTimeout(350);
    await p.evaluate(() => { document.getElementById('compteCode').value = '123456'; verifierCode(); });
    await p.waitForFunction(() => compteConnecte() && !compte.occupe && !!window.__faux.ligne, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(300);
  };
  const serie = (n) => { const jours = []; for (let i = n - 1; i >= 0; i--) jours.push(dayKey(-i)); saveDaily({ last: dayKey(0), streak: n, jours, geles: [], gels: 1, palier: Math.floor(n / 10) * 10 }); };
  const gros = (n) => {
    saveErrbook(Array.from({ length: n }, (_, i) => ({ k: 'e' + i, q: 'Question numéro ' + i + ' ' + 'x'.repeat(60), c: 'Oui', o: ['Oui', 'Non', 'Peut-être', 'Jamais'], p: 0, n: 1, maj: 1000 + i })));
    saveSeen(new Set(Array.from({ length: n }, (_, i) => 'vue-' + i + '-' + 'y'.repeat(20))));
  };
  try {
    const A = await telephone();
    await A.evaluate(`(${serie})(50); (${gros})(40); saveProgress({ books:{ 'Genèse':12 }, totalCorrect:140, bestStreak:9, flawless:1, ach:{} });`);
    await connecter(A);
    const e1 = await A.evaluate(() => ({ rev: window.__faux.ligne.revision, serie: window.__faux.ligne.donnees.flamme.streak, carnet: window.__faux.ligne.donnees.carnet.length }));
    dit('1. cinquante jours : la sauvegarde passe', e1.serie === 50 && e1.carnet === 40, JSON.stringify(e1));
    /* 2 */
    await A.evaluate(`(${serie})(57); (${gros})(400); saveProgress({ books:{ 'Genèse':12, 'Exode':9 }, totalCorrect:190, bestStreak:9, flawless:1, ach:{} });`);
    const e2 = await A.evaluate(async () => { window.__faux.refuseAuDela = 40000; localStorage.removeItem('bt_erreurs'); await synchroniser(); const l = window.__faux.ligne, d = l.donnees;
      return { refus: window.__faux.refus, serie: d.flamme.streak, jours: d.flamme.jours.length, exode: (d.progres.books || {})['Exode'] | 0, carnetServeur: d.carnet.length, ici: loadErrbook().length, mot: compte.message, toast: [...document.querySelectorAll('[class*=toast]')].some(x => /Pas de réseau/.test(x.textContent)) }; });
    dit('2. le tout est refusé, l\'essentiel passe : la série, ses jours, les livres ; le carnet du serveur reste', e2.refus === 1 && e2.serie === 57 && e2.jours === 57 && e2.exode === 9 && e2.carnetServeur === 40 && e2.ici === 400, JSON.stringify(e2));
    /* 3 */
    const e3 = await A.evaluate(() => ({ noté: localStorage.getItem('bt_erreurs') || '' }));
    dit('3. le refus est noté, et le jeu ne parle pas de réseau', /save refused/.test(e3.noté) && /P0001/.test(e3.noté) && !e2.toast && !/réseau/.test(e2.mot), e3.noté.slice(0, 200) + ' | ' + e2.mot);
    /* 4 */
    const ligne = await A.evaluate(() => JSON.stringify(window.__faux.ligne));
    const B = await telephone();
    await B.evaluate((l) => { window.__faux.ligne = JSON.parse(l); }, ligne);
    await connecter(B);
    const e4 = await B.evaluate(() => ({ serie: loadDaily().streak, vivante: flammeVivante(), exode: (loadProgress().books || {})['Exode'] | 0 }));
    dit('4. un autre appareil se connecte : la flamme y est, 57 jours', e4.serie === 57 && e4.vivante && e4.exode === 9, JSON.stringify(e4));
    /* 5 */
    const e5 = await A.evaluate(async () => { const dits = []; const vrai = showMiniToast; showMiniToast = (t) => { dits.push(t); }; localStorage.removeItem('bt_sauve_dit');
      const s = loadStats(); s.games = (s.games | 0) + 1; saveStats(s); const avant = JSON.stringify(sauvegardeIci().flamme);
      window.__faux.refuseAuDela = 10; await synchroniser(); const mot = compte.message; await synchroniser(); showMiniToast = vrai;
      return { dits, mot, pareil: avant === JSON.stringify(sauvegardeIci().flamme) }; });
    dit('5. l\'essentiel refusé aussi : il le dit, une fois, et rien ne bouge ici', e5.dits.length === 1 && /serveur refuse/.test(e5.dits[0]) && /serveur refuse/.test(e5.mot) && e5.pareil, JSON.stringify(e5));
    /* 6 */
    const e6 = await A.evaluate(async () => { const dits = []; const vrai = showMiniToast; showMiniToast = (t) => { dits.push(t); }; localStorage.removeItem('bt_erreurs'); localStorage.removeItem('bt_sauve_dit');
      window.__faux.refuseAuDela = 0; window.__faux.coupe = true; localStorage.setItem('bt_sauve_ok', String(Date.now() - 3600000)); await synchroniser(); const mot = compte.message, d1 = dits.slice();
      localStorage.setItem('bt_sauve_ok', String(Date.now() - 3 * 86400000)); await synchroniser(); await synchroniser(); showMiniToast = vrai;
      return { mot, d1, dits, note: localStorage.getItem('bt_erreurs') || '' }; });
    dit('6. sans réseau : « Pas de réseau », rien de noté ; deux jours sans sauvegarde : il prévient, une fois', /^Pas de réseau/.test(e6.mot) && !e6.d1.length && e6.dits.length === 1 && /plusieurs jours/.test(e6.dits[0]) && !/save refused/.test(e6.note), JSON.stringify(e6));
    /* 7 */
    const e7 = await A.evaluate(async () => { window.__faux.coupe = false; await synchroniser(); const d = window.__faux.ligne.donnees; return { carnet: d.carnet.length, vues: d.vues.length, ici: loadSeen().size, serie: d.flamme.streak, mot: compte.message, ok: Date.now() - +localStorage.getItem('bt_sauve_ok') < 5000 }; });
    dit('7. la limite levée : tout remonte, le carnet et les questions vues aussi', e7.carnet === 400 && e7.vues === e7.ici && e7.serie === 57 && e7.mot === '' && e7.ok, JSON.stringify(e7));
    dit('8. aucune erreur', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la flamme ne dépend plus du poids du reste, et le jeu dit la vérité quand il ne sauvegarde plus');
  process.exit(ko ? 1 : 0);
})();
