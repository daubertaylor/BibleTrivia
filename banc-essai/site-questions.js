/* ====== LES QUESTIONS SUR LA BIBLE (v386) ======
   « Un utilisateur va se poser des questions, va dire par exemple à quel âge
     est mort Noé. Il va rechercher sur internet, il va tomber sur une page
     Yada qui lui donne la réponse. » (Taylor)
   Ce banc lit les pages comme un moteur de recherche, puis les joue :
     1. le sommaire (questions/) : toutes les questions du plan du site,
        rangées en thèmes, chacune vers sa page ; titré, décrit, à son adresse ;
     2. chaque page porte sa question en titre (le h1, l'onglet en 60 signes
        au plus, une description de 155 au plus) et sa RÉPONSE TOUT DE SUITE :
        c'est le premier bloc de la page ; ses données structurées se lisent
        (FAQPage : une question, la réponse que la page montre ; fil d'Ariane
        jusqu'à elle) ; elle est indexable ;
     3. les versets cités sont MOT POUR MOT ceux du texte de la Louis Segond
        1910 (contenu/questions-versets.json, extrait du texte d'eBible.org),
        sous leur juste référence ; une liste (les dix plaies) cite le verset
        de chaque élément ;
     4. trois questions du jeu, sur le sujet, toutes différentes, qui se
        jouent : la bonne s'allume, une mauvaise aussi, l'explication s'ouvre,
        le score se tient ;
     5. les liens : le quiz du livre, d'autres questions, le sommaire, tous
        vers des pages qui existent ; chaque livre qui a des questions les
        montre toutes ; le plan du site les liste ; la page du jeu mène au
        sommaire ; le menu du site a sa rubrique, allumée sur ces pages ;
     6. dans le jeu : « Questions bibliques », deuxième des sept onglets du
        site, ouvre le sommaire ; une question touchée arrive ; la flèche ‹
        ramène au sommaire ; en anglais (v426), la rubrique n'existe qu'en
        français : la page s'ouvre sans la rangée anglaise, sous son nom « Bible questions » ;
     7. sur un téléphone, rien ne dépasse en largeur et aucune bordure ;
     8. aucune erreur.
   Usage : node banc-essai/site-questions.js [url du jeu] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const URL_JEU = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const BASE = new URL('./', URL_JEU).href;
const RACINE = path.resolve(__dirname, '..');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const net = (t) => String(t || '').replace(/[  ]/g, ' ').replace(/\s+/g, ' ').trim();
function existe(rel) {
  rel = decodeURIComponent(rel.split('#')[0].split('?')[0]);
  if (rel === '' || rel.endsWith('/')) return fs.existsSync(path.join(RACINE, rel, 'index.html'));
  return fs.existsSync(path.join(RACINE, rel)) || fs.existsSync(path.join(RACINE, rel + '.html'));
}
const QV = JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu', 'questions-versets.json'), 'utf8'));
const LIVRES = JSON.parse(fs.readFileSync(path.join(RACINE, 'contenu', 'livres.json'), 'utf8')).livres;
const CODE = Object.fromEntries(LIVRES.map(l => [l.nom, l.code])); CODE.Psaume = 'PSA';
/* « Genèse 9:28-29 » → les textes de GEN 9:28 et 9:29 (ou null si la référence ne se lit pas) */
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
    await p.goto(BASE + 'questions/');
    /* Lire une page comme un robot : le HTML servi, sans rien exécuter. */
    const lire = (rel) => p.evaluate(async (u) => {
      const r = await fetch(u); const t = await r.text();
      const d = new DOMParser().parseFromString(t, 'text/html');
      const ld = [...d.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return { invalide: true }; } });
      const main = d.querySelector('main.contenu');
      const premier = main ? [...main.children].find(c => !c.matches('nav.fil')) : null;
      const sansSup = (el) => { const c = el.cloneNode(true); c.querySelectorAll('sup').forEach(s => s.remove()); return c.textContent; };
      return {
        statut: r.status, titre: d.title, desc: (d.querySelector('meta[name="description"]') || {}).content || '',
        canon: (d.querySelector('link[rel="canonical"]') || {}).href || '', robots: (d.querySelector('meta[name="robots"]') || {}).content || '',
        h1: [...d.querySelectorAll('h1')].map(h => h.textContent), premier: premier ? premier.className : '',
        courte: (d.querySelector('.reponse-courte') || {}).textContent || '',
        ld, versets: [...d.querySelectorAll('figure.verset')].map(f => ({ ref: (f.querySelector('cite') || {}).textContent || '', texte: sansSup(f.querySelector('blockquote')) })),
        dix: [...d.querySelectorAll('.q-dix li')].map(li => ({ ref: (li.querySelector('.ref') || {}).textContent || '', v: (li.querySelector('.v') || {}).textContent || null })),
        quiz: [...d.querySelectorAll('.q[data-b]')].map(a => ({ q: a.querySelector('h3').textContent, rep: (a.querySelector('.bonne span') || {}).textContent })),
        versQuiz: [...d.querySelectorAll('.vers-quiz a')].map(a => a.getAttribute('href')),
        liste: [...d.querySelectorAll('.q-liste a')].map(a => ({ href: a.getAttribute('href'), q: (a.querySelector('b') || {}).textContent })),
        themes: [...d.querySelectorAll('main h2[id]')].map(h => h.id),
        menu: [...d.querySelectorAll('.menu a')].map(a => ({ t: a.textContent, cur: a.getAttribute('aria-current') })),
        liens: [...d.querySelectorAll('a[href]')].map(a => a.getAttribute('href')),
      };
    }, BASE + rel);

    /* ---------- 1. le sommaire ---------- */
    const plan = fs.readFileSync(path.join(RACINE, 'sitemap.xml'), 'utf8');
    const adresses = [...plan.matchAll(/<loc>https:\/\/yadaquiz\.app\/([^<]*)<\/loc>/g)].map(m => m[1]);
    const qPages = adresses.filter(a => /^questions\/[^/]+\/$/.test(a));
    const hub = await lire('questions/');
    const versPages = hub.liste.map(x => path.posix.normalize(path.posix.join('questions/', x.href)));
    dit('1. le sommaire : toutes les questions du plan du site, en cinq thèmes, chacune vers sa page ; titré, décrit, à son adresse',
      hub.statut === 200 && adresses.includes('questions/') && qPages.length >= 40 && hub.themes.length === 5
      && JSON.stringify([...versPages].sort()) === JSON.stringify([...qPages].sort()) && versPages.every(a => existe(a))
      && hub.titre.length <= 60 && hub.desc.length >= 70 && hub.desc.length <= 155 && hub.canon === 'https://yadaquiz.app/questions/' && hub.h1.length === 1,
      JSON.stringify({ pages: qPages.length, liees: versPages.length, themes: hub.themes, titre: hub.titre, desc: hub.desc.length, canon: hub.canon }));

    /* ---------- 2 à 5 : chaque page ---------- */
    const mal2 = [], mal3 = [], mal4 = [], mal5 = [], parLivre = {};
    let nbVersets = 0, nbDix = 0;
    for (const a of qPages) {
      const g = await lire(a);
      const q = net(g.h1[0]);
      const faq = g.ld.find(x => x['@type'] === 'FAQPage'), fil = g.ld.find(x => x['@type'] === 'BreadcrumbList');
      const ent = faq && faq.mainEntity && faq.mainEntity.length === 1 ? faq.mainEntity[0] : null;
      const lien = hub.liste.find(x => path.posix.normalize(path.posix.join('questions/', x.href)) === a);
      if (!(g.statut === 200 && g.h1.length === 1 && lien && net(lien.q) === q && g.titre.length >= 15 && g.titre.length <= 60
            && g.desc.length >= 70 && g.desc.length <= 155 && g.canon === 'https://yadaquiz.app/' + a && /^index, follow/.test(g.robots)
            && g.premier === 'reponse' && net(g.courte).length > 2 && !g.ld.some(x => x.invalide)
            && ent && ent['@type'] === 'Question' && net(ent.name) === q && net(ent.acceptedAnswer && ent.acceptedAnswer.text).startsWith(net(g.courte))
            && fil && fil.itemListElement.length === 3 && fil.itemListElement[2].item === g.canon))
        mal2.push(a + ' ' + JSON.stringify({ t: g.titre.length, d: g.desc.length, h1: g.h1.length, premier: g.premier, ent: !!ent, fil: !!fil }));
      for (const v of g.versets) {
        nbVersets++;
        const t = textes(v.ref);
        if (!t || net(v.texte) !== net(t.join(' '))) mal3.push(a + ' ' + v.ref + (t ? ' : « ' + net(v.texte).slice(0, 60) + ' » ≠ « ' + net(t.join(' ')).slice(0, 60) + ' »' : ' : référence illisible'));
      }
      for (const x of g.dix) {
        nbDix++;
        const t = textes(x.ref);
        if (!t) mal3.push(a + ' liste ' + x.ref);
        else if (x.v !== null && net(x.v) !== net('« ' + t.join(' ') + ' »')) mal3.push(a + ' liste ' + x.ref + ' : verset différent');
      }
      const reps = g.quiz.map(z => net(z.rep).toLowerCase());
      if (g.quiz.length !== 3 || new Set(reps).size !== 3 || new Set(g.quiz.map(z => net(z.q))).size !== 3) mal4.push(a + ' ' + JSON.stringify(g.quiz.map(z => z.rep)));
      const internes = g.liens.filter(h => !/^(https?:|mailto:|tel:|#)/.test(h)).map(h => { const r = path.posix.normalize(path.posix.join(a, h)); return r === '.' ? '' : r; });
      const morts = internes.filter(r => !existe(r));
      const autres = g.liste.map(x => path.posix.normalize(path.posix.join(a, x.href)));
      const versQuiz = g.versQuiz.map(h => path.posix.normalize(path.posix.join(a, h)));
      const livre = versQuiz.find(r => /^quiz-biblique\/[^/]+\/$/.test(r));
      if (livre) (parLivre[livre] = parLivre[livre] || []).push(a);
      const menu = g.menu.find(m => net(m.t) === 'Questions bibliques');
      if (morts.length || autres.length !== 5 || !autres.every(r => qPages.includes(r) && r !== a) || !versQuiz.includes('questions/')
          || !versQuiz.some(r => /^quiz-biblique\//.test(r)) || !menu || menu.cur !== 'page')
        mal5.push(a + ' ' + JSON.stringify({ morts: morts.slice(0, 3), autres: autres.length, versQuiz, menu }));
    }
    dit('2. chaque page : la question en titre (h1, onglet de 60 signes au plus, description de 155 au plus), la réponse en premier ; FAQPage et fil d\'Ariane lisibles ; indexable',
      mal2.length === 0, mal2.slice(0, 3).join(' | '));
    dit('3. les versets cités sont mot pour mot ceux du texte (Louis Segond 1910), sous leur juste référence ; une liste cite le verset de chaque élément',
      mal3.length === 0 && nbVersets >= 50 && nbDix >= 20, nbVersets + ' passages, ' + nbDix + ' éléments de liste' + (mal3.length ? ' — ' + mal3.slice(0, 3).join(' | ') : ''));

    /* 4. le petit quiz joué, sur la page de Noé */
    await p.goto(BASE + 'questions/a-quel-age-est-mort-noe/');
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

    /* 5. les livres montrent leurs questions ; la page du jeu mène au sommaire */
    const malLivres = [];
    for (const livre in parLivre) {
      const g = await lire(livre);
      const vers = g.liste.map(x => path.posix.normalize(path.posix.join(livre, x.href))).sort();
      if (JSON.stringify(vers) !== JSON.stringify(parLivre[livre].sort())) malLivres.push(livre + ' ' + JSON.stringify(vers));
    }
    const brut = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
    const liensJeu = (((brut.match(/<nav id="liens-site"[^>]*>([\s\S]*?)<\/nav>/) || [])[1] || '').match(/href="([^"]+)"/g) || []).map(h => h.slice(6, -1));
    dit('5. les liens : le quiz du livre, cinq autres questions, le sommaire, tous vivants ; chaque livre montre toutes ses questions ; la page du jeu mène au sommaire ; le menu a sa rubrique, allumée',
      mal5.length === 0 && malLivres.length === 0 && Object.keys(parLivre).length >= 12 && liensJeu.includes('questions/'),
      Object.keys(parLivre).length + ' livres · ' + [...mal5.slice(0, 2), ...malLivres.slice(0, 2)].join(' | ') + ' · jeu : ' + liensJeu.join(','));

    /* ---------- 7. sur un téléphone ---------- */
    const larges = [], bords = [];
    for (const a of ['questions/', 'questions/a-quel-age-est-mort-noe/', 'questions/quelles-sont-les-dix-plaies-d-egypte/', 'questions/quels-sont-les-dix-commandements/', 'quiz-biblique/genese/']) {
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
    dit('7. sur un téléphone, rien ne dépasse en largeur, aucune bordure', larges.length === 0 && bords.length === 0, [...larges, ...bords.slice(0, 4)].join(' | '));
    await ctx.close();

    /* ---------- 6. dans le jeu ---------- */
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
    await j.evaluate(() => allerSite(1));
    await j.waitForTimeout(300); await charge(); await j.waitForTimeout(1000);
    const e1 = await etat();
    const touche = await j.evaluate(() => { const f = [...document.querySelectorAll('#siteVeil .site-cadre')].pop();
      const a = f.contentDocument.querySelector('.q-liste a[href*="noe"]') || f.contentDocument.querySelector('.q-liste a'); if (!a) return null; a.click(); return a.getAttribute('href'); });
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
    await k.evaluate(() => ouvrirSite('questions/'));
    await k.waitForTimeout(1500);
    const en = await k.evaluate(() => { const v = document.getElementById('siteVeil'); const o = v && v.querySelector('.so-onglet.actif');
      return { onglet: o ? o.textContent.trim() : '', titre: v ? (v.querySelector('.page-tete .st-mot') || {}).textContent : '' }; });
    await ctx3.close();
    dit('6. dans le jeu : « Questions bibliques », deuxième des sept onglets, ouvre le sommaire ; une question touchée arrive ; la flèche ramène au sommaire ; en anglais, « Bible questions »',
      !e1.ferme && e1.onglets.length === 7 && e1.onglets[1] === 'Questions bibliques' && /\/questions\/$/.test(e1.ici) && e1.onglet === 'Questions bibliques' && e1.titre === 'Questions bibliques'
      && !!touche && !e2.ferme && /\/questions\/[^/]+\/$/.test(e2.ici) && e2.onglet === 'Questions bibliques'
      && !e3.ferme && /\/questions\/$/.test(e3.ici) && en.onglet === '' && en.titre === 'Bible questions',
      JSON.stringify({ e1, touche, e2: e2.ici, e3: e3.ici, en }));
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('8. aucune erreur', errs.length === 0, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — une page par question, la réponse d\'abord, les versets mot pour mot, le jeu à côté');
  process.exit(ko ? 1 : 0);
})();
