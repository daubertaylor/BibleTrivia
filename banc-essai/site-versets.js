/* ====== LES VERSETS BIBLIQUES PAR THÈME (v388) ======
   « Je veux le top du référencement, le plus gros référencement possible et
     imaginable. » (Taylor)
   Ce qu'on cherche le plus à propos de la Bible : « verset biblique sur
   l'amour », « verset pour un mariage », « verset d'encouragement ». Ce banc
   lit les pages comme un moteur de recherche, puis les joue :
     1. le sommaire (versets-bibliques/) : tous les thèmes du plan du site, en
        cinq groupes, chacun vers sa page ; titré, décrit, à son adresse ;
     2. chaque page : son titre (h1, onglet de 60 signes au plus, description
        de 155 au plus), indexable, son fil d'Ariane lisible, sa rubrique
        allumée au menu ;
     3. les passages sont MOT POUR MOT ceux du texte de la Louis Segond 1910
        (contenu/questions-versets.json, extrait du texte d'eBible.org), sous
        leur juste référence, autant que le thème en compte, chacun avec son
        ancre ; le nombre de versets où revient le mot du thème est celui que
        le programme a compté ;
     4. trois questions du jeu, toutes différentes, qui se jouent : la bonne
        s'allume, une mauvaise aussi, l'explication s'ouvre, le score se tient ;
     5. les liens : quatre thèmes voisins, le sommaire, les questions sur la
        Bible, tous vivants ; les pages des livres mènent aux thèmes où leurs
        versets sont cités ; la page du jeu mène au sommaire ;
     6. chaque page dit la date de son dernier vrai changement : le plan du
        site (lastmod), le pied de la page et contenu/dates-pages.json disent
        la même ;
     7. dans le jeu : « Versets bibliques », troisième des sept onglets du site,
        ouvre le sommaire ; un thème touché arrive ; la flèche ‹ ramène au
        sommaire ; en anglais, l'onglet dit « Bible verses » ;
     8. sur un téléphone, rien ne dépasse en largeur, aucune bordure ;
     9. aucune erreur.
   Usage : node banc-essai/site-versets.js [url du jeu] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const URL_JEU = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const BASE = new URL('./', URL_JEU).href;
const RACINE = path.resolve(__dirname, '..');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const net = (t) => String(t || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
const nombre = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function existe(rel) {
  rel = decodeURIComponent(rel.split('#')[0].split('?')[0]);
  if (rel === '' || rel.endsWith('/')) return fs.existsSync(path.join(RACINE, rel, 'index.html'));
  return fs.existsSync(path.join(RACINE, rel)) || fs.existsSync(path.join(RACINE, rel + '.html'));
}
const QV = JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu', 'questions-versets.json'), 'utf8'));
const DATES = JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu', 'dates-pages.json'), 'utf8'));
const LIVRES = JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu', 'livres.json'), 'utf8')).livres;
const CODE = Object.fromEntries(LIVRES.map(l => [l.nom, l.code])); CODE.Psaume = 'PSA';
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MOIS_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dateEn = (iso) => { const [a, m, j] = iso.split('-').map(Number); return MOIS_EN[m - 1] + ' ' + j + ', ' + a; };
const dateEs = (iso) => { const [a, m, j] = iso.split('-').map(Number); return j + ' de ' + MOIS_ES[m - 1] + ' de ' + a; };
const dateFr = (iso) => { const [a, m, j] = iso.split('-').map(Number); return (j === 1 ? '1er' : String(j)) + ' ' + MOIS[m - 1] + ' ' + a; };
function textes(ref) {
  const m = net(ref).match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);
  if (!m || !CODE[m[1]]) return null;
  const out = [];
  for (let v = +m[3]; v <= +(m[4] || m[3]); v++) { const t = QV.versets[CODE[m[1]] + ' ' + m[2] + ':' + v]; if (t === undefined) return null; out.push(t); }
  return out;
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const contexte = async (lg) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
    await ctx.addInitScript((lg) => {
      try { if (self !== top) return; } catch (e) { return; }
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
      if (lg) localStorage.setItem('bt_langue', lg);
    }, lg);
    return ctx;
  };
  try {
    const ctx = await contexte(null);
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(BASE + 'versets-bibliques/');
    /* Lire une page comme un robot : le HTML servi, sans rien exécuter. */
    const lire = (rel) => p.evaluate(async (u) => {
      const r = await fetch(u); const t = await r.text();
      const d = new DOMParser().parseFromString(t, 'text/html');
      const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return { invalide: true }; } });
      const sansSup = (el) => { const c = el.cloneNode(true); c.querySelectorAll('sup').forEach(s => s.remove()); return c.textContent; };
      const h2 = [...d.querySelectorAll('main h2')];
      const compte = h2.find(h => /dans la Bible$/.test(h.textContent.replace(/\s+/g, ' ').trim()));
      return {
        statut: r.status, titre: d.title, desc: (d.querySelector('meta[name="description"]') || {}).content || '',
        canon: (d.querySelector('link[rel="canonical"]') || {}).href || '', robots: (d.querySelector('meta[name="robots"]') || {}).content || '',
        h1: [...d.querySelectorAll('h1')].map(h => h.textContent), ld,
        versets: [...d.querySelectorAll('figure.verset')].map(f => ({ id: f.id, ref: (f.querySelector('cite') || {}).textContent || '', texte: sansSup(f.querySelector('blockquote')) })),
        quiz: [...d.querySelectorAll('.q[data-b]')].map(a => ({ q: a.querySelector('h3').textContent, rep: (a.querySelector('.bonne span') || {}).textContent })),
        voisins: [...d.querySelectorAll('.q-liste a')].map(a => a.getAttribute('href')),
        cartes: [...d.querySelectorAll('ul.livres a')].map(a => a.getAttribute('href')),
        groupes: [...d.querySelectorAll('main h2[id]')].map(h => h.id),
        compte: compte && compte.nextElementSibling ? compte.nextElementSibling.textContent : null,
        chiffres: [...d.querySelectorAll('.chiffres li')].map(li => li.textContent),
        menu: [...d.querySelectorAll('.menu a')].map(a => ({ t: a.textContent, cur: a.getAttribute('aria-current') })),
        maj: ((d.querySelector('.pied .bas') || {}).textContent || '').replace(/\s+/g, ' '),
        liens: [...d.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
      };
    }, BASE + rel);

    /* ---------- 1. le sommaire ---------- */
    const plan = fs.readFileSync(path.join(RACINE, 'sitemap.xml'), 'utf8');
    const lignes = [...plan.matchAll(/<loc>https:\/\/yadaquiz\.app\/([^<]*)<\/loc><lastmod>([0-9-]+)<\/lastmod>/g)].map(m => ({ a: m[1], d: m[2] }));
    const adresses = lignes.map(x => x.a);
    const vPages = adresses.filter(a => /^versets-bibliques\/[^/]+\/$/.test(a));
    const themes = Object.keys(QV.themes || {});
    const hub = await lire('versets-bibliques/');
    const versPages = hub.cartes.map(h => path.posix.normalize(path.posix.join('versets-bibliques/', h)));
    dit('1. le sommaire : tous les thèmes du plan du site, en cinq groupes, chacun vers sa page ; titré, décrit, à son adresse',
      hub.statut === 200 && adresses.includes('versets-bibliques/') && vPages.length === themes.length && themes.length >= 40 && hub.groupes.length === 5
      && JSON.stringify([...versPages].sort()) === JSON.stringify([...vPages].sort()) && versPages.every(a => existe(a))
      && hub.titre.length <= 60 && hub.desc.length >= 70 && hub.desc.length <= 155 && hub.canon === 'https://yadaquiz.app/versets-bibliques/' && hub.h1.length === 1,
      JSON.stringify({ pages: vPages.length, themes: themes.length, liees: versPages.length, groupes: hub.groupes, titre: hub.titre, desc: hub.desc.length }));

    /* ---------- 2, 3, 4, 5 : chaque page ---------- */
    const mal2 = [], mal3 = [], mal4 = [], mal5 = [];
    let nbPassages = 0;
    for (const a of vPages) {
      const slug = a.split('/')[1], th = QV.themes[slug] || {};
      const g = await lire(a);
      const fil = g.ld.find(x => x['@type'] === 'BreadcrumbList');
      const menu = g.menu.find(m => net(m.t) === 'Versets bibliques');
      if (!(g.statut === 200 && g.h1.length === 1 && /^Versets bibliques /.test(net(g.h1[0])) && g.titre.length >= 15 && g.titre.length <= 60 && g.titre.includes(net(g.h1[0]).slice(0, 25))
            && g.desc.length >= 100 && g.desc.length <= 155 && g.canon === 'https://yadaquiz.app/' + a && /^index, follow/.test(g.robots)
            && !g.ld.some(x => x.invalide) && fil && fil.itemListElement.length === 3 && fil.itemListElement[2].item === g.canon && menu && menu.cur === 'page'))
        mal2.push(a + ' ' + JSON.stringify({ t: g.titre.length, d: g.desc.length, h1: g.h1, fil: !!fil, menu }));
      const ids = new Set();
      for (const v of g.versets) {
        nbPassages++;
        const t = textes(v.ref);
        if (!t || net(v.texte) !== net(t.join(' '))) mal3.push(a + ' ' + v.ref + (t ? ' : « ' + net(v.texte).slice(0, 50) + ' » ≠ « ' + net(t.join(' ')).slice(0, 50) + ' »' : ' : référence illisible'));
        if (!v.id || ids.has(v.id)) mal3.push(a + ' ancre ' + v.ref + ' ' + v.id); ids.add(v.id);
      }
      if (g.versets.length !== th.passages) mal3.push(a + ' ' + g.versets.length + ' passages au lieu de ' + th.passages);
      if (th.compte) {
        const c = net(g.compte || '');
        if (!c.includes(nombre(th.compte) + ' versets') || !c.includes(th.livres + ' livres') || !c.includes('(' + nombre(th.haut_n) + ' versets')
            || (th.dont && !c.includes('dont ' + nombre(th.dont))) || !g.chiffres.some(x => net(x).startsWith(nombre(th.compte) + ' versets avec')))
          mal3.push(a + ' compte : ' + c.slice(0, 120));
      }
      const reps = g.quiz.map(z => net(z.rep).toLowerCase());
      if (g.quiz.length !== 3 || new Set(reps).size !== 3 || new Set(g.quiz.map(z => net(z.q))).size !== 3) mal4.push(a + ' ' + JSON.stringify(g.quiz.map(z => z.rep)));
      const internes = g.liens.filter(h => !/^(https?:|mailto:|tel:|#)/.test(h)).map(h => { const r = path.posix.normalize(path.posix.join(a, h)); return r === '.' ? '' : r; });
      const morts = internes.filter(r => !existe(r));
      const voisins = g.voisins.map(h => path.posix.normalize(path.posix.join(a, h)));
      if (morts.length || voisins.length !== 4 || !voisins.every(r => vPages.includes(r) && r !== a) || !internes.includes('versets-bibliques/') || !internes.includes('questions/'))
        mal5.push(a + ' ' + JSON.stringify({ morts: morts.slice(0, 3), voisins }));
    }
    dit('2. chaque page : son titre (h1, onglet de 60 signes au plus, description de 155 au plus), indexable, fil d\'Ariane lisible, rubrique allumée au menu',
      mal2.length === 0, mal2.slice(0, 3).join(' | '));
    dit('3. les passages sont mot pour mot ceux du texte (Louis Segond 1910), sous leur juste référence, autant que le thème en compte, chacun avec son ancre ; le compte du mot est celui du programme',
      mal3.length === 0 && nbPassages >= 500, nbPassages + ' passages' + (mal3.length ? ' — ' + mal3.slice(0, 3).join(' | ') : ''));

    /* 4. le petit quiz joué, sur la page de l'amour */
    await p.goto(BASE + 'versets-bibliques/amour/');
    await p.waitForFunction(() => document.querySelectorAll('.q.vivant').length === 3, null, { timeout: 8000 });
    const avant = await p.evaluate(() => document.querySelector('.score').hidden);
    const r4 = await p.evaluate(() => {
      const qs = [...document.querySelectorAll('.q[data-b]')];
      const b0 = +qs[0].dataset.b; qs[0].querySelectorAll('.q-options li')[b0].click();
      const b1 = +qs[1].dataset.b, faux = [0, 1, 2, 3].find(i => i !== b1); qs[1].querySelectorAll('.q-options li')[faux].click();
      return { ok0: qs[0].querySelectorAll('.q-options li')[b0].classList.contains('ok'), ouverte0: qs[0].querySelector('.q-rep').open,
        ko1: qs[1].querySelectorAll('.q-options li')[faux].classList.contains('ko'), ok1: qs[1].querySelectorAll('.q-options li')[b1].classList.contains('ok'),
        score: document.querySelector('.score b').textContent, visible: !document.querySelector('.score').hidden };
    });
    dit('4. trois questions du jeu, toutes différentes, sur chaque page, qui se jouent : la bonne s\'allume, une mauvaise aussi, l\'explication s\'ouvre, le score se tient',
      mal4.length === 0 && avant === true && r4.ok0 && r4.ouverte0 && r4.ko1 && r4.ok1 && r4.score === '1 / 2' && r4.visible,
      JSON.stringify(r4) + (mal4.length ? ' — ' + mal4.slice(0, 3).join(' | ') : ''));

    /* 5. les liens ; les livres mènent à leurs versets ; la page du jeu mène au sommaire */
    const malLivres = [];
    for (const l of ['psaumes', 'jean', 'proverbes', 'genese', 'romains']) {
      const g = await lire('quiz-biblique/' + l + '/');
      const vers = g.cartes.map(h => path.posix.normalize(path.posix.join('quiz-biblique/' + l + '/', h))).filter(r => /^versets-bibliques\//.test(r));
      if (vers.length < 1 || !vers.every(r => vPages.includes(r))) malLivres.push(l + ' ' + JSON.stringify(vers));
    }
    const brut = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
    const liensJeu = (((brut.match(/<nav id="liens-site"[^>]*>([\s\S]*?)<\/nav>/) || [])[1] || '').match(/href="([^"]+)"/g) || []).map(h => h.slice(6, -1));
    dit('5. les liens : quatre thèmes voisins, le sommaire, les questions sur la Bible, tous vivants ; les livres mènent aux thèmes où leurs versets sont cités ; la page du jeu mène au sommaire',
      mal5.length === 0 && malLivres.length === 0 && liensJeu.includes('versets-bibliques/'),
      [...mal5.slice(0, 2), ...malLivres.slice(0, 2)].join(' | ') + ' · jeu : ' + liensJeu.join(','));

    /* ---------- 6. la date de chaque page ---------- */
    const malDates = [];
    for (const { a, d } of lignes) {
      if (a === '') continue;
      const e = DATES[a];
      if (!e || e.date !== d) { malDates.push(a + ' plan ' + d + ' / registre ' + (e && e.date)); continue; }
      if (a === 'confidentialite') continue;
      const s = fs.readFileSync(path.join(RACINE, a + 'index.html'), 'utf8');
      /* (v390) Les pages en anglais et en espagnol le disent dans leur langue. */
      const enLangue = { en: 'Updated ' + dateEn(d) + '.', es: 'Actualizado el ' + dateEs(d) + '.' }[(a.match(/^(en|es)\//) || [])[1]];
      if (enLangue) { if (!s.includes(enLangue)) malDates.push(a + ' pied ≠ ' + d); continue; }
      if (!s.includes('Mis à jour le ' + dateFr(d).replace(/ /g, ' ')) && !s.includes('Mis à jour le ' + dateFr(d))) malDates.push(a + ' pied ≠ ' + d);
    }
    dit('6. chaque page dit la date de son dernier vrai changement : le plan du site, le pied de la page et contenu/dates-pages.json disent la même',
      malDates.length === 0 && lignes.length === adresses.length && lignes.length >= 160, lignes.length + ' adresses' + (malDates.length ? ' — ' + malDates.slice(0, 3).join(' | ') : ''));

    /* ---------- 8. sur un téléphone ---------- */
    const larges = [], bords = [];
    for (const a of ['versets-bibliques/', 'versets-bibliques/amour/', 'versets-bibliques/consolation-et-deuil/', 'versets-bibliques/enfants/', 'quiz-biblique/psaumes/']) {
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
    const ctx2 = await contexte(null);
    const j = await ctx2.newPage();
    j.on('pageerror', e => errs.push(e.message));
    await j.goto(URL_JEU);
    await j.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await j.waitForTimeout(600);
    const charge = () => j.waitForFunction(() => { const v = document.getElementById('siteVeil'); if (!v) return false;
      const c = [...v.querySelectorAll('.site-couche')].pop(); const f = c && c.querySelector('.site-cadre');
      try { return f.contentDocument.readyState === 'complete' && f.contentDocument.body && f.contentDocument.body.children.length > 0; } catch (e) { return false; } }, null, { timeout: 15000 });
    const etat = () => j.evaluate(() => {
      const v = document.getElementById('siteVeil');
      if (!v || v.classList.contains('closing')) return { ferme: true };
      const vues = [...v.querySelectorAll('.site-couche')].filter(c => getComputedStyle(c).visibility !== 'hidden');
      const f = vues.length ? vues[vues.length - 1].querySelector('.site-cadre') : null;
      let ici = ''; try { ici = f.contentWindow.location.pathname; } catch (e) {}
      const o = v.querySelector('.so-onglet.actif');
      return { ferme: false, ici, titre: (v.querySelector('.page-tete .st-mot') || {}).textContent || '', onglet: o ? o.textContent.trim() : '',
        onglets: [...v.querySelectorAll('.so-onglet')].map(b => b.textContent.trim()) };
    });
    await j.evaluate(() => ouvrirSite('a-propos/'));
    await charge(); await j.waitForTimeout(900);
    await j.evaluate(() => allerSite(2));
    await j.waitForTimeout(300); await charge(); await j.waitForTimeout(1000);
    const e1 = await etat();
    const touche = await j.evaluate(() => { const f = [...document.querySelectorAll('#siteVeil .site-cadre')].pop();
      const a = f.contentDocument.querySelector('ul.livres a[href^="paix"]') || f.contentDocument.querySelector('ul.livres a'); if (!a) return null; a.click(); return a.getAttribute('href'); });
    await j.waitForTimeout(300); await charge(); await j.waitForTimeout(1000);
    const e2 = await etat();
    await j.evaluate(() => document.querySelector('#siteVeil .page-tete .sheet-grab').click());
    await j.waitForTimeout(1000);
    const e3 = await etat();
    await ctx2.close();
    const ctx3 = await contexte('en');
    const k = await ctx3.newPage();
    k.on('pageerror', e => errs.push(e.message));
    await k.goto(URL_JEU);
    await k.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await k.evaluate(() => ouvrirSite('versets-bibliques/'));
    await k.waitForTimeout(1500);
    const en = await k.evaluate(() => { const v = document.getElementById('siteVeil'); const o = v && v.querySelector('.so-onglet.actif');
      return { onglet: o ? o.textContent.trim() : '', titre: v ? (v.querySelector('.page-tete .st-mot') || {}).textContent : '' }; });
    await ctx3.close();
    dit('7. dans le jeu : « Versets bibliques », troisième des sept onglets, ouvre le sommaire ; un thème touché arrive ; la flèche ramène au sommaire ; en anglais, « Bible verses »',
      !e1.ferme && e1.onglets.length === 7 && e1.onglets[2] === 'Versets bibliques' && /\/versets-bibliques\/$/.test(e1.ici) && e1.onglet === 'Versets bibliques' && e1.titre === 'Versets bibliques'
      && !!touche && !e2.ferme && /\/versets-bibliques\/[^/]+\/$/.test(e2.ici) && e2.onglet === 'Versets bibliques'
      && !e3.ferme && /\/versets-bibliques\/$/.test(e3.ici) && en.onglet === 'Bible verses' && en.titre === 'Bible verses',
      JSON.stringify({ e1, touche, e2: e2.ici, e3: e3.ici, en }));
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('9. aucune erreur', errs.length === 0, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — une page par thème, les versets mot pour mot, comptés par le programme, le jeu à côté');
  process.exit(ko ? 1 : 0);
})();
