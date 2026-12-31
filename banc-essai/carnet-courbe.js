/* ====== BANC « LE CARNET NE DÉBORDE PAS, SUR LA DURÉE » ======
   « Oui d'accord, mais il ne faut pas accumuler les questions à l'infini
     comme ça. » (Taylor, carnet de 391 entrées dont 296 sur la première
     marche.)

   MA PREMIÈRE SIMULATION ÉTAIT FAUSSE, ET JE LE LUI AI DIT. Elle enchaînait
   trois cents parties SANS FAIRE AVANCER LE TEMPS : une question bien
   répondue est replanifiée à trois, sept ou seize jours — dans une journée
   unique elle n'était donc plus JAMAIS due, la sortie du carnet était bouchée
   par construction, et le plafond de six cents tombait quelle que soit la
   part réservée à la révision. Une simulation qui ne peut pas montrer l'effet
   qu'on cherche ne mesure rien.

   LE TEMPS AVANCE ICI. Entre deux journées, chaque échéance du carnet recule
   d'un jour : pour le jeu, c'est exactement demain. Tout le reste est le VRAI
   code — buildQuestions pour le tirage, errbookAdd/errbookRemove pour
   l'échelle, seanceDuJour pour la séance (v429). On ne réimplémente rien, sinon on
   mesurerait sa propre copie.

   LE JOUEUR EST MODÉLISÉ, ET C'EST ASSUMÉ. Il répond juste avec une
   probabilité qui part de « base » et monte de dix points à chaque bonne
   réponse donnée À CETTE QUESTION-LÀ (plafond 95 %), et redescend d'un cran
   quand il se trompe. C'est grossier, mais ça a la seule propriété qui
   compte : une question qu'on retravaille finit par être sue, et une question
   jamais revue ne l'est jamais.

   CE QUE CE BANC EXIGE, au réglage livré (PART_REVOIR) et sur quatre mois :
     1. (v431) le carnet de TRAVAIL ne dépasse jamais trente questions, et le
        plafond de six cents ne jette jamais l'une d'elles (il ne rogne que la
        réserve) ;
     2. sa croissance RALENTIT : le 4e mois ajoute moins que le 2e — c'est
        la moitié montante d'une courbe qui, sur un an, culmine vers six mois
        puis redescend (voir plus bas, au verdict) ;
     3. des questions sont ACQUISES — l'échelle va jusqu'au bout ;
     4. tout ne s'entasse pas sur la première marche.
   Et il l'exige DU JOUEUR QUI NE RÉVISE JAMAIS, celui qui ne touche pas à
   « À revoir » : c'est le cas de Taylor sur sa capture, et le pire des cas.

   Usage : node banc-essai/carnet-courbe.js [url] [jours] [parties/jour]
*/
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const JOURS = +(process.argv[3] || 120);
const PARTIES = +(process.argv[4] || 2);
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';

/* Les parts mises en regard. 0 est le TÉMOIN : c'est le jeu d'avant, celui qui
   n'injectait rien dans les parties ordinaires. Sans lui, on ne saurait pas si
   la part y est pour quelque chose. */
const PARTS = [0, 0.2, 0.25, 0.35];   // (v429) 0,25 : le réglage livré depuis que la mémoire se prouve sur plusieurs jours
const PROFILS = [
  { nom: 'ne révise jamais', revision: 0 },
  { nom: 'révise 1 jour sur 2', revision: 2 },
];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2,
    userAgent: IOS, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    localStorage.setItem('bt_fs_hint', '1');
  });
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });

  const simule = (o) => p.evaluate(async (o) => {
    /* Un hasard REPRODUCTIBLE : deux réglages comparés doivent l'être sur la
       même suite de tirages, sinon on compare deux chances. */
    let g = o.graine >>> 0;
    const alea = () => { g = (g + 0x6D2B79F5) >>> 0; let t = g;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    localStorage.setItem('bt_errbook', '[]');
    localStorage.setItem('bt_acquises', '{}');
    localStorage.setItem('bt_seen', '[]');
    localStorage.setItem('bt_lastmiss', '[]');
    PART_REVOIR = o.part;

    const force = {};                       // clé -> bonnes réponses d'affilée
    const repond = (q) => {
      const k = qKey(q);
      const m = force[k] || 0;
      const chance = Math.min(0.95, o.base + 0.10 * m);
      if (alea() < chance) { force[k] = m + 1; errbookRemove(q); return true; }
      force[k] = Math.max(0, m - 1); errbookAdd(q); return false;
    };
    /* LE JOUR D'APRÈS. Reculer toutes les échéances d'un jour, c'est
       exactement avancer l'horloge d'un jour pour le carnet — et le carnet est
       la seule chose que ce banc mesure. */
    const demain = () => {
      const a = loadErrbook();
      for (const e of a) {
        /* (v429) Le carnet date aussi ses faits en temps réel : la dernière
           erreur (rate), la dernière bonne réponse (ok), la dernière écriture
           (maj) et le jour de la dernière montée (jp). Les vieillir d'un jour
           avec les échéances, sinon tout resterait « d'aujourd'hui » et
           aucune question ne monterait jamais (une marche par jour, et pas le
           jour d'une faute). */
        for (const c of ['rate', 'ok', 'maj']) if (+e[c] > 0) e[c] = +e[c] - 86400000;
        if (e.jp) { const tj = dateDeCle(e.jp); if (tj) { tj.setDate(tj.getDate() - 1); e.jp = cleDeDate(tj); } }
        if (!e.du) continue;
        const t = dateDeCle(e.du); if (!t) continue;
        t.setDate(t.getDate() - 1); e.du = cleDeDate(t);
      }
      saveErrbook(a);
    };

    const courbe = [];
    let plafondTouche = 0, travailPerdu = 0, travailMax = 0;
    for (let j = 1; j <= o.jours; j++) {
      /* (v431) Le carnet de travail du matin : à la fin de la journée, chaque
         question doit être encore là, ou acquise. Le plafond ne jette que la
         réserve. */
      const matin = carnetActif().map(x => x.k);
      travailMax = Math.max(travailMax, matin.length);
      for (let g2 = 0; g2 < o.parties; g2++) {
        state.mode = 'solo'; state.revision = false;
        state.lengthKey = 'normale'; state.themeKey = 'tout';
        buildQuestions();
        const rates = [];
        for (const q of state.questions) { if (!repond(q)) rates.push(qKey(q)); }
        localStorage.setItem('bt_lastmiss', JSON.stringify(rates));
      }
      if (o.revision && j % o.revision === 0) {
        /* (v429) La révision du jour : ce qui revient, puis les points faibles. */
        const sj = seanceDuJour();
        for (const x of sj.dus) repond(questionDuCarnet(x));
        for (const q of sj.faibles) repond(q);
      }
      if (loadErrbook().length >= CARNET_MAX) plafondTouche++;
      { const ici = new Set(loadErrbook().map(x => x.k)), acq = loadAcquises();
        travailPerdu += matin.filter(k => !ici.has(k) && !acq[k]).length; }
      if (j % 10 === 0 || j === o.jours) courbe.push([j, loadErrbook().length]);
      demain();
    }
    const a = loadErrbook();
    const marches = [0, 0, 0, 0];
    for (const e of a) marches[Math.max(0, Math.min(3, e.p | 0))]++;
    return { courbe, taille: a.length, plafondTouche, travailPerdu, travailMax,
             acquises: Object.keys(loadAcquises()).length, marches,
             sur1re: a.length ? Math.round(marches[0] / a.length * 100) : 0 };
  }, o);

  /* La valeur LIVRÉE, lue avant que la première simulation ne la remplace :
     c'est elle que la preuve doit porter, pas celle de la dernière boucle. */
  const livree = await p.evaluate(() => PART_REVOIR);

  let ko = 0;
  const v = (nom, bon, det) => { if (!bon) ko++; console.log('  ' + (bon ? 'OK ' : 'KO ') + nom.padEnd(54) + (det || '')); };
  const resultats = {};

  for (const prof of PROFILS) {
    console.log('\n  Joueur qui ' + prof.nom + ' — ' + PARTIES + ' partie(s) de 15 questions par jour, '
      + JOURS + ' jours, réussite de départ 70 %');
    console.log('    part   ' + [10, 30, 60, 90, 120].filter(j => j <= JOURS).map(j => ('j' + j).padStart(6)).join('')
      + '   acquises   1re marche   plafond');
    for (const part of PARTS) {
      const r = await simule({ part, jours: JOURS, parties: PARTIES, base: 0.70,
        revision: prof.revision, graine: 20260929 });
      resultats[prof.nom + '|' + part] = r;
      const pts = {}; r.courbe.forEach(([j, n]) => { pts[j] = n; });
      console.log('    ' + String(Math.round(part * 100) + '%').padStart(4)
        + '   ' + [10, 30, 60, 90, 120].filter(j => j <= JOURS).map(j => String(pts[j] === undefined ? '' : pts[j]).padStart(6)).join('')
        + '   ' + String(r.acquises).padStart(8)
        + '   ' + String(r.sur1re + ' %').padStart(10)
        + '   ' + String(r.plafondTouche ? r.plafondTouche + ' jours' : 'jamais').padStart(7));
    }
  }

  /* LA PREUVE PORTE SUR LE RÉGLAGE LIVRÉ, ET SUR LE PIRE DES CAS. */
  console.log('\n  Réglage livré : ' + Math.round(livree * 100) + ' %');
  const dur = resultats['ne révise jamais|' + livree];
  if (!dur) { console.log('  (le réglage livré n\'est pas dans les parts mesurées : ' + PARTS.join(', ') + ')'); ko++; }
  else {
    const pts = {}; dur.courbe.forEach(([j, n]) => { pts[j] = n; });
    /* (v431) « Pas une liste qui ne fait que croître : cibler ce qui a le plus
       besoin d'être revu. » À revoir ne fait travailler que trente questions à
       la fois (CARNET_ACTIF) ; le reste attend en réserve, et c'est la réserve,
       jamais le carnet de travail, que le plafond peut rogner. On exige donc :
       le carnet de travail ne dépasse jamais trente, et pas une seule de ses
       questions n'est jetée par le plafond. Les jours au plafond restent
       affichés, pour mémoire. */
    v('le carnet de travail ne dépasse jamais 30 questions', dur.travailMax <= 30, 'au plus ' + dur.travailMax);
    v('le plafond ne jette jamais une question en travail', dur.travailPerdu === 0,
      (dur.travailPerdu ? dur.travailPerdu + ' perdue(s)' : 'aucune') + ' ; plafond : ' + (dur.plafondTouche ? dur.plafondTouche + ' jours' : 'jamais') + ', max ' + Math.max(...dur.courbe.map(c => c[1])));
    /* ===== CE QU'ON PEUT EXIGER À CENT VINGT JOURS, ET PAS PLUS =====
       Ma première version exigeait que le carnet ne grossisse plus entre le
       60e et le 120e jour. Elle était fausse, et la simulation sur UN AN l'a
       montré (2 parties par jour, 70 % de réussite, joueur qui ne révise
       jamais) :
           part 20 %   j60 369   j120 501   j180 535 (sommet)   j240 479
                       j300 396  j365 275   plafond : jamais
       Le carnet monte pendant six mois, puis se vide TOUT SEUL : la banque est
       finie, le joueur a tout vu au bout de deux mois, les erreurs nouvelles
       se tarissent et l'échelle continue de faire sortir. À cent vingt jours,
       on ne voit que la moitié montante.
       Ce qui est vrai À CET HORIZON, et qui annonce le sommet, c'est que la
       croissance RALENTIT : le dernier mois ajoute moins que le deuxième. La
       simulation d'un an reste dans l'historique (elle prend trop longtemps
       pour la batterie). */
    if (JOURS >= 120) v('  et sa croissance ralentit (4e mois < 2e mois)', (pts[120] - pts[90]) < (pts[60] - pts[30]),
      '2e mois +' + (pts[60] - pts[30]) + ', 4e mois +' + (pts[120] - pts[90]));
    v('  des questions sont acquises', dur.acquises > 0, dur.acquises + ' acquise(s)');
    v('  tout ne s\'entasse pas sur la première marche', dur.sur1re < 80,
      dur.sur1re + ' % sur la 1re marche, marches ' + dur.marches.join('/'));
  }

  if (errs.length) { ko++; console.log('  erreurs JS : ' + [...new Set(errs)].slice(0, 3).join(' | ')); }
  await nav.close();
  console.log(ko === 0
    ? '\n  OK — le seau fuit plus vite qu\'il ne se remplit, même sans jamais réviser'
    : '\n  ' + ko + ' défaut(s)');
  process.exit(ko === 0 ? 0 : 1);
})();
