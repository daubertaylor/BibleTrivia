/* ====== LE SITE EN ANGLAIS ET EN ESPAGNOL (v390) ======
   « Je veux le top du référencement. » Le jeu se joue en français, en anglais
   et en espagnol ; le site n'était qu'en français : pour qui cherche « Bible
   quiz » ou « quiz bíblico », Yada n'existait pas. Le quiz par livre est
   maintenant aussi en anglais (en/bible-quiz/) et en espagnol
   (es/quiz-biblico/). Ce banc le lit comme un moteur de recherche, puis le
   joue :
     1. le plan du site liste les deux fois 67 pages (le sommaire et les 66
        livres) ; les liens de langue (hreflang) vont dans les trois sens : la
        page française d'un livre (et le sommaire) nomme ses deux traductions,
        chacune nomme les deux autres et elle-même, le français par défaut
        (x-default) — toutes vivantes ; llms.txt les annonce ;
     2. chaque page parle sa langue (lang, og:locale), a son adresse de
        référence, un seul h1, un onglet de 60 signes au plus, une description
        de 155 au plus, et se laisse indexer ; ses données (Quiz, fil d'Ariane)
        se lisent, dans sa langue, autant de questions dans les données que
        dans la page ; pas un mot de français hors du lien « En français », pas
        d'espace à la française devant « ? ! : ; » ;
     3. ses questions sont celles de la page française du même livre, dans le
        même ordre, telles que le jeu les traduit (questions-en.js,
        questions-es.js, rangées comme la banque) : l'énoncé, les quatre
        propositions mêlées dans le même ordre, la bonne au même rang,
        l'explication ; chaque question du jeu une fois et une seule par
        langue ;
     4. on y joue : la bonne s'allume, une mauvaise aussi, l'explication
        s'ouvre, le score se tient, dans la langue de la page ;
     5. « Play » et « Jugar » ouvrent le jeu dans la langue de la page
        (?lang=en, ?lang=es) : retenue comme un choix des Réglages, puis
        l'adresse redevient propre ; une langue inconnue ne change rien ; sans
        paramètre, le jeu garde la langue retenue — et un navigateur réglé en
        anglais ne change rien pour qui n'a rien choisi (le jeu est le même
        pour tous) ;
     6. côté français : le pied des pages et la page du jeu mènent aux deux
        quiz traduits ;
     7. sur un téléphone, rien ne dépasse en largeur, aucune bordure ;
     8. aucune erreur.
   Usage : node banc-essai/site-langues.js [url du jeu] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const URL_JEU = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const BASE = new URL('./', URL_JEU).href;
const RACINE = path.resolve(__dirname, '..');
const SITE = 'https://yadaquiz.app/';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 600) + ')' : '')); };
const net = (t) => String(t || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
function existe(rel) {
  rel = decodeURIComponent(rel.split('#')[0].split('?')[0]);
  if (rel === '' || rel.endsWith('/')) return fs.existsSync(path.join(RACINE, rel, 'index.html'));
  return fs.existsSync(path.join(RACINE, rel)) || fs.existsSync(path.join(RACINE, rel + '.html'));
}
const LANGUES = {
  en: { dossier: 'en/bible-quiz/', locale: 'en_US', menu: 'Bible quiz', score: /^Your score on this page: 1 \/ 2$/, jouer: 'Play' },
  es: { dossier: 'es/quiz-biblico/', locale: 'es_ES', menu: 'Quiz bíblico', score: /^Tu puntuación en esta página: 1 \/ 2$/, jouer: 'Jugar' },
};
/* Des mots qu'un lecteur anglais ou espagnol ne doit jamais croiser : ceux du gabarit français. */
const FRANCAIS = /\b(Réponse|réponse|Voir la réponse|Le savais-tu|Ton score|Joue|Jouer|Mis à jour|Livre suivant|Livre précédent|Questions faciles|Questions difficiles|Ancien Testament|Nouveau Testament|chapitres|Fil d'Ariane|Mes choix de publicité|Écris-nous|Confidentialité|Mentions légales)\b/;
/* Les traductions, lues comme le jeu les lit : un script qui pose self.BANQUE_EN. */
function banque(lg) {
  const bac = { self: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RACINE, 'questions-' + lg + '.js'), 'utf8'), bac);
  return bac.self['BANQUE_' + lg.toUpperCase()];
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const contexte = async (opts = {}) => {
    const ctx = await nav.newContext(Object.assign({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' }, opts));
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
    /* La banque française, lue dans le jeu lui-même, à plat dans l'ordre des traductions. */
    await p.goto(URL_JEU);
    await p.waitForFunction(() => { try { return typeof BANK === 'object' && state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    const fr = await p.evaluate(() => {
      const out = [], debut = {};
      for (const t of ['facile', 'moyen', 'difficile']) { debut[t] = out.length; BANK[t].forEach(q => out.push({ q: q.q, options: q.options, c: q.correct, f: q.fact })); }
      return { out, debut };
    });
    const TRAD = { en: banque('en'), es: banque('es') };
    const lire = (rel) => p.evaluate(async (u) => {
      const r = await fetch(u); const t = await r.text();
      const d = new DOMParser().parseFromString(t, 'text/html');
      const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return { invalide: true }; } });
      const corps = d.body.cloneNode(true);
      corps.querySelectorAll('[lang="fr"], script, style').forEach(x => x.remove());
      const textes = [];
      const w = d.createTreeWalker(corps, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) textes.push(n.nodeValue);
      const attributs = [...corps.querySelectorAll('[aria-label], img[alt], [title]')].map(x => (x.getAttribute('aria-label') || '') + ' ' + (x.getAttribute('alt') || '') + ' ' + (x.getAttribute('title') || ''));
      return {
        statut: r.status, lang: d.documentElement.lang, titre: d.title, desc: (d.querySelector('meta[name="description"]') || {}).content || '',
        canon: (d.querySelector('link[rel="canonical"]') || {}).href || '', robots: (d.querySelector('meta[name="robots"]') || {}).content || '',
        locale: (d.querySelector('meta[property="og:locale"]') || {}).content || '',
        alternates: [...d.querySelectorAll('link[rel="alternate"][hreflang]')].map(l => [l.getAttribute('hreflang'), l.getAttribute('href')]),
        h1: [...d.querySelectorAll('h1')].map(h => h.textContent), ld,
        qs: [...d.querySelectorAll('.q[data-b]')].map(a => ({
          id: a.id, b: +a.getAttribute('data-b'), q: a.querySelector('h3').textContent,
          opts: [...a.querySelectorAll('.q-options li')].map(li => li.querySelector('span:last-child').textContent),
          rep: (a.querySelector('.bonne span') || {}).textContent, f: [...a.querySelectorAll('.savais p')].pop().textContent })),
        texte: textes.join('\n'), attributs: attributs.join('\n'),
        espaces: textes.map(x => (x.match(/.{0,12}[ \u00a0\u202f][?!:;]/) || [])[0]).filter(Boolean),
        jouer: [...d.querySelectorAll('a.jouer')].map(a => a.getAttribute('href')),
        liens: [...d.querySelectorAll('a[href]')].map(a => ({ h: a.getAttribute('href'), hl: a.getAttribute('hreflang'), l: a.getAttribute('lang') })),
      };
    }, BASE + rel);

    /* ---------- 1. le plan, les liens de langue ---------- */
    const plan = fs.readFileSync(path.join(RACINE, 'sitemap.xml'), 'utf8');
    const adresses = [...plan.matchAll(/<loc>https:\/\/yadaquiz\.app\/([^<]*)<\/loc>/g)].map(m => m[1]);
    const PAGES = { en: adresses.filter(a => a.startsWith(LANGUES.en.dossier)), es: adresses.filter(a => a.startsWith(LANGUES.es.dossier)) };
    const lues = {};
    for (const lg of ['en', 'es']) for (const a of PAGES[lg]) lues[a] = await lire(a);
    const francaises = adresses.filter(a => /^quiz-biblique\/([^/]+\/)?$/.test(a));
    for (const a of francaises) lues[a] = await lire(a);
    const mal1 = [];
    const triple = (g) => { const o = {}; for (const [l, h] of g.alternates) o[l] = h; return o; };
    for (const a of francaises) {
      const t = triple(lues[a]);
      if (t.fr !== SITE + a || t['x-default'] !== SITE + a || !t.en || !t.es || lues[a].alternates.length !== 4) { mal1.push(a + ' ' + JSON.stringify(t)); continue; }
      for (const lg of ['en', 'es']) {
        const rel = t[lg].slice(SITE.length), g = lues[rel];
        if (!g || !PAGES[lg].includes(rel) || !existe(rel)) { mal1.push(a + ' → ' + lg + ' ' + rel + ' absente'); continue; }
        const u = triple(g);
        if (u.fr !== t.fr || u.en !== t.en || u.es !== t.es || u['x-default'] !== t.fr || g.alternates.length !== 4 || g.canon !== t[lg]) mal1.push(rel + ' ne répond pas à ' + a + ' ' + JSON.stringify(u));
      }
    }
    const llms = fs.readFileSync(path.join(RACINE, 'llms.txt'), 'utf8');
    const orphelines = [...PAGES.en, ...PAGES.es].filter(a => !francaises.some(f => { const t = triple(lues[f]); return t.en === SITE + a || t.es === SITE + a; }));
    dit('1. le plan liste les deux fois 67 pages ; les liens de langue vont dans les trois sens, le français par défaut, tous vivants ; llms.txt les annonce',
      PAGES.en.length === 67 && PAGES.es.length === 67 && francaises.length === 67 && mal1.length === 0 && orphelines.length === 0
      && /^## In English$/m.test(llms) && llms.includes(SITE + 'en/bible-quiz/') && /^## En español$/m.test(llms) && llms.includes(SITE + 'es/quiz-biblico/'),
      JSON.stringify({ en: PAGES.en.length, es: PAGES.es.length, fr: francaises.length, mal1: mal1.slice(0, 3), orphelines: orphelines.slice(0, 3) }));

    /* ---------- 2. chaque page parle sa langue ---------- */
    const mal2 = [];
    for (const lg of ['en', 'es']) for (const a of PAGES[lg]) {
      const g = lues[a], L = LANGUES[lg];
      const quiz = g.ld.find(x => x['@type'] === 'Quiz'), fil = g.ld.find(x => x['@type'] === 'BreadcrumbList');
      const livre = a !== L.dossier;
      const pb = [];
      if (g.statut !== 200 || g.lang !== lg || g.locale !== L.locale || g.canon !== SITE + a || g.h1.length !== 1) pb.push(JSON.stringify({ s: g.statut, l: g.lang, o: g.locale, c: g.canon, h1: g.h1.length }));
      if (g.titre.length < 15 || g.titre.length > 60 || g.desc.length < 70 || g.desc.length > 155 || !/^index, follow/.test(g.robots)) pb.push('titre ' + g.titre.length + ' desc ' + g.desc.length + ' ' + g.robots);
      if (g.ld.some(x => x.invalide) || !fil || fil.itemListElement[1].name !== L.menu || (livre && (!quiz || quiz.inLanguage !== lg || quiz.hasPart.length !== g.qs.length || quiz.url !== SITE + a))) pb.push('données');
      const motFr = g.texte.match(FRANCAIS) || g.attributs.match(FRANCAIS);
      if (motFr) pb.push('français : ' + motFr[0]);
      if (g.espaces.length) pb.push('espace : ' + JSON.stringify(g.espaces.slice(0, 2)));
      if (pb.length) mal2.push(a + ' ' + pb.join(', '));
    }
    dit('2. chaque page parle sa langue (lang, og:locale), à son adresse, un h1, titrée et décrite sans dépasser, indexable ; Quiz et fil d\'Ariane lisibles, dans sa langue ; pas un mot de français hors du lien « En français », pas d\'espace à la française',
      mal2.length === 0, mal2.slice(0, 3).join(' | '));

    /* ---------- 3. les questions de la page française, telles que le jeu les traduit ---------- */
    const mal3 = [], vues = { en: new Map(), es: new Map() };
    for (const lg of ['en', 'es']) for (const a of PAGES[lg]) {
      const g = lues[a], rf = triple(g).fr.slice(SITE.length), f = lues[rf];
      if (!f) { mal3.push(a + ' sans page française'); continue; }
      if (g.qs.map(q => q.id).join() !== f.qs.map(q => q.id).join() || g.qs.length === 0) { mal3.push(a + ' : pas les questions de ' + rf + ' (' + g.qs.length + ' / ' + f.qs.length + ')'); continue; }
      g.qs.forEach((x, k) => {
        const y = f.qs[k], m = x.id.match(/^q-(facile|moyen|difficile)-(\d+)$/);
        if (!m) { mal3.push(a + ' ' + x.id); return; }
        const rang = fr.debut[m[1]] + +m[2], b = fr.out[rang], t = TRAD[lg][rang];
        vues[lg].set(rang, (vues[lg].get(rang) || 0) + 1);
        if (!b || !t || net(y.q) !== net(b.q)) { mal3.push(a + ' ' + x.id + ' introuvable'); return; }
        const perm = y.opts.map(o => b.options.findIndex(z => net(z) === net(o)));
        const attendues = perm.map(j => t[1][j]);
        const bonne = t[1][t[3]];
        if (t[3] !== b.options.indexOf(b.c) || perm.includes(-1) || x.b !== y.b || net(x.q) !== net(t[0]) || x.opts.map(net).join('|') !== attendues.map(net).join('|')
            || net(x.opts[x.b]) !== net(bonne) || net(x.rep) !== net(bonne) || net(x.f) !== net(t[2])) mal3.push(a + ' ' + x.id + ' : ' + x.q);
      });
    }
    const compte = (lg) => ({ une: [...vues[lg].values()].every(n => n === 1), n: vues[lg].size });
    dit('3. les questions de la page française du même livre, dans le même ordre, telles que le jeu les traduit : énoncé, propositions dans le même ordre, la bonne au même rang, l\'explication ; chaque question du jeu une fois par langue',
      mal3.length === 0 && compte('en').une && compte('es').une && compte('en').n === fr.out.length && compte('es').n === fr.out.length
      && TRAD.en.length === fr.out.length && TRAD.es.length === fr.out.length,
      JSON.stringify({ banque: fr.out.length, en: compte('en'), es: compte('es'), mal3: mal3.slice(0, 3) }));

    /* ---------- 4. on y joue, dans la langue de la page ---------- */
    const jeu4 = {};
    for (const lg of ['en', 'es']) {
      const a = PAGES[lg].find(x => /\/genesis\/$/.test(x)) || PAGES[lg][1];
      await p.goto(BASE + a); await p.waitForTimeout(400);
      jeu4[lg] = await p.evaluate(async () => {
        const qs = [...document.querySelectorAll('.q[data-b]')];
        const x = qs[0], y = qs[1], bx = +x.getAttribute('data-b'), by = +y.getAttribute('data-b');
        x.querySelectorAll('.q-options li')[bx].click();
        y.querySelectorAll('.q-options li')[(by + 1) % 4].click();
        await new Promise(r => setTimeout(r, 450));
        const s = document.querySelector('.score');
        return { ok0: x.querySelectorAll('.q-options li')[bx].classList.contains('ok'), ouverte0: x.querySelector('.q-rep').open,
          ko1: y.querySelectorAll('.q-options li')[(by + 1) % 4].classList.contains('ko'), ok1: y.querySelectorAll('.q-options li')[by].classList.contains('ok'),
          score: s && !s.hidden ? s.textContent.replace(/\s+/g, ' ').trim() : null };
      });
    }
    dit('4. on y joue : la bonne s\'allume, une mauvaise aussi, l\'explication s\'ouvre, le score se tient, dans la langue de la page',
      ['en', 'es'].every(lg => { const r = jeu4[lg]; return r.ok0 && r.ouverte0 && r.ko1 && r.ok1 && LANGUES[lg].score.test(r.score || ''); }), JSON.stringify(jeu4));
    await ctx.close();

    /* ---------- 5. « Play » ouvre le jeu dans la langue de la page ---------- */
    const ctx5 = await contexte({ locale: 'en-US' });
    const q = await ctx5.newPage();
    q.on('pageerror', e => errs.push('jeu : ' + e.message));
    const etat = () => q.evaluate(() => ({ langue: LANGUE, garde: localStorage.getItem('bt_langue'), cherche: location.search, html: document.documentElement.lang,
      mot: (document.body.innerText.match(/Solo Mode|Modo Solo|Mode Solo/) || [''])[0] }));
    const pret = () => q.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await q.goto(URL_JEU); await pret();
    const r5 = { neutre: await etat() };
    const liensJouer = {};
    for (const lg of ['en', 'es']) {
      const a = PAGES[lg].find(x => /\/genesis\/$/.test(x)) || PAGES[lg][1];
      const g = lues[a];
      liensJouer[lg] = g.jouer.map(h => new URL(h, BASE + a).href);
      await q.goto(BASE + a);
      await Promise.all([q.waitForNavigation(), q.click('header .entete-in a.jouer')]);
      await pret(); await q.waitForTimeout(300);
      r5[lg] = await etat();
    }
    await q.goto(URL_JEU + '?lang=de'); await pret(); r5.inconnue = await etat();
    await q.goto(URL_JEU); await pret(); r5.sans = await etat();
    await ctx5.close();
    const sain = (r, lg, mot) => r.langue === lg && r.garde === lg && r.cherche === '' && r.html === lg && r.mot === mot;
    dit('5. « Play » et « Jugar » ouvrent le jeu dans la langue de la page, retenue, l\'adresse redevient propre ; une langue inconnue ne change rien ; sans paramètre, la langue retenue ; un navigateur en anglais ne change rien pour qui n\'a rien choisi',
      r5.neutre.langue === 'fr' && r5.neutre.garde === null && r5.neutre.mot === 'Mode Solo'
      && sain(r5.en, 'en', 'Solo Mode') && sain(r5.es, 'es', 'Modo Solo') && r5.inconnue.langue === 'es' && r5.inconnue.garde === 'es' && sain(r5.sans, 'es', 'Modo Solo')
      && ['en', 'es'].every(lg => liensJouer[lg].length >= 3 && liensJouer[lg].every(h => h === BASE + '?lang=' + lg)),
      JSON.stringify({ r5, liensJouer }));

    /* ---------- 6. côté français, les chemins vers les deux langues ---------- */
    const ctx6 = await contexte();
    const s6 = await ctx6.newPage();
    s6.on('pageerror', e => errs.push(e.message));
    await s6.goto(BASE + 'quiz-biblique/');
    const pied = await s6.evaluate(() => [...document.querySelectorAll('footer a[hreflang]')].map(a => [a.getAttribute('href'), a.getAttribute('hreflang'), a.getAttribute('lang'), a.textContent]));
    const brut = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
    const liensJeu = (((brut.match(/<nav id="liens-site"[^>]*>([\s\S]*?)<\/nav>/) || [])[1] || '').match(/<a [^>]*>/g) || []);
    const versLangue = (lg) => pied.some(([h, hl, l]) => h === '../' + LANGUES[lg].dossier && hl === lg && l === lg)
      && liensJeu.some(t => t.includes('href="' + LANGUES[lg].dossier + '"') && t.includes('hreflang="' + lg + '"'));
    dit('6. côté français, le pied des pages et la page du jeu mènent au quiz en anglais et au quiz en espagnol',
      versLangue('en') && versLangue('es'), JSON.stringify({ pied, liensJeu: liensJeu.filter(t => /hreflang/.test(t)) }));

    /* ---------- 7. sur un téléphone ---------- */
    const tenue = [];
    const essais = [LANGUES.en.dossier, PAGES.en.find(x => /\/genesis\/$/.test(x)), PAGES.en.find(x => /\/2-john\/$/.test(x)),
                    LANGUES.es.dossier, PAGES.es.find(x => /\/genesis\/$/.test(x)), PAGES.es.find(x => /\/2-juan\/$/.test(x))].filter(Boolean);
    for (const a of essais) {
      await s6.goto(BASE + a); await s6.waitForTimeout(250);
      const r = await s6.evaluate(() => {
        const bords = [];
        for (const el of document.querySelectorAll('body *')) {
          const c = getComputedStyle(el);
          for (const cote of ['Top', 'Right', 'Bottom', 'Left'])
            if (parseFloat(c['border' + cote + 'Width']) > 0 && c['border' + cote + 'Style'] !== 'none' && c['border' + cote + 'Style'] !== 'hidden') { bords.push(el.tagName + '.' + el.className); break; }
        }
        return { deborde: document.documentElement.scrollWidth - innerWidth, bords: bords.slice(0, 3) };
      });
      if (r.deborde > 0 || r.bords.length) tenue.push(a + ' ' + JSON.stringify(r));
    }
    await ctx6.close();
    dit('7. sur un téléphone, rien ne dépasse en largeur, aucune bordure', tenue.length === 0 && essais.length === 6, JSON.stringify({ tenue, essais }));
  } catch (e) { errs.push('banc : ' + e.message); }
  dit('8. aucune erreur', errs.length === 0, errs.slice(0, 4).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' KO' : '\n  OK — le quiz par livre en anglais et en espagnol : les questions du jeu, traduites, reliées au français, et « Play » ouvre le jeu dans la bonne langue');
  process.exit(ko ? 1 : 0);
})();
