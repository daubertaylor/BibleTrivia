/* ====== BANC « LE PARCOURS A LA TAILLE DE LA BIBLE, ET PERSONNE N'Y PERD » (v455) ======
   « Agrandir le parcours… Je voudrais vraiment donner une impression de
     longueur, comme la Bible en fait, avec une véritable cohérence. »
   « Je veux que tu fasses attention de ne jamais restaurer à 0 la
     progression des joueurs, jamais. » (Taylor)
   Le Parcours passe de 54 à 95 unités, et leur rang change. Sur un iPhone :
     1. un joueur qui avait TOUT fini garde ses 270 leçons, ses 96 jeux, ses
        quêtes et ses coffres ; aucune de ses pierres ne se ferme ; il
        retrouve du chemin, et il est ouvert ;
     2. un joueur au milieu de l'Ancien Testament (étape gardée « 1 ») reprend
        exactement à sa pierre ; les unités arrivées derrière lui sont
        ouvertes, et les suivantes, non ;
     3. l'étape gardée « 2 » mène au Nouveau Testament, là où il en était ;
        « 0 », aux grands récits ; sans étape gardée, à sa pierre à faire ;
     4. une leçon en cours, gardée par la version d'avant (un rang, pas de
        nom), rouvre la même unité ; celle d'aujourd'hui aussi ;
     5. une leçon n'a jamais deux fois la même question, et toutes sont de
        son livre, dans les 445 leçons ;
     6. une unité courte tient sur le chemin : ses leçons, son jeu, ses deux
        quêtes et son coffre ;
     7. « Ton parcours » : les dix étapes, sous Ancien et Nouveau Testament ;
     8. aucune erreur.
   Usage : node banc-essai/parcours-bible.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.env.URL_ESSAI || process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail && !bon ? '  (' + String(detail).slice(0, 700) + ')' : '')); if (!bon) ko++; };
/* Les unités de la v454, dans leur ordre : ce que les mémoires des joueurs contiennent. */
const RECITS = ['genese','exode','terre','rois','exil','sagesse','grands','petits','jesus','eglise','paul','fin'];
const AT = ['origines','abraham','jacob','joseph','moise','sinai','desert','conquete','juges','samuel','jeunedavid','roidavid','salomon','elie','elisee','chute','esther','psaumes','proverbes','esaie','daniel','osee','malachie'];
const NT = ['mt-sermon','mt-signes','mt-passion','marc','lc-enfance','lc-routes','lc-croix','jn-signes','jn-nuit','ac-pentecote','ac-saul','ac-voyages','romains','corinthe','captivite','pasteurs','hebreux','pierre','apocalypse'];
const J = '2026-11-02';
const toutes = (ids, jeux) => { const f = {}; ids.forEach(id => { for (let l = 1; l <= 5; l++) f[id + ':' + l] = J; for (let g = 1; g <= jeux; g++) f[id + ':j' + g] = J; }); return f; };
const finis = Object.assign(toutes(RECITS, 1), toutes(AT, 2), toutes(NT, 2));
const coffres = (() => { const g = {}; [...RECITS, ...AT, ...NT].forEach(id => { g['quete:' + id + ':eclair'] = { n: 20, le: J }; g['quete:' + id + ':parfait'] = { n: 30, le: J }; g['coffre:' + id] = { n: 50, le: J }; }); return g; })();

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ouvrir = async (memoire) => {
    const ctx = await nav.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript((m) => { if (sessionStorage.getItem('__pose')) return; sessionStorage.setItem('__pose', '1');
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
      Object.keys(m).forEach(k => localStorage.setItem(k, typeof m[k] === 'string' ? m[k] : JSON.stringify(m[k]))); }, memoire);
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && typeof sequenceParcours === 'function'; } catch (e) { return false; } }, null, { timeout: 20000 });
    await p.evaluate(() => { try { achToastPause = true; } catch (e) {} });
    return { p, ctx };
  };
  const fermees = () => { const p = loadParcours(), out = []; sequenceParcours().S.forEach(s => { if (p.faites[s.cle] && !pierreOuverte(s.u, s, p)) out.push(s.cle); }); return out; };
  const un = async () => {
    const o = await ouvrir({ bt_parcours: { v: 1, faites: finis }, bt_tresor: { v: 1, gains: coffres, depenses: {} }, bt_etape: '2' }), p = o.p;
    const r = await p.evaluate((fermeesSrc) => {
      const pr = loadParcours(), t = loadTresor(), cles = new Set(sequenceParcours().S.map(s => s.cle));
      const q = PARCOURS.map((U, u) => QUETES.filter((_, qi) => queteReussie(u, qi, t)).length).reduce((a, b) => a + b, 0);
      const trous = ETAPES.map((E, e) => { const x = positionDansEtape(pr, e); return x ? PARCOURS[x.u].id + (x.jeu ? ':j' + (x.g + 1) : ':' + (x.l + 1)) : null; });
      const ouverts = ETAPES.every((E, e) => { const x = positionDansEtape(pr, e); return !x || x.jeu || leconOuverte(x.u, x.l, pr); });
      return { lecons: [...CLES_LECONS].filter(c => pr.faites[c]).length, gardees: Object.keys(pr.faites).length, chemin: Object.keys(pr.faites).filter(c => !cles.has(c)), fermees: (0, eval)('(' + fermeesSrc + ')')(), q, gains: Object.keys(t.gains).length, trous, ouverts, fini: parcoursFini(pr) };
    }, fermees.toString());
    /* L'écran : l'étape où il est, sans erreur, et du chemin à faire. */
    await p.evaluate(() => allerOnglet('parcours')); await p.waitForTimeout(1300);
    const e = await p.evaluate(() => ({ courante: !!document.querySelector('.ch-noeud.courante, .ch-jeu.courante'), faites: loadParcours().faites ? Object.keys(loadParcours().faites).length : 0 }));
    await o.ctx.close();
    dit('1. un joueur qui avait tout fini : 270 leçons, tous ses jeux, ses 108 quêtes et ses coffres gardés ; rien ne se ferme, et du chemin l\'attend, ouvert',
      r.lecons === 270 && r.gardees === Object.keys(finis).length && e.faites === r.gardees && r.fermees.length === 0 && r.q === 108 && r.gains === 162 && r.ouverts && !r.fini && e.courante
      && r.trous[0] === null && r.trous[1] === 'deuteronome:1' && r.trous[2] === 'ruth:1' && r.trous[6] === null && r.chemin.length === 0, JSON.stringify({ r, e }));
  };
  const deux = async () => {
    const faites = Object.assign(toutes(RECITS, 1), toutes(AT.slice(0, 13), 2), { 'elie:1': J, 'elie:2': J, 'elie:j1': J });
    const o = await ouvrir({ bt_parcours: { v: 1, faites }, bt_tresor: { v: 1, gains: {}, depenses: {} }, bt_etape: '1' }), p = o.p;
    const r = await p.evaluate((fermeesSrc) => { const pr = loadParcours(), x = positionParcours(pr), u = (id) => PARCOURS.findIndex(U => U.id === id);
      return { ici: PARCOURS[x.u].id + ':' + (x.l + 1), etape: ETAPES[etapeActive(pr)].id, ruth: leconOuverte(u('ruth'), 0, pr), noe: leconOuverte(u('noe'), 0, pr), elisee: leconOuverte(u('elisee'), 0, pr), fermees: (0, eval)('(' + fermeesSrc + ')')() }; }, fermees.toString());
    await p.evaluate(() => allerOnglet('parcours')); await p.waitForTimeout(1300);
    const e = await p.evaluate(() => { const c = document.querySelector('.ch-noeud.courante'); const r = c && c.getBoundingClientRect(); return { titre: document.querySelector('.ch-titre').textContent, visible: !!r && r.top > 40 && r.bottom < innerHeight - 40, gris: document.querySelectorAll('.ch-unite')[2].querySelectorAll('.ch-pierre[disabled]').length }; });
    await o.ctx.close();
    dit('2. au milieu de l\'Ancien Testament : la même pierre à faire (Élie, leçon 3), à l\'écran ; Noé et Ruth, arrivés derrière, sont ouverts ; Élisée attend',
      r.ici === 'elie:3' && r.etape === 'histoire' && r.ruth && r.noe && !r.elisee && !r.fermees.length && e.titre === 'Les livres historiques' && e.visible && e.gris === 0, JSON.stringify({ r, e }));
  };
  const trois = async () => {
    const o = await ouvrir({ bt_parcours: { v: 1, faites: Object.assign(toutes(RECITS.slice(0, 2), 1), { 'origines:1': J, 'romains:1': J }) }, bt_etape: '2' }), p = o.p;
    const r = await p.evaluate(() => { const lu = (v) => { if (v === null) localStorage.removeItem('bt_etape'); else localStorage.setItem('bt_etape', v); return ETAPES[etapeActive()].id; };
      const out = [lu('2'), lu('1'), lu('0'), lu(null)]; localStorage.setItem('bt_parcours', '{"v":1,"faites":{}}'); out.push(lu('2'), lu('1'), lu('n importe quoi')); choisirEtape(4); out.push(localStorage.getItem('bt_etape'), ETAPES[etapeActive()].id); return out; });
    await o.ctx.close();
    dit('3. l\'étape gardée par la version d\'avant mène au bon endroit ; celle d\'aujourd\'hui se garde par son nom', r.join() === 'paul,loi,recits,paul,evangiles,loi,recits,grands,grands', r.join());
  };
  const quatre = async () => {
    const o = await ouvrir({ bt_parcours: { v: 1, faites: Object.assign(toutes(RECITS, 1), toutes(AT.slice(0, 13), 2)) } }), p = o.p;
    const r = await p.evaluate(async () => {
      const out = [];
      const u0 = PARCOURS.findIndex(U => U.id === 'elie');
      commencerLecon(u0, 0); await new Promise(r => setTimeout(r, 700));
      saveState();
      const snap = JSON.parse(localStorage.getItem('bt_game')); out.push(snap.lecon.id);
      const relu = (L) => { const s = Object.assign({}, snap, { lecon: L }); localStorage.setItem('bt_game', JSON.stringify(s)); const x = loadSavedGame(); return x ? PARCOURS[x.lecon.u].id + ':' + (x.lecon.l + 1) : null; };
      const vieux = Object.assign({}, snap.lecon); delete vieux.id;
      out.push(relu(snap.lecon), relu(Object.assign({}, vieux, { u: 12 + 13 })), relu(Object.assign({}, vieux, { u: 3 })), relu(Object.assign({}, vieux, { u: 12 + 23 + 18 })), relu(Object.assign({}, vieux, { u: 999 })));
      return out;
    });
    await o.ctx.close();
    dit('4. une leçon en cours rouvre la même unité, gardée par la version d\'avant ou par celle-ci ; un rang inconnu n\'ouvre rien', r.join() === 'elie,elie:1,elie:1,rois:1,apocalypse:1,', r.join());
  };
  const cinq = async () => {
    const o = await ouvrir({}), p = o.p;
    const r = await p.evaluate(() => { const f = []; let n = 0; PARCOURS.forEach((U, u) => { for (let l = 0; l < nbLecons(u); l++) { n++; const Q = questionsDeLecon(u, l), k = new Set(Q.map(qKey)); if (Q.length !== 6 || k.size !== 6 || !Q.every(q => dansLUnite(U, q))) f.push(U.id + ':' + (l + 1) + ' ' + Q.length + '/' + k.size); } }); return { n, f }; });
    /* 6 : les unités courtes, à l'écran ; 7 : la page des étapes */
    const c = await p.evaluate(async () => {
      const out = [];
      for (const id of ['jonas', 'joel', 'jude', 'philemon']) {
        const u = PARCOURS.findIndex(U => U.id === id), e = etapeDeLUnite(u), n = nbLecons(u);
        etapeVue = e; state.screen = 'chemin'; render(); await new Promise(r => setTimeout(r, 500));
        const x = document.querySelectorAll('.ch-unite')[unitesDeLEtape(e).indexOf(u)];
        x.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 250));
        out.push(id + ' ' + (x.querySelectorAll('.ch-noeud').length === n && x.querySelectorAll('.ch-jeu').length === 1 && x.querySelectorAll('.ch-quete').length === 2 && x.querySelectorAll('.ch-coffre-btn').length === 1) + ' ' + [n, x.querySelectorAll('.ch-noeud').length, x.querySelectorAll('.ch-jeu').length, x.querySelectorAll('.ch-quete').length, x.querySelectorAll('.ch-coffre-btn').length].join('/'));
      }
      return out;
    });
    await p.evaluate(() => ouvrirEtapes()); await p.waitForTimeout(900);
    const e = await p.evaluate(() => ({ parties: [...document.querySelectorAll('#etapesVeil .et-partie')].map(x => x.textContent.trim()), ordre: [...document.querySelectorAll('#etapesVeil .et-partie, #etapesVeil .et-ligne')].map(x => x.classList.contains('et-partie') ? 'T' : '.').join(''), sort: [...document.querySelectorAll('#etapesVeil .et-ligne')].some(x => x.getBoundingClientRect().right > innerWidth || x.scrollWidth > x.clientWidth + 1) }));
    await o.ctx.close();
    dit('5. les 445 leçons : six questions de leur livre, jamais deux fois la même', r.n === 445 && !r.f.length, JSON.stringify(r));
    dit('6. une unité courte tient sur le chemin : ses leçons, son jeu, ses deux quêtes, son coffre', c.every(x => / true /.test(x)), c.join(' | '));
    dit('7. « Ton parcours » : dix étapes, sous « Ancien Testament » et « Nouveau Testament »', e.parties.join() === 'Ancien Testament,Nouveau Testament' && e.ordre === '.T.....T....' && !e.sort, JSON.stringify(e));
  };
  try { await Promise.all([un(), deux(), trois()]); await Promise.all([quatre(), cinq()]); } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + (e.stack || e.message).slice(0, 400)); }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la Bible entière sur le chemin, et personne n\'y perd rien');
  process.exit(ko ? 1 : 0);
})();
