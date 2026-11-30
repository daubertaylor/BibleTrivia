/* ====== LES QUIZ BIBLIQUES PAR THÈME (v389) ======
   « Quiz biblique sur Moïse », « quiz biblique de Noël », « quiz biblique pour
   enfants », « quiz biblique facile » : ce qu'on tape pour trouver un quiz sur
   un sujet. Ce banc lit les pages comme un moteur de recherche, puis les joue :
     1. le sommaire (quiz/) : tous les quiz du plan du site, en cinq groupes,
        chacun vers sa page ; titré, décrit, à son adresse ;
     2. chaque page : son titre (h1, onglet de 60 signes au plus, description de
        155 au plus), indexable, son fil d'Ariane et son Quiz (schema.org)
        lisibles — autant de questions dans les données que dans la page ;
     3. ses questions sont des questions DU JEU, entières : la bonne réponse et
        l'explication que le jeu leur donne (lues dans le jeu lui-même), jamais
        deux fois la même ; douze au moins ; une page par niveau en a le nombre
        annoncé, toutes de ce niveau ;
     4. on y joue : la bonne s'allume, une mauvaise aussi, l'explication
        s'ouvre, le score se tient ;
     5. les liens, tous vivants : les versets du même sujet, d'autres quiz, le
        sommaire, le quiz par livre ; le sommaire du quiz par livre, les livres
        et les versets par thème mènent aux quiz ; la page du jeu aussi ;
     6. les sept énoncés corrigés (« Quel roi » pour Aaron…) sont dans le jeu,
        les anciens nulle part, ni dans la banque ni sur le site ; mais une
        erreur notée avant la correction (le carnet garde l'ancien texte) mène
        à la question d'aujourd'hui : la table ENONCES_CORRIGES, ces sept et
        les quinze de la v370, la renvoie à sa place dans les banques
        traduites — elle s'affiche corrigée en français, et en anglais et en
        espagnol pour qui y joue ;
     7. dans le jeu, un quiz par thème ouvert allume l'onglet « Quiz par livre » ;
     8. sur un téléphone, rien ne dépasse en largeur, aucune bordure ;
     9. aucune erreur.
   Usage : node banc-essai/site-quiz.js [url du jeu] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const URL_JEU = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const BASE = new URL('./', URL_JEU).href;
const RACINE = path.resolve(__dirname, '..');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const net = (t) => String(t || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
function existe(rel) {
  rel = decodeURIComponent(rel.split('#')[0].split('?')[0]);
  if (rel === '' || rel.endsWith('/')) return fs.existsSync(path.join(RACINE, rel, 'index.html'));
  return fs.existsSync(path.join(RACINE, rel)) || fs.existsSync(path.join(RACINE, rel + '.html'));
}
const CORRIGEES = [
  ["Quel roi a été enterré à Sichem, ses os rapportés d'Égypte ?", "Les os de quel homme, rapportés d'Égypte, furent enterrés à Sichem ?"],
  ["Quel roi fit un veau d'or au désert ?", "Qui fit un veau d'or au désert ?"],
  ["Quel roi vit son armée assyrienne décimée par l'ange de l'Éternel ?", "Quel roi vit l'armée assyrienne venue contre lui décimée par l'ange de l'Éternel ?"],
  ["Quel apôtre fut lapidé, premier martyr de l'Église ?", "Quel disciple fut lapidé, premier martyr de l'Église ?"],
  ["Quel apôtre baptisa Saul de Tarse à Damas ?", "Quel disciple baptisa Saul de Tarse à Damas ?"],
  ["Quel apôtre Paul laissa-t-il malade à Milet ?", "Quel compagnon Paul laissa-t-il malade à Milet ?"],
  ["Quel apôtre était médecin et écrivit un évangile ?", "Quel compagnon de Paul était médecin et écrivit un évangile ?"],
];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const contexte = async () => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
    await ctx.addInitScript(() => {
      try { if (self !== top) return; } catch (e) { return; }
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
    });
    return ctx;
  };
  try {
    const ctx = await contexte();
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    /* La banque, lue dans le jeu lui-même. */
    await p.goto(URL_JEU);
    await p.waitForFunction(() => { try { return typeof BANK === 'object' && state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    const banque = await p.evaluate(() => { const out = []; for (const t of ['facile', 'moyen', 'difficile']) BANK[t].forEach(q => out.push({ q: q.q, c: q.correct, f: q.fact, t })); return out; });
    const parTexte = new Map(banque.map(q => [net(q.q), q]));
    const lire = (rel) => p.evaluate(async (u) => {
      const r = await fetch(u); const t = await r.text();
      const d = new DOMParser().parseFromString(t, 'text/html');
      const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return { invalide: true }; } });
      return {
        statut: r.status, titre: d.title, desc: (d.querySelector('meta[name="description"]') || {}).content || '',
        canon: (d.querySelector('link[rel="canonical"]') || {}).href || '', robots: (d.querySelector('meta[name="robots"]') || {}).content || '',
        h1: [...d.querySelectorAll('h1')].map(h => h.textContent), ld, brut: t,
        qs: [...d.querySelectorAll('.q[data-b]')].map(a => {
          const opts = [...a.querySelectorAll('.q-options li')].map(li => li.textContent.replace(/^[A-D]/, ''));
          return { q: a.querySelector('h3').textContent, bonne: opts[+a.getAttribute('data-b')], rep: (a.querySelector('.bonne span') || {}).textContent,
            f: [...a.querySelectorAll('.savais p')].pop().textContent, n: opts.length, tier: a.id.split('-')[1] };
        }),
        cartes: [...d.querySelectorAll('ul.livres a')].map(a => a.getAttribute('href')),
        groupes: [...d.querySelectorAll('main h2[id]')].map(h => h.id),
        liens: [...d.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
      };
    }, BASE + rel);

    /* ---------- 1. le sommaire ---------- */
    const plan = fs.readFileSync(path.join(RACINE, 'sitemap.xml'), 'utf8');
    const adresses = [...plan.matchAll(/<loc>https:\/\/yadaquiz\.app\/([^<]*)<\/loc>/g)].map(m => m[1]);
    const qPages = adresses.filter(a => /^quiz\/[^/]+\/$/.test(a));
    const hub = await lire('quiz/');
    const versPages = hub.cartes.map(h => path.posix.normalize(path.posix.join('quiz/', h)));
    dit('1. le sommaire : tous les quiz du plan du site, en cinq groupes, chacun vers sa page ; titré, décrit, à son adresse',
      hub.statut === 200 && adresses.includes('quiz/') && qPages.length >= 30 && hub.groupes.length === 5
      && JSON.stringify([...versPages].sort()) === JSON.stringify([...qPages].sort()) && versPages.every(a => existe(a))
      && hub.titre.length <= 60 && hub.desc.length >= 70 && hub.desc.length <= 155 && hub.canon === 'https://yadaquiz.app/quiz/' && hub.h1.length === 1,
      JSON.stringify({ pages: qPages.length, liees: versPages.length, groupes: hub.groupes, titre: hub.titre, desc: hub.desc.length }));

    /* ---------- 2, 3, 5 : chaque page ---------- */
    const mal2 = [], mal3 = [], mal5 = [];
    let total = 0;
    for (const a of qPages) {
      const g = await lire(a);
      const fil = g.ld.find(x => x['@type'] === 'BreadcrumbList'), quiz = g.ld.find(x => x['@type'] === 'Quiz');
      if (!(g.statut === 200 && g.h1.length === 1 && /^Quiz biblique /.test(net(g.h1[0])) && g.titre.length >= 15 && g.titre.length <= 60
            && g.desc.length >= 100 && g.desc.length <= 155 && g.canon === 'https://yadaquiz.app/' + a && /^index, follow/.test(g.robots)
            && !g.ld.some(x => x.invalide) && fil && fil.itemListElement.length === 3 && fil.itemListElement[2].item === g.canon
            && quiz && quiz.hasPart.length === g.qs.length))
        mal2.push(a + ' ' + JSON.stringify({ t: g.titre.length, d: g.desc.length, h1: g.h1, fil: !!fil, quiz: quiz && quiz.hasPart.length, qs: g.qs.length }));
      const vues = new Set();
      for (const q of g.qs) {
        total++;
        const b = parTexte.get(net(q.q));
        if (!b) { mal3.push(a + ' étrangère : ' + q.q); continue; }
        if (vues.has(net(q.q))) mal3.push(a + ' deux fois : ' + q.q); vues.add(net(q.q));
        if (q.n !== 4 || net(q.bonne) !== net(b.c) || net(q.rep) !== net(b.c) || net(q.f) !== net(b.f) || q.tier !== b.t) mal3.push(a + ' fausse : ' + q.q);
      }
      if (g.qs.length < 12) mal3.push(a + ' ' + g.qs.length + ' questions');
      const niveau = { 'quiz/facile/': ['facile', 60], 'quiz/difficile/': ['difficile', 60], 'quiz/enfants/': ['facile', 50] }[a];
      if (niveau && (g.qs.length !== niveau[1] || g.qs.some(q => q.tier !== niveau[0]))) mal3.push(a + ' niveau : ' + g.qs.length);
      if (/^quiz\/(ancien|nouveau)-testament\/$/.test(a) && g.qs.length !== 60) mal3.push(a + ' ' + g.qs.length);
      const internes = g.liens.filter(h => !/^(https?:|mailto:|tel:|#)/.test(h)).map(h => { const r = path.posix.normalize(path.posix.join(a, h)); return r === '.' ? '' : r; });
      const morts = internes.filter(r => !existe(r));
      if (morts.length || !internes.includes('quiz/') || !internes.includes('quiz-biblique/') || !internes.some(r => /^versets-bibliques\/[^/]+\/$/.test(r))
          || internes.filter(r => /^quiz\/[^/]+\/$/.test(r) && r !== a).length < 1)
        mal5.push(a + ' ' + JSON.stringify({ morts: morts.slice(0, 3) }));
    }
    dit('2. chaque page : son titre (h1, onglet de 60 signes au plus, description de 155 au plus), indexable, fil d\'Ariane et Quiz lisibles, autant de questions dans les données que dans la page',
      mal2.length === 0, mal2.slice(0, 3).join(' | '));
    dit('3. des questions du jeu, entières (bonne réponse, explication, niveau), jamais deux fois sur une page, douze au moins ; les pages par niveau ont leur nombre, toutes de ce niveau',
      mal3.length === 0 && total >= 1000, total + ' questions' + (mal3.length ? ' — ' + mal3.slice(0, 3).join(' | ') : ''));

    /* 4. on joue, sur le quiz de Noël */
    await p.goto(BASE + 'quiz/noel/');
    await p.waitForFunction(() => document.querySelectorAll('.q.vivant').length >= 12, null, { timeout: 8000 });
    const r4 = await p.evaluate(() => {
      const qs = [...document.querySelectorAll('.q[data-b]')];
      const b0 = +qs[0].dataset.b; qs[0].querySelectorAll('.q-options li')[b0].click();
      const b1 = +qs[1].dataset.b, faux = [0, 1, 2, 3].find(i => i !== b1); qs[1].querySelectorAll('.q-options li')[faux].click();
      return { ok0: qs[0].querySelectorAll('.q-options li')[b0].classList.contains('ok'), ouverte0: qs[0].querySelector('.q-rep').open,
        ko1: qs[1].querySelectorAll('.q-options li')[faux].classList.contains('ko'), ok1: qs[1].querySelectorAll('.q-options li')[b1].classList.contains('ok'),
        score: document.querySelector('.score b').textContent, visible: !document.querySelector('.score').hidden };
    });
    dit('4. on y joue : la bonne s\'allume, une mauvaise aussi, l\'explication s\'ouvre, le score se tient',
      r4.ok0 && r4.ouverte0 && r4.ko1 && r4.ok1 && r4.score === '1 / 2' && r4.visible, JSON.stringify(r4));

    /* 5. qui mène aux quiz */
    const sommaireLivres = await lire('quiz-biblique/');
    const versQuiz = (g, depuis) => g.liens.filter(h => !/^(https?:|#)/.test(h)).map(h => path.posix.normalize(path.posix.join(depuis, h))).filter(r => /^quiz\//.test(r));
    const genese = await lire('quiz-biblique/genese/'), noelV = await lire('versets-bibliques/noel/');
    const brut = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
    const liensJeu = (((brut.match(/<nav id="liens-site"[^>]*>([\s\S]*?)<\/nav>/) || [])[1] || '').match(/href="([^"]+)"/g) || []).map(h => h.slice(6, -1));
    const m5 = { sommaire: versQuiz(sommaireLivres, 'quiz-biblique/').length, genese: versQuiz(genese, 'quiz-biblique/genese/'), noel: versQuiz(noelV, 'versets-bibliques/noel/') };
    dit('5. les liens, tous vivants : les versets du même sujet, d\'autres quiz, le sommaire ; le quiz par livre, la Genèse, les versets de Noël et la page du jeu mènent aux quiz',
      mal5.length === 0 && m5.sommaire >= 10 && m5.genese.includes('quiz/noe/') && m5.genese.every(r => existe(r)) && m5.noel.includes('quiz/noel/') && liensJeu.includes('quiz/'),
      JSON.stringify(m5) + (mal5.length ? ' — ' + mal5.slice(0, 3).join(' | ') : ''));

    /* ---------- 6. les énoncés corrigés ---------- */
    const pagesSite = adresses.filter(a => a && a !== 'confidentialite').map(a => fs.readFileSync(path.join(RACINE, a + 'index.html'), 'utf8')).join('\n');
    const dec = (t) => t.replace(/&#x27;|&#39;/g, "'").replace(/[\u00a0\u202f]/g, ' ');
    const site = dec(pagesSite);
    const m6 = CORRIGEES.map(([avant, apres]) => ({ avant, jeu: parTexte.has(net(apres)) && !parTexte.has(net(avant)), site: site.includes(apres), ancienSite: site.includes(avant.slice(0, -2)) }));
    const pj = await ctx.newPage();
    pj.on('pageerror', e => errs.push('jeu : ' + e.message));
    await pj.goto(URL_JEU);
    await pj.waitForFunction(() => { try { return typeof BANK === 'object' && state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    const table = await pj.evaluate(async () => {
      for (const l of ['en', 'es']) if (!self['BANQUE_' + l.toUpperCase()])
        await new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'questions-' + l + '.js'; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
      const dans = (e) => ['facile', 'moyen', 'difficile'].some(t => BANK[t].some(q => q.q === e));
      const mal = [];
      for (const [avant, apres] of Object.entries(ENONCES_CORRIGES)) {
        const r = rangDeQuestion({ q: avant }), garde = LANGUE, tr = {};
        for (const l of ['en', 'es']) { LANGUE = l; tr[l] = texteQuestion({ q: avant }); }
        LANGUE = garde;
        if (dans(avant) || !dans(apres) || r < 0 || r !== rangDeQuestion({ q: apres }) || texteQuestion({ q: avant }) !== apres
            || tr.en !== self.BANQUE_EN[r][0] || tr.es !== self.BANQUE_ES[r][0] || tr.en === apres) mal.push(avant);
      }
      return { n: Object.keys(ENONCES_CORRIGES).length, mal, cles: Object.keys(ENONCES_CORRIGES) };
    });
    await pj.close();
    const sept = CORRIGEES.filter(([a]) => !table.cles.includes(a)).map(([a]) => a);
    dit('6. les sept énoncés corrigés sont dans le jeu et sur le site, les anciens nulle part ; un ancien énoncé gardé par le carnet (ces sept, les quinze de la v370) mène à la question d\'aujourd\'hui, corrigée et traduite',
      m6.every(x => x.jeu && x.site && !x.ancienSite) && table.mal.length === 0 && table.n >= 23 && sept.length === 0,
      JSON.stringify({ m6: m6.filter(x => !(x.jeu && x.site && !x.ancienSite)), table: table.n, mal: table.mal.slice(0, 3), sept }));

    /* ---------- 8. sur un téléphone ---------- */
    const larges = [], bords = [];
    for (const a of ['quiz/', 'quiz/noel/', 'quiz/enfants/', 'quiz/elie-et-elisee/', 'quiz-biblique/']) {
      await p.goto(BASE + a); await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const b = [];
        for (const el of document.querySelectorAll('body *')) {
          const c = getComputedStyle(el);
          for (const cote of ['Top', 'Right', 'Bottom', 'Left'])
            if (parseFloat(c['border' + cote + 'Width']) > 0 && c['border' + cote + 'Style'] !== 'none' && c['border' + cote + 'Style'] !== 'hidden') { b.push(el.tagName + '.' + el.className); break; }
        }
        return { large: document.documentElement.scrollWidth, b };
      });
      if (r.large > 390) larges.push(a + ' ' + r.large);
      r.b.forEach(x => bords.push(a + ' ' + x));
    }
    dit('8. sur un téléphone, rien ne dépasse en largeur, aucune bordure', larges.length === 0 && bords.length === 0, [...larges, ...bords.slice(0, 4)].join(' | '));
    await ctx.close();

    /* ---------- 7. dans le jeu ---------- */
    const ctx2 = await contexte();
    const j = await ctx2.newPage();
    j.on('pageerror', e => errs.push(e.message));
    await j.goto(URL_JEU);
    await j.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await j.waitForTimeout(600);
    await j.evaluate(() => ouvrirSite('quiz/moise/'));
    await j.waitForFunction(() => { const v = document.getElementById('siteVeil'); if (!v) return false; const f = v.querySelector('.site-cadre');
      try { return f.contentDocument.readyState === 'complete' && f.contentDocument.body.children.length > 0; } catch (e) { return false; } }, null, { timeout: 15000 });
    await j.waitForTimeout(800);
    const e7 = await j.evaluate(() => { const v = document.getElementById('siteVeil'); const o = v && v.querySelector('.so-onglet.actif');
      return { onglet: o ? o.textContent.trim() : '', titre: v ? (v.querySelector('.page-tete .st-mot') || {}).textContent : '', rangee: !!(v && v.querySelector('.site-onglets')) }; });
    await ctx2.close();
    dit('7. dans le jeu, un quiz par thème ouvert allume l\'onglet « Quiz par livre »', e7.rangee && e7.onglet === 'Quiz par livre' && e7.titre === 'Quiz par livre', JSON.stringify(e7));
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('9. aucune erreur', errs.length === 0, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — un quiz par thème, des questions du jeu entières, qui se jouent, et tout y mène');
  process.exit(ko ? 1 : 0);
})();
