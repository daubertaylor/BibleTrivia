/* ====== CE QUI VIENT D'UN AUTRE JOUEUR NE PEUT RIEN EXÉCUTER (v445) ======
   Le salon en ligne est un canal ouvert : n'importe quel programme peut y
   écrire. La couleur d'un joueur était collée telle quelle dans la page. Ici,
   un faux serveur joue un tricheur : nom, couleur, identifiant, compte, photo,
   code et scores piégés, par la présence, les battements, les scores, la
   photo ; puis les mêmes pièges dans les groupes (nom, description, message,
   sondage, partie, membre banni).
     1. salon, partie, fin de partie : aucun élément piégé dans la page, rien
        d'exécuté, et le nom s'affiche en toutes lettres ;
     2. un identifiant piégé est ignoré ; un joueur honnête passe toujours ;
     3. les groupes : pareil ;
     4. aucune erreur.
   Usage : node banc-essai/joueurs-hostiles.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
/* Un faux Supabase : il garde les écouteurs, et le banc les appelle. */
const FAUX = `window.supabase = { createClient() { const canal = (nom) => { const c = { nom, e: [], st: {}, on(t, f, h) { c.e.push([t, f.event, h]); return c; }, subscribe(f) { setTimeout(() => f && f('SUBSCRIBED'), 5); return c; }, track() { return Promise.resolve('ok'); }, untrack() { return Promise.resolve(); }, send() { return Promise.resolve('ok'); }, presenceState() { return c.st; }, unsubscribe() {} }; (window.__canaux = window.__canaux || []).push(c); return c; };
  const q = new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : q, apply: () => q });
  return { channel: canal, removeChannel() {}, from: () => q, rpc: () => Promise.resolve({ data: null, error: { message: 'faux' } }), auth: { getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) } }; } };`;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: FAUX })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort()); await ctx.route('**/piege*', r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => { errs.push('boîte ' + d.message()); d.dismiss(); });
  await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
  await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 }); await p.waitForTimeout(600);
  await p.evaluate(() => { window.__P = '"><img src="/piege" class="piege" onerror="window.__xss=(window.__xss||0)+1"><b class=piege>x</b>\');window.__xss=99;(\'';
    window.__bilan = () => ({ pieges: document.querySelectorAll('.piege').length, xss: window.__xss || 0, ecran: state.screen, joueurs: Object.keys(net.joueurs || {}).length, lettres: document.body.textContent.includes('"><img src'), attributs: [...document.querySelectorAll('[onerror]')].length, clics: [...document.querySelectorAll('[onclick]')].filter(x => /__xss/.test(x.getAttribute('onclick'))).length }); });
  const sur = (b) => !b.pieges && !b.xss && !b.attributs && !b.clics;
  /* 1 et 2 */
  const un = await p.evaluate(async () => {
    const P = __P, dors = (ms) => new Promise(f => setTimeout(f, ms)), r = {};
    createRoom('AB12', true); await dors(60); const ch = net.room, tir = (t, ev, x) => ch.e.filter(e => e[0] === t && e[1] === ev).forEach(e => e[2](x));
    ch.st = { bon: [{ id: 'bon', name: 'Sam', color: '#E8574C', arrive: 1 }], h1: [{ id: 'h1', name: P, color: P, compte: P, arrive: 2 }], mauvais: [{ id: P, name: 'x', color: '#fff', arrive: 3 }] };
    tir('presence', 'sync'); await dors(700); state.screen = 'online-room'; render(); await dors(500); r.salon = __bilan(); r.qui = Object.keys(net.joueurs).sort().join();
    tir('broadcast', 'hb', { payload: { id: 'h2', name: P, color: 'red;background-image:url(/piege)' } }); tir('broadcast', 'hb', { payload: { id: P, name: 'x' } });
    tir('broadcast', 'progress', { payload: { id: 'h3', name: P, color: P, score: P, idx: P, done: false } }); tir('broadcast', 'photo', { payload: { id: 'h1', u: 'data:image/png"),url("/piege' } }); tir('broadcast', 'photo', { payload: { id: P, u: 'data:image/png;base64,AAAA' } });
    await dors(300); render(); await dors(300); r.hb = __bilan(); r.qui2 = Object.keys(net.joueurs).sort().join(); r.photo = getComputedStyle(document.documentElement).cssText ? '' : ''; r.ph = [...document.documentElement.style].filter(k => /^--ph\d/.test(k)).map(k => document.documentElement.style.getPropertyValue(k)).join(' ');
    net.deck = seededDeck(12345, '9', null); net.idx = 0; net.myDone = false; net.selected = null; net.revealed = false; net.oppPresent = true; state.screen = 'online-play'; render(); await dors(500); r.jeu = __bilan();
    flammeAFeter = 0; net.myDone = true; net.oppDone = true; state.screen = 'online-end'; render(); await dors(600); r.fin = __bilan();
    return r; });
  dit('1. salon, partie, fin : rien de piégé dans la page, rien d\'exécuté', ['salon', 'hb', 'jeu', 'fin'].every(k => sur(un[k])) && un.salon.lettres && !/piege/.test(un.ph), JSON.stringify(un));
  dit('2. un identifiant piégé est ignoré, les joueurs honnêtes passent', un.qui === 'bon,h1' && un.qui2 === 'bon,h1,h2,h3', un.qui + ' → ' + un.qui2);
  /* 3 */
  const deux = await p.evaluate(async () => {
    const P = __P, dors = (ms) => new Promise(f => setTimeout(f, ms)), r = {}, il = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    net.room = null; net.deck = []; net.joueurs = {}; compte.dispo = true; compte.session = { user: { id: 'moi-0', email: 'j@e.net' } }; compte.etape = 'connecte'; grp.installe = true; grp.ouverts = true; grp.message = ''; grp.etat = { participe: 'ok', moderateur: true, ouverts: true };
    grp.profils = { 'moi-0': { nom: 'Taylor', couleur: '#4C86E8' }, 'u-2': { nom: P, couleur: P } };
    grp.liste = [{ id: 'g-1', nom: P, description: P, teinte: 2, logo: P, ouvert: true, code: 'ABC234', nb_membres: 3, non_lus: 1, dernier_message: il(1), apercu: { id: 9, auteur: 'u-2', genre: 'texte', texte: P, nom: P, le: il(1) } }];
    grp.publics = [{ id: 'g-5', nom: P, description: P, nb_membres: 1, teinte: P, logo: P, membre: false, dernier_message: P }]; grp.membres = { 'g-1': [{ membre: 'moi-0', role: 'proprietaire' }, { membre: 'u-2', role: 'admin' }] };
    const m = (id, genre, texte, donnees) => ({ id, groupe: 'g-1', auteur: 'u-2', genre, texte, donnees, cree_le: il(0.1), masque: false, supprime_le: null });
    grp.fils['g-1'] = { charge: true, tout: true, lu: 0, messages: [m(1, 'texte', P, {}), m(2, 'texte', 'rép', { rep: { id: 1, nom: P, texte: P, auteur: 'u-2' }, r: { id: 1, t: P, n: P } }), m(3, 'sondage', P, { q: P, o: [P, 'b'], n: [1, 0] }), m(4, 'partie', '', { code: P, venus: [{ id: 'u-2', nom: P }], scores: [{ id: 'u-2', nom: P, s: P }] }), m(5, 'resultat', P, { nom: P, pct: P, mode: P, score: P }), m(6, 'verset', P, { ref: P, t: P, texte: P }), m(7, 'systeme', P, { qui: P, nom: P, geste: P }), m(8, P, P, { code: P })] };
    const voir = async (nom, f) => { try { await f(); await dors(450); r[nom] = __bilan(); } catch (e) { r[nom] = Object.assign(__bilan(), { err: e.message.slice(0, 80) }); } };
    await voir('liste', () => { state.screen = 'groupes'; render(); }); await voir('fil', () => { grp.courant = 'g-1'; state.screen = 'groupe'; render(); }); await voir('apercu', () => apercuPublic('g-5'));
    await voir('fiche', () => { document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); ouvrirInfosGroupe(); }); await voir('membre', () => ouvrirMembre('u-2')); await voir('menu', () => { document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); actionsMessage('1'); });
    return r; });
  const mal = Object.entries(deux).filter(([k, b]) => !sur(b));
  dit('3. les groupes : noms, descriptions, messages, sondages, parties piégés ne font que s\'afficher', !mal.length && deux.liste.ecran === 'groupes' && deux.fil.ecran === 'groupe' && deux.fil.lettres, mal.length ? JSON.stringify(mal) : Object.entries(deux).map(([k, b]) => k + (b.err ? ' (' + b.err + ')' : '')).join(' · '));
  await p.waitForTimeout(500); const fin = await p.evaluate(() => window.__xss || 0);
  dit('4. rien ne s\'est exécuté, aucune erreur', !fin && !errs.length, fin + ' ' + errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — un tricheur ne peut rien exécuter chez les autres'); process.exit(ko ? 1 : 0);
})();
