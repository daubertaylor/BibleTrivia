/* ====== UNE LEÇON FINIE PORTE LA COULEUR DE SON UNITÉ (v446) ======
   « Ajouter d'autres couleurs aux différentes cases au lieu du jaune
     partout ? » — « Oui, la couleur du Parcours. » (Taylor)
     1. dans chaque unité commencée, les leçons faites ont le fond de son
        bandeau ; aucune n'est dorée, aucune n'est grise ;
     2. (v449) la leçon à faire a aussi la couleur de son unité, dans son halo blanc ; les verrouillées sont
        blanches, les quêtes ouvertes dorées ;
     3. deux unités voisines n'ont jamais la même teinte, ni deux trop proches ;
     4. changer de couleur n'a rien changé à ce qui est fait ;
     5. aucune erreur.
   Usage : node banc-essai/parcours-couleurs.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await p.route(/supabase\.co|googlesyndication/, r => r.abort());
  await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
  await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 }); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const pr = loadParcours(), N = PARCOURS.filter(u => !u.e).length; for (let u = 0; u < N; u++) for (let l = 0; l < 5; l++) if (u < N - 1 || l < 2) { pr.faites[cleLecon(u, l)] = dayKey(0); if (l === 2) pr.faites[cleJeuDuChemin(u, 0)] = dayKey(0); } saveParcours(pr);
    const avant = JSON.stringify(Object.keys(loadParcours().faites).sort()); allerOnglet('parcours'); await new Promise(f => setTimeout(f, 1500));
    const fond = (e) => getComputedStyle(e).backgroundImage, l = [];
    document.querySelectorAll('.ch-unite').forEach(u => { const b = u.querySelector('.ch-bandeau'), f = [...u.querySelectorAll('.ch-noeud.faite .ch-pierre')]; l.push({ n: f.length, meme: f.every(x => fond(x) === fond(b)), or: f.some(x => /255, 201, 79|242, 161, 20/.test(fond(x))), gris: f.some(x => /142, 142, 147/.test(fond(x))) }); });
    const c = document.querySelector('.ch-noeud.courante .ch-pierre'), v = document.querySelector('.ch-noeud.fermee .ch-pierre');
    const halo = c && getComputedStyle(c.closest('.ch-noeud'), '::before').backgroundColor; return { l, halo, courante: c && fond(c), unite: c && fond(c.closest('.ch-unite').querySelector('.ch-bandeau')), fermee: v && getComputedStyle(v).backgroundColor, teintes: PARCOURS.map(u => u.teinte), reste: avant === JSON.stringify(Object.keys(loadParcours().faites).sort()) }; });
  const faites = r.l.filter(x => x.n); dit('1. les leçons faites ont la couleur du bandeau de leur unité, ni dorées ni grises', faites.length >= 10 && faites.every(x => x.meme && !x.or && !x.gris), faites.length + ' unités · ' + JSON.stringify(faites.find(x => !x.meme || x.or || x.gris) || faites[0]));
  dit('2. la leçon à faire a la couleur de son unité, dans son halo blanc ; la verrouillée est blanche', !!r.courante && r.courante === r.unite && /255, 255, 255/.test(r.halo || '') && r.fermee === 'rgb(255, 255, 255)', r.courante + ' · ' + r.halo + ' · ' + r.fermee);
  const P = ['pourpre indigo', 'indigo pourpre', 'vert jade', 'jade vert', 'ciel indigo', 'indigo ciel'], mal = r.teintes.map((t, i) => [t, r.teintes[i + 1], i]).filter(([a, b]) => b && (a === b || P.includes(a + ' ' + b)));
  dit('3. deux unités voisines se distinguent toujours, aucune grise', !mal.length && !r.teintes.includes('ardoise'), mal.length ? JSON.stringify(mal) : r.teintes.length + ' unités');
  dit('4. ce qui est fait le reste', r.reste); dit('5. aucune erreur', !errs.length, errs.slice(0, 2).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le chemin parcouru a les couleurs de ses unités'); process.exit(ko ? 1 : 0);
})();
