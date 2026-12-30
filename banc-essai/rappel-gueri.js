/* ====== BANC « UN RAPPEL QUI NE SONNE PLUS SE RÉPARE SEUL » (v424) ======
   « Le rappel de prière ne fonctionne pas. » Le serveur marchait (tâche des
   cinq minutes, fonction v380, clés VAPID justes) ; c'était le téléphone :
   un abonnement mort sans que le jeu le sache, l'interrupteur resté vert.
   Le banc joue un joueur, jeu installé, notifications accordées, prière
   allumée, et lit ce qui part vers le serveur :
     1. iOS a retiré l'abonnement (getSubscription → null) : au lancement,
        le jeu en refait un, sans rien demander, et l'inscrit avec l'heure de
        la prière — sans « Rappels activés » (le joueur n'a rien touché) ;
     2. un abonnement que ce téléphone avait inscrit, mais que le serveur a
        effacé (service d'envoi : 404/410 → rappels_etat dit inscrit: false) :
        il est remplacé par un neuf, et c'est le neuf qui est inscrit ;
     3. un abonnement que le serveur connaît : on le garde, rien n'est refait ;
     4. un abonnement jamais noté ici (téléphone d'avant la v424) : pas de
        question au serveur, il est inscrit comme avant, et noté ;
     5. un navigateur qui exige un geste pour s'abonner : rien ne casse, et
        au premier toucher du joueur l'abonnement est refait et inscrit ;
     6. aucun rappel allumé : rien ne s'abonne ;
     7. éteindre la prière, dernier rappel : la marque est effacée ;
     8. aucune erreur.
   Usage : node banc-essai/rappel-gueri.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const CLE = 'BOveRs4clrziwaZmqCy4re5c-vpsPRGRvw0mfUxP5D3u920HJW45-o7V1avGrvsKwFiFj-Jv6WQ-6O8JkXgi21g';
let ko = 0;
const dire = (bon, txt) => { if (!bon) ko++; console.log('  ' + (bon ? 'OK  ' : 'KO  ') + txt); };
const ANCIEN = 'https://exemple.push/appareil-de-taylor-ancien-0001';
const marque = (ep) => ep.slice(-24);

async function telephone(nav, o) {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  p._essais = 0;
  await p.route('**/functions/v1/rappels*', (r) => { p._essais++; return r.fulfill({ status: 200, contentType: 'application/json', body: '{"envoye":true}' }); });
  await p.route('**/*.html*', async (route) => {
    const rep = await route.fetch(); const corps = await rep.text();
    await route.fulfill({ response: rep, body: /const VAPID_PUBLIC = "[A-Za-z0-9_-]{80,}"/.test(corps) ? corps : corps.replace('const VAPID_PUBLIC = "";', 'const VAPID_PUBLIC = "' + CLE + '";') });
  });
  await p.route('**/supabase-js@2*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.addInitScript((o) => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    localStorage.setItem('bt_settings', JSON.stringify({ notif: false, priere: !!o.priere, priereH: '07:00' }));
    if (o.marque) localStorage.setItem('bt_rappels_inscrit', o.marque);
    localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_groupes_sonde', JSON.stringify({ installe: false, ouverts: false, version: 1, modo: false, quand: Date.now() }));
    const vraiMM = window.matchMedia ? window.matchMedia.bind(window) : null;
    window.matchMedia = (q) => /display-mode/.test(String(q))
      ? { matches: true, media: q, onchange: null, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}, dispatchEvent(){ return false; } }
      : (vraiMM ? vraiMM(q) : { matches: false, media: q, addEventListener(){}, removeEventListener(){} });
    window.Notification = function(){};
    window.Notification.permission = 'granted';
    window.Notification.requestPermission = () => Promise.resolve('granted');
    window.__banc = { rpc: [], abonne: 0, desabonne: 0, geste: !!o.geste, touche: 0 };
    document.addEventListener('click', (e) => { if (e.isTrusted) window.__banc.touche = Date.now(); }, true);
    let n = 0;
    const fabrique = (ep) => ({ endpoint: ep,
      toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'p', auth: 'a' } }; },
      unsubscribe(){ window.__banc.desabonne++; if (pose === this) pose = null; return Promise.resolve(true); } });
    let pose = o.abonne ? fabrique(o.abonne) : null;
    const reg = { pushManager: {
      getSubscription: () => Promise.resolve(pose),
      subscribe: () => {
        /* Un navigateur qui exige un geste : refusé hors d'un vrai toucher
           (un clic de confiance, noté juste avant que le jeu l'entende). */
        if (window.__banc.geste && !(Date.now() - window.__banc.touche < 1000)) return Promise.reject(new DOMException('geste requis', 'NotAllowedError'));
        window.__banc.abonne++; pose = fabrique('https://exemple.push/appareil-de-taylor-neuf-' + String(++n).padStart(4, '0'));
        return Promise.resolve(pose);
      } }, update(){} };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: () => Promise.resolve(reg),
      getRegistration: () => Promise.resolve(reg), addEventListener(){}, controller: null } });
    window.supabase = { createClient(){
      const table = () => ({
        upsert(){ return Promise.resolve({ error: null }); },
        update(){ return { eq(){ return Promise.resolve({ error: null }); } }; },
        delete(){ return { eq(){ return Promise.resolve({ error: null }); } }; },
        select(){ const q = { eq: () => q, gte: () => q, in: () => q, order: () => q, limit: () => q, then: (r) => Promise.resolve({ data: [], error: null }).then(r) }; return q; },
        insert(){ return Promise.resolve({ error: null }); },
      });
      return { from: table,
        rpc(nom, corps){
          window.__banc.rpc.push({ nom, corps: JSON.parse(JSON.stringify(corps || {})) });
          if (nom === 'rappels_etat') return Promise.resolve({ data: { inscrit: o.inscrit }, error: null });
          return Promise.resolve({ data: null, error: null });
        },
        channel(){ const a = { on: () => a, subscribe(){ return a; }, track(){ return Promise.resolve('ok'); }, untrack(){ return Promise.resolve('ok'); },
          send(){ return Promise.resolve('ok'); }, presenceState(){ return {}; }, unsubscribe(){ return Promise.resolve('ok'); } }; return a; },
        removeChannel(){ return Promise.resolve('ok'); },
        auth: { getSession: () => Promise.resolve({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) } };
    } };
  }, o);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
  /* Le compte démarre trois secondes après le lancement (compteDemarrer),
     et c'est lui qui fait la première inscription de la journée. */
  await p.waitForTimeout(4500);
  return { ctx, p, errs };
}
const lire = (p) => p.evaluate(() => {
  const ins = window.__banc.rpc.filter(x => x.nom === 'push_enregistrer');
  const der = ins.length ? ins[ins.length - 1].corps : null;
  let m = null; try { m = localStorage.getItem('bt_rappels_inscrit'); } catch (e) {}
  return { abonne: window.__banc.abonne, desabonne: window.__banc.desabonne, etat: window.__banc.rpc.filter(x => x.nom === 'rappels_etat').length,
    n: ins.length, ep: der && der.p_endpoint, priere: der && der.p_priere, marque: m };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    /* 1 */
    let t = await telephone(nav, { priere: true, abonne: null });
    let r = await lire(t.p);
    dire(r.abonne === 1 && r.n >= 1 && /neuf-0001$/.test(r.ep || '') && r.priere === 420,
      '1. abonnement perdu : refait seul (' + r.abonne + '), inscrit avec la prière (' + r.priere + ' min) — ' + r.ep);
    dire(r.marque === marque(r.ep || '') && t.p._essais === 0, '   noté sur ce téléphone, et pas de « Rappels activés » (essais : ' + t.p._essais + ')');
    errs.push(...t.errs); await t.ctx.close();

    /* 2 */
    t = await telephone(nav, { priere: true, abonne: ANCIEN, marque: marque(ANCIEN), inscrit: false });
    r = await lire(t.p);
    dire(r.etat === 1 && r.desabonne === 1 && r.abonne === 1 && /neuf-0001$/.test(r.ep || '') && r.marque === marque(r.ep || ''),
      '2. effacé par le serveur : question posée (' + r.etat + '), l\'ancien retiré (' + r.desabonne + '), un neuf inscrit — ' + r.ep);
    const tous = await t.p.evaluate(() => window.__banc.rpc.filter(x => x.nom === 'push_enregistrer').map(x => x.corps.p_endpoint));
    dire(!tous.includes('https://exemple.push/appareil-de-taylor-ancien-0001'), '   l\'adresse morte n\'est plus jamais réinscrite');
    errs.push(...t.errs); await t.ctx.close();

    /* 3 */
    t = await telephone(nav, { priere: true, abonne: ANCIEN, marque: marque(ANCIEN), inscrit: true });
    r = await lire(t.p);
    dire(r.etat === 1 && r.desabonne === 0 && r.abonne === 0 && r.ep === ANCIEN, '3. connu du serveur : gardé tel quel (réinscrit : ' + r.ep + ')');
    errs.push(...t.errs); await t.ctx.close();

    /* 4 */
    t = await telephone(nav, { priere: true, abonne: ANCIEN, marque: null, inscrit: false });
    r = await lire(t.p);
    dire(r.etat === 0 && r.desabonne === 0 && r.abonne === 0 && r.ep === ANCIEN && r.marque === marque(ANCIEN),
      '4. jamais noté ici : pas de question, inscrit comme avant, et noté (' + r.marque + ')');
    errs.push(...t.errs); await t.ctx.close();

    /* 5 */
    t = await telephone(nav, { priere: true, abonne: null, geste: true });
    r = await lire(t.p);
    dire(r.abonne === 0 && r.n === 0, '5. un geste est exigé : rien au lancement, rien de cassé (abonné ' + r.abonne + ', inscriptions ' + r.n + ')');
    await t.p.mouse.click(200, 400);
    await t.p.waitForTimeout(1200);
    r = await lire(t.p);
    dire(r.abonne === 1 && /neuf-0001$/.test(r.ep || '') && r.priere === 420, '   au premier toucher : abonné et inscrit — ' + r.ep);
    errs.push(...t.errs);

    /* 7 (sur le même téléphone) */
    await t.p.evaluate(() => openSettings());
    await t.p.waitForTimeout(900);
    await t.p.evaluate(() => document.getElementById('swPriere').click());
    await t.p.waitForTimeout(900);
    r = await lire(t.p);
    const oublie = await t.p.evaluate(() => window.__banc.rpc.some(x => x.nom === 'push_oublier'));
    dire(oublie && r.marque === null && r.desabonne === 1, '7. prière éteinte, dernier rappel : oublié du serveur, désabonné, marque effacée');
    await t.ctx.close();

    /* 6 */
    t = await telephone(nav, { priere: false, abonne: null });
    r = await lire(t.p);
    dire(r.abonne === 0 && r.n === 0 && r.etat === 0, '6. aucun rappel allumé : rien ne s\'abonne, rien ne part');
    errs.push(...t.errs); await t.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a planté : ' + (e && e.message)); }
  dire(!errs.length, '8. aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' DÉFAUT(S)' : '\n  OK — un rappel qui ne sonne plus se répare seul');
  process.exit(ko ? 1 : 0);
})();
