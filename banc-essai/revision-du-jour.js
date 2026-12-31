/* ====== BANC « LA RÉVISION DU JOUR » (v429) ======
   « Je veux une vraie logique pour le mode À revoir, à la façon de Duolingo :
     travailler des questions dures pour nous, de façon très ciblée. »
   Remplace les bancs de la seconde chance (seconde-chance, revoir-serie,
   revoir-fin, revoir-jauge), dont la règle — les quinze erreurs des sept
   derniers jours, une bonne réponse suffit — n'existe plus.
   Ce qu'il tient, en jouant pour de vrai sur un iPhone :
     1. les points faibles sont les livres où l'on trébuche le plus (erreurs
        rapportées aux bonnes réponses), trois au plus ;
     2. la séance du jour : sept questions dues au plus, complétées par des
        questions des points faibles jamais au carnet, dix en tout ; la
        pastille de l'accueil et le grand nombre de l'écran disent dix ;
     3. une erreur revient une fois en fin de séance, pas une troisième ;
     4. il reste des questions dues : « Continuer » (la séance suivante) et
        « Quitter » ; la séance suivante joue le reste ;
     5. plus rien de dû : « Tout est à jour », et l'entraînement sur les
        points faibles (dix questions de ces livres, aucune du carnet) ;
     6. une réponse juste mais hésitante ne monte pas ; une réponse juste
        (un autre jour) monte d'un palier ;
     7. aucune erreur.
   Usage : node banc-essai/revision-du-jour.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.env.URL_ESSAI || process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + String(detail).slice(0, 360) + ')' : '')); if (!bon) ko++; };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  const p = await ctx.newPage();
  const erreurs = [];
  p.on('pageerror', e => erreurs.push(e.message));
  await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
  try {
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && BANK.facile.length > 100; } catch (e) { return false; } }, null, { timeout: 30000 });
    /* La fête de la flamme (première partie du jour) passerait par-dessus les
       résultats : elle n'est pas ce qu'on mesure ici. */
    await p.evaluate(() => { feterFlamme = function (n, a) { if (a) a(); }; });

    /* Un carnet : 5 dues de Lévitique (ratées 3 fois), 4 de Nahum (2 fois),
       3 de Jean (1 fois, mais 60 bonnes réponses dans ce livre). */
    const pose = await p.evaluate(() => {
      const t = Date.now() - 3 * 86400000, e = [];
      const met = (livre, n, fois) => questionsDuLivre(livre).slice(0, n).forEach(q => e.push({ k: qKey(q), n: fois, p: 0, du: dayKey(0), maj: t, rate: t, q: q.q, options: q.options, correct: q.correct, fact: q.fact, tier: q.tier }));
      met('Lévitique', 5, 3); met('Nahum', 4, 2); met('Jean', 3, 1);
      localStorage.setItem('bt_errbook', JSON.stringify(e));
      localStorage.removeItem('bt_acquises');
      const pr = loadProgress(); pr.books = Object.assign({}, pr.books, { 'Jean': 60 }); saveProgress(pr);
      return e.length;
    });
    const pf = await p.evaluate(() => pointsFaibles().map(o => o.livre));
    dit('1. points faibles : les livres où l\'on trébuche le plus, trois au plus', pf.length <= 3 && pf[0] === 'Lévitique' && pf[1] === 'Nahum' && pf[pf.length - 1] === 'Jean', pf.join(', ') + ' (' + pose + ' au carnet)');

    const s = await p.evaluate(() => {
      const sj = seanceDuJour(), carnet = new Set(loadErrbook().map(x => x.k)), faibles = new Set(pointsFaibles().map(o => o.livre));
      state.screen = 'mode'; render();
      const pastille = (document.querySelector('.revoir-card .rv-n') || {}).textContent || '';
      ouvrirRevoir();
      return { dus: sj.dus.length, f: sj.faibles.length, fHorsCarnet: sj.faibles.every(q => !carnet.has(qKey(q))), fDesFaibles: sj.faibles.every(q => faibles.has(bookOf(q))),
        pastille, grand: (document.querySelector('.rv-nb') || {}).textContent || '', compo: (document.querySelector('.rv-compo') || {}).textContent || '' };
    });
    dit('2. la séance du jour : sept dues, trois des points faibles (hors carnet), dix annoncées partout', s.dus === 7 && s.f === 3 && s.fHorsCarnet && s.fDesFaibles && s.pastille === '10' && s.grand === '10' && /7/.test(s.compo) && /3/.test(s.compo), JSON.stringify(s));

    /* 3. La séance : la 1re fausse, et sa relance fausse aussi. Des douze dues,
       sept sont jouées : six sues (elles montent, dans trois jours), une ratée
       (demain). Il en reste cinq pour aujourd'hui. */
    const r = await p.evaluate(() => {
      lancerRevision();
      const premiere = qKey(state.questions[0]), titre = titreRevision();
      let passages = 0, k = 0;
      while (state.screen === 'play' && k++ < 40) {
        const q = currentQ();
        if (qKey(q) === premiere) passages++;
        const i = q.shuffledOptions.indexOf(q.correct);
        soloAnswer(qKey(q) === premiere ? (i + 1) % q.shuffledOptions.length : i);
        nextQuestion();
      }
      return { passages, n: state.questions.length, ecran: state.screen, titre,
        boutons: [...document.querySelectorAll('.end-actions button')].map(b => b.textContent.trim()), reste: dusDuJour().length };
    });
    dit('3. une erreur revient une fois en fin de séance, pas une troisième', r.passages === 2 && r.n === 11 && r.titre === 'Révision du jour', JSON.stringify(r));
    dit('4. il reste des questions dues : « Continuer » et « Quitter »', r.ecran === 'end' && r.reste === 5 && r.boutons.join('|') === 'Continuer|Quitter', JSON.stringify(r));
    const suite = await p.evaluate(() => { replayGame(); return { ecran: state.screen, deCarnet: state.questions.filter(q => q.deCarnet).length, n: state.questions.length }; });
    dit('   « Continuer » joue la suite : ce qui revient encore aujourd\'hui', suite.ecran === 'play' && suite.deCarnet === 5 && suite.n <= 10, JSON.stringify(suite));

    /* 5. Plus rien de dû. */
    const ajour = await p.evaluate(() => {
      saveErrbook(loadErrbook().map(x => Object.assign(x, { du: dayKey(2) })));
      state.screen = 'mode'; render(); ouvrirRevoir();
      const titre = (document.querySelector('.rv-titre') || {}).textContent || '', go = (document.querySelector('.rv-go') || { getAttribute: () => '' }).getAttribute('onclick') || '';
      lancerEntrainement();
      const carnet = new Set(loadErrbook().map(x => x.k)), faibles = new Set(pointsFaibles().map(o => o.livre));
      return { titre, go, ecran: state.screen, n: state.questions.length, horsCarnet: state.questions.every(q => !carnet.has(qKey(q))), desFaibles: state.questions.every(q => faibles.has(bookOf(q))), entete: titreRevision() };
    });
    dit('5. plus rien de dû : « Tout est à jour », et l\'entraînement sur les points faibles', ajour.titre === 'Tout est à jour' && /lancerEntrainement/.test(ajour.go) && ajour.ecran === 'play' && ajour.n === 10 && ajour.horsCarnet && ajour.desFaibles && ajour.entete === 'Points faibles', JSON.stringify(ajour));

    /* 6. Hésitante, puis juste un autre jour. */
    const m = await p.evaluate(() => {
      const q = BANK.moyen[3]; localStorage.setItem('bt_errbook', '[]'); errbookAdd(q);
      const vieillir = () => saveErrbook(loadErrbook().map(x => Object.assign(x, { rate: Date.now() - 3 * 86400000, jp: dayKey(-1), du: dayKey(0) })));
      vieillir();
      state.questions = [Object.assign({}, q, { tier: 'moyen', shuffledOptions: q.options.slice() })]; state.currentIndex = 0; state.revealed = false; state.mode = 'solo';
      vueQuestion = { i: 0, t: performance.now() - 20000 };
      soloAnswer(state.questions[0].shuffledOptions.indexOf(q.correct));
      const lent = loadErrbook()[0].p;
      vieillir(); state.revealed = false; marquerVue();
      soloAnswer(state.questions[0].shuffledOptions.indexOf(q.correct));
      return { lent, vif: loadErrbook()[0].p, du: loadErrbook()[0].du === dayKey(3) };
    });
    dit('6. juste mais hésitante : elle ne monte pas ; juste (un autre jour) : un palier', m.lent === 0 && m.vif === 1 && m.du, JSON.stringify(m));
  } catch (e) {
    dit('le banc a planté', false, e.stack || e.message);
  }
  dit('7. aucune erreur', erreurs.length === 0, erreurs.join(' | '));
  await nav.close();
  console.log(ko ? '\n' + ko + ' échec(s)' : '\n  OK — la révision du jour : ce qui revient, les points faibles, dix au plus, une mémoire qui se prouve sur plusieurs jours');
  process.exit(ko ? 1 : 0);
})();
