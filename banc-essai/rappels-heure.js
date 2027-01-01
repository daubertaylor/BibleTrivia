/* ====== BANC « LA PRIÈRE, À L'HEURE CHOISIE » (v326, v391) ======
   « Dans les réglages, un bouton qui rappelle de prier à une certaine heure
     de la journée, et la lecture aussi. » (v326) — puis : « vérifie s'il est
     bien de retirer le mode lecture et de laisser juste le mode prière »
   (v391 : la lecture est retirée, voir LE RAPPEL DE LECTURE EST RETIRÉ).
   Une rangée sous « Rappels », dans le jeu INSTALLÉ : Prière — son heure (le
   vrai sélecteur du téléphone) et son interrupteur. Le banc joue un joueur,
   jeu installé, notifications accordées, et lit ce qui part vers le serveur
   (la fonction push_enregistrer) :
     1. la rangée de la prière est là, éteinte, à 7 h, avec sa bougie pleine
        (ICONS.priere) ; celle de la lecture n'y est plus ;
     2. allumer la prière : abonnement, puis p_priere = l'heure en minutes,
        p_lecture = -1, p_jeu = false (les rappels du jeu restent éteints) ;
     3. changer l'heure : le serveur l'apprend tout de suite ;
     4. (v391) un joueur qui avait allumé la lecture ET la prière : au
        lancement, la lecture s'éteint, le serveur l'apprend (-1), la prière
        reste, l'abonnement aussi ;
     5. le miroir du service worker porte l'heure de la prière, la lecture
        éteinte, et la langue ;
     6. (v391) un joueur qui n'avait QUE la lecture : au lancement, le
        téléphone se désinscrit et le serveur l'oublie ;
     7. éteindre la prière, dernier rappel allumé : désinscription ;
     8. rappels du jeu + prière, puis rappels du jeu éteints : p_jeu = false,
        l'abonnement reste ;
     9. un serveur d'avant la v326 : « Pas encore disponible », et
        l'interrupteur revient à l'arrêt — on ne promet pas un rappel que le
        serveur ne gardera pas ;
    10. sur le plus petit écran, la rangée tient : l'heure et l'interrupteur
        dans la carte, le nom entier ;
    11. (v424) « Sur Android, l'horloge de la prière bugue en se fermant » :
        toucher l'heure ouvre l'horloge du téléphone, PAS un clavier. Le
        module du clavier n'y voit plus un champ d'écriture : il n'estime
        aucun clavier (la page ne monte pas, rien ne redescend à la
        fermeture) et ne bascule pas le téléphone dans le mode des
        navigateurs muets (bt_clavier_redim).
   Usage : node banc-essai/rappels-heure.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const CLE = 'BOveRs4clrziwaZmqCy4re5c-vpsPRGRvw0mfUxP5D3u920HJW45-o7V1avGrvsKwFiFj-Jv6WQ-6O8JkXgi21g';
let ko = 0;
const dire = (bon, txt) => { if (!bon) ko++; console.log('  ' + (bon ? 'OK  ' : 'KO  ') + txt); };

async function telephone(nav, opts) {
  opts = opts || {};
  const ctx = await nav.newContext(Object.assign({ viewport: opts.vue || { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' }, opts.ua ? { userAgent: opts.ua } : {}));
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*.html*', async (route) => {
    const rep = await route.fetch(); const corps = await rep.text();
    await route.fulfill({ response: rep, body: /const VAPID_PUBLIC = "[A-Za-z0-9_-]{80,}"/.test(corps) ? corps : corps.replace('const VAPID_PUBLIC = "";', 'const VAPID_PUBLIC = "' + CLE + '";') });
  });
  await p.route('**/supabase-js@2*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.addInitScript(([ancien, avant]) => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    if (avant) localStorage.setItem('bt_settings', JSON.stringify(avant));
    localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_groupes_sonde', JSON.stringify({ installe: false, ouverts: false, version: 1, modo: false, quand: Date.now() }));
    const vraiMM = window.matchMedia ? window.matchMedia.bind(window) : null;
    window.matchMedia = (q) => /display-mode/.test(String(q))
      ? { matches: true, media: q, onchange: null, addEventListener(){}, removeEventListener(){}, addListener(){}, removeListener(){}, dispatchEvent(){ return false; } }
      : (vraiMM ? vraiMM(q) : { matches: false, media: q, addEventListener(){}, removeEventListener(){} });
    window.Notification = function(){};
    window.Notification.permission = avant ? 'granted' : 'default';
    window.Notification.requestPermission = () => { window.Notification.permission = 'granted'; return Promise.resolve('granted'); };
    window.__banc = { rpc: [], table: [], desabonne: 0, abonne: 0 };
    const abo = { endpoint: 'https://exemple.push/appareil-de-taylor-0002',
      toJSON(){ return { endpoint: this.endpoint, keys: { p256dh: 'p', auth: 'a' } }; },
      unsubscribe(){ window.__banc.desabonne++; pose = null; return Promise.resolve(true); } };
    let pose = avant ? abo : null;
    const reg = { pushManager: { getSubscription: () => Promise.resolve(pose), subscribe: () => { window.__banc.abonne++; pose = abo; return Promise.resolve(abo); } }, update(){} };
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: () => Promise.resolve(reg),
      getRegistration: () => Promise.resolve(reg), addEventListener(){}, controller: null } });
    window.supabase = { createClient(){
      const table = (nom) => ({
        upsert(l){ window.__banc.table.push({ op: 'upsert', nom, l }); return Promise.resolve({ error: null }); },
        update(l){ window.__banc.table.push({ op: 'update', nom, l }); return { eq(){ return Promise.resolve({ error: null }); } }; },
        delete(){ window.__banc.table.push({ op: 'delete', nom }); return { eq(){ return Promise.resolve({ error: null }); } }; },
        select(){ const q = { eq: () => q, gte: () => q, then: (r) => Promise.resolve({ data: [], error: null }).then(r) }; return q; },
        insert(){ return Promise.resolve({ error: null }); },
      });
      return { from: table,
        rpc(nom, corps){
          window.__banc.rpc.push({ nom, corps: JSON.parse(JSON.stringify(corps || {})) });
          /* la fonction d'avant la v326 : PostgREST refuse les paramètres qu'elle ne connaît pas */
          if (ancien && nom === 'push_enregistrer' && corps && 'p_jeu' in corps) return Promise.resolve({ data: null, error: { code: 'PGRST202', message: 'Could not find the function' } });
          return Promise.resolve({ data: null, error: null });
        },
        channel(){ const a = { on: () => a, subscribe(){ return a; }, track(){ return Promise.resolve('ok'); }, untrack(){ return Promise.resolve('ok'); },
          send(){ return Promise.resolve('ok'); }, presenceState(){ return {}; }, unsubscribe(){ return Promise.resolve('ok'); } }; return a; },
        removeChannel(){ return Promise.resolve('ok'); } };
    } };
  }, [!!opts.ancien, opts.avant || null]);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.waitForTimeout(opts.attente || 500);
  await p.evaluate(() => openSettings());
  await p.waitForTimeout(800);
  return { ctx, p, errs };
}
const dernierEnvoi = (p) => p.evaluate(() => { const l = window.__banc.rpc.filter(x => x.nom === 'push_enregistrer'); return l.length ? l[l.length - 1].corps : null; });
const toucher = async (p, sel) => { await p.evaluate((s) => document.querySelector(s).click(), sel); await p.waitForTimeout(700); };
const regler = async (p, sel, v) => { await p.evaluate(([s, v]) => { const i = document.querySelector(s); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]); await p.waitForTimeout(600); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });

  /* ---- 1 à 7 ---- */
  let { ctx, p, errs } = await telephone(nav);
  const r1 = await p.evaluate(() => ({
    priere: !!document.getElementById('rowPriere'), lecture: !!document.getElementById('rowLecture'),
    heure: document.getElementById('hPriere') && document.getElementById('hPriere').value,
    allume: !!(document.getElementById('swPriere') && document.getElementById('swPriere').classList.contains('on')),
    noms: [...document.querySelectorAll('.rh-row .set-txt b')].map(b => b.textContent),
    /* (v432) La bougie pleine, comme toutes les icônes de rangée (plein("priere")), comparée telle que le
       navigateur l'écrit, pas telle que la source la tape. Elle remplace le
       logo plein des groupes (« Bougie »), qui avait lui-même remplacé, par
       erreur, la note de musique. */
    bougie: (() => { const d = document.createElement('span'); d.innerHTML = plein('priere'); const ico = document.querySelector('#rowPriere .set-ico'); return !!ico && ico.innerHTML === d.innerHTML; })(),
  }));
  dire(r1.priere && !r1.lecture && r1.noms.length === 1, '1. une seule rangée, la prière (la lecture est retirée) : ' + r1.noms.join(', '));
  dire(r1.bougie, '   la prière a la bougie pleine');
  dire(r1.heure === '07:00' && !r1.allume, '   éteinte, à son heure par défaut ' + r1.heure);

  await toucher(p, '#swPriere');
  let c = await dernierEnvoi(p);
  const ab = await p.evaluate(() => window.__banc.abonne);
  dire(!!c && c.p_priere === 420 && c.p_lecture === -1 && c.p_jeu === false && c.p_abonnement && c.p_abonnement.endpoint,
    '2. prière allumée : abonné (' + ab + '), p_priere ' + (c && c.p_priere) + ', p_lecture ' + (c && c.p_lecture) + ', p_jeu ' + (c && c.p_jeu));
  dire(await p.evaluate(() => settings.priere === true && document.getElementById('swPriere').classList.contains('on') && document.getElementById('rowPriere').classList.contains('on')),
    '   l\'interrupteur et la rangée sont allumés, le réglage gardé');

  await regler(p, '#hPriere', '06:45');
  c = await dernierEnvoi(p);
  /* Le sous-titre suit : « Chaque jour à 06:45 », au format du téléphone. */
  const lu = await p.evaluate(() => document.querySelector('#rowPriere .rh-val').textContent);
  dire(!!c && c.p_priere === 405 && (await p.evaluate(() => settings.priereH)) === '06:45' && /06:45/.test(lu),
    '3. l\'heure passe à 6 h 45 : p_priere ' + (c && c.p_priere) + ', le sous-titre dit « ' + lu + ' »');

  const miroirDe = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('bibletrivia', 1);
    r.onsuccess = () => { try { const g = r.result.transaction('etat').objectStore('etat').get('serie'); g.onsuccess = () => res(g.result || null); g.onerror = () => res(null); } catch (e) { res(null); } };
    r.onerror = () => res(null); }));

  await toucher(p, '#swPriere');
  let b = await p.evaluate(() => ({ desabonne: window.__banc.desabonne, oublie: window.__banc.rpc.some(x => x.nom === 'push_oublier') }));
  dire(b.desabonne === 1 && b.oublie, '7. prière éteinte, plus aucun rappel : désinscrit (' + b.desabonne + '), le serveur l\'oublie');

  /* ---- 8 : rappels du jeu + prière, puis rappels du jeu éteints ---- */
  await p.evaluate(() => setNotif(true)); await p.waitForTimeout(700);
  await toucher(p, '#swPriere');
  const avant8 = await p.evaluate(() => window.__banc.desabonne);
  await p.evaluate(() => setNotif(false)); await p.waitForTimeout(800);
  c = await dernierEnvoi(p);
  b = await p.evaluate(() => ({ desabonne: window.__banc.desabonne }));
  dire(!!c && c.p_jeu === false && c.p_priere === 405 && b.desabonne === avant8, '8. rappels du jeu éteints, prière allumée : p_jeu ' + (c && c.p_jeu) + ', p_priere ' + (c && c.p_priere) + ', abonnement gardé');
  dire(!errs.length, '   aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''));
  await ctx.close();

  /* ---- 4, 5 : (v391) la lecture d'avant s'éteint au lancement, la prière reste ---- */
  ({ ctx, p, errs } = await telephone(nav, { attente: 2600, avant: { sfx: false, music: false, notif: false, priere: true, priereH: '06:45', lecture: true, lectureH: '21:00' } }));
  c = await dernierEnvoi(p);
  b = await p.evaluate(() => ({ lecture: settings.lecture, priere: settings.priere, heure: settings.lectureH, desabonne: window.__banc.desabonne, oublie: window.__banc.rpc.some(x => x.nom === 'push_oublier'),
    rangee: !!document.getElementById('rowLecture'), allumee: !!(document.getElementById('swPriere') && document.getElementById('swPriere').classList.contains('on')) }));
  dire(!!c && c.p_lecture === -1 && c.p_priere === 405 && b.lecture === false && b.priere === true && !b.desabonne && !b.oublie && !b.rangee && b.allumee,
    '4. la lecture et la prière allumées d\'avant : au lancement, p_lecture ' + (c && c.p_lecture) + ', p_priere ' + (c && c.p_priere) + ', la prière reste allumée, l\'abonnement aussi (l\'heure de la lecture gardée : ' + b.heure + ')');
  const miroir = await miroirDe(p);
  dire(!!miroir && miroir.priere === 405 && miroir.lecture === -1 && miroir.langue === 'fr' && miroir.actif === false,
    '5. le miroir du service worker : ' + JSON.stringify(miroir && { priere: miroir.priere, lecture: miroir.lecture, langue: miroir.langue, actif: miroir.actif }));
  dire(!errs.length, '   aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''));
  await ctx.close();

  /* ---- 6 : (v391) la lecture seule : le téléphone se désinscrit au lancement ---- */
  ({ ctx, p, errs } = await telephone(nav, { attente: 2600, avant: { sfx: false, music: false, notif: false, priere: false, lecture: true, lectureH: '21:00' } }));
  b = await p.evaluate(() => ({ lecture: settings.lecture, desabonne: window.__banc.desabonne, oublie: window.__banc.rpc.some(x => x.nom === 'push_oublier') }));
  dire(b.lecture === false && b.desabonne === 1 && b.oublie, '6. la lecture seule, d\'avant : au lancement, le téléphone se désinscrit (' + b.desabonne + ') et le serveur l\'oublie');
  dire(!errs.length, '   aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 2).join(' | ') : ''));
  await ctx.close();

  /* ---- 9 : un serveur d'avant la v326 ---- */
  ({ ctx, p, errs } = await telephone(nav, { ancien: true }));
  await p.evaluate(() => { window.__toasts = []; const vrai = window.showMiniToast; window.showMiniToast = (t) => { window.__toasts.push(t); try { vrai(t); } catch (e) {} }; });
  await toucher(p, '#swPriere'); await p.waitForTimeout(500);
  const r9 = await p.evaluate(() => ({ on: settings.priere, sw: document.getElementById('swPriere').classList.contains('on'), toasts: window.__toasts }));
  dire(!r9.on && !r9.sw && r9.toasts.some(t => /Pas encore disponible/.test(t)), '9. serveur d\'avant la v326 : « ' + (r9.toasts[0] || 'rien') + ' », interrupteur revenu à l\'arrêt');
  await ctx.close();

  /* ---- 10 : le plus petit écran ---- */
  ({ ctx, p, errs } = await telephone(nav, { vue: { width: 320, height: 640 } }));
  await toucher(p, '#swPriere');
  const r10 = await p.evaluate(() => [...document.querySelectorAll('.rh-row')].map(r => {
    const rr = r.getBoundingClientRect(), h = r.querySelector('.rh-heure').getBoundingClientRect(), s = r.querySelector('.switch').getBoundingClientRect(), b = r.querySelector('.set-txt b');
    const v = r.querySelector('.rh-val').getBoundingClientRect(), sous = r.querySelector('.set-txt small').getBoundingClientRect();
    /* Le sélecteur d'heure (invisible) couvre le nom ET l'heure affichée :
       toucher l'une ou l'autre l'ouvre ; il ne mord pas sur l'interrupteur. */
    const centre = (x) => { const q = x.getBoundingClientRect(); return document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); };
    const champ = r.querySelector('.rh-heure');
    /* … et c'est bien LUI que le doigt touche, au-dessus du nom comme de l'heure. */
    const couvre = v.left >= h.left - 0.5 && v.right <= h.right + 0.5 && v.top >= h.top - 0.5 && v.bottom <= h.bottom + 0.5
      && centre(b) === champ && centre(r.querySelector('.rh-val')) === champ;
    return { dedans: h.left >= rr.left - 0.5 && s.right <= rr.right + 0.5 && h.right <= s.left && v.right <= s.left, entier: b.scrollWidth <= b.clientWidth + 1,
             couvre, cible: Math.round(h.height), uneLigne: sous.height < 30, nom: b.textContent, h: Math.round(rr.height) };
  }));
  dire(r10.length === 1 && r10.every(x => x.dedans && x.entier && x.couvre && x.cible >= 36 && x.uneLigne), '10. sur 320 px, les rangées tiennent : ' + r10.map(x => x.nom + ' (' + x.h + ' px, cible ' + x.cible + ' px'
    + (x.entier ? '' : ', nom coupé') + (x.dedans ? '' : ', déborde') + (x.couvre ? '' : ', heure hors de la cible') + (x.uneLigne ? '' : ', sous-titre sur deux lignes') + ')').join(', '));
  if (process.env.CAPTURE) await p.locator('#rowPriere').screenshot({ path: process.env.CAPTURE });
  await ctx.close();

  /* ---- 11 : Android, l'horloge n'est pas un clavier ---- */
  const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
  ({ ctx, p, errs } = await telephone(nav, { ua: ANDROID, vue: { width: 412, height: 915 } }));
  await p.evaluate(() => { window.__kbVu = false; new MutationObserver(() => { if (document.documentElement.classList.contains('kb')) window.__kbVu = true; })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); document.getElementById('hPriere').scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(300);
  const ph = await p.evaluate(() => { const b = document.getElementById('hPriere').getBoundingClientRect(); return { x: b.x + 24, y: b.y + b.height / 2 }; });
  const bas0 = await p.evaluate(() => Math.round(document.querySelector('.sheet-veil .settings-sheet').getBoundingClientRect().bottom));
  await p.touchscreen.tap(ph.x, ph.y);
  await p.evaluate(() => document.getElementById('hPriere').focus());   // l'horloge du téléphone est ouverte : le champ garde le foyer
  await p.waitForTimeout(1500);
  const r11 = await p.evaluate(() => ({ foyer: document.activeElement && document.activeElement.id, redim: localStorage.getItem('bt_clavier_redim'),
    kb: window.__kbVu || document.documentElement.classList.contains('kb'), bas: Math.round(document.querySelector('.sheet-veil .settings-sheet').getBoundingClientRect().bottom) }));
  dire(r11.foyer === 'hPriere' && r11.redim === null && !r11.kb && r11.bas === bas0,
    '11. Android : toucher l\'heure n\'estime aucun clavier ni ne change de mode (foyer ' + r11.foyer + ', mémoire ' + r11.redim + ', clavier ' + (r11.kb ? 'supposé !' : 'aucun') + ', bas ' + bas0 + ' → ' + r11.bas + ')');
  dire(!errs.length, '12. aucune erreur' + (errs.length ? ' (' + errs[0] + ')' : ''));
  await ctx.close();
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la prière sonne à l\'heure choisie, la lecture d\'avant s\'éteint proprement, et rien ne promet ce que le serveur ne tiendra pas');
  process.exit(ko ? 1 : 0);
})();
