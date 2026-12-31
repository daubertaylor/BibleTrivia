/* ====== BANC « LA MODÉRATION S'OUVRE ENTIÈRE » (v385) ======
   « Pareil pour la partie modération, lorsque je l'ouvre, elle s'affiche
     légèrement après. »
   La file s'ouvrait avec ses cartes (banc-essai/moderation-pleine.js), mais
   le reste de l'écran arrivait après : la carte Rappels montait avec un rond
   et ses lignes tombaient ensuite, une relecture de fond la réécrivait en
   plein glissement, la liste des groupes pouvait se redessiner en route.
   Ce banc joue un modérateur, serveur lent (300 ms par réponse), et filme
   l'écran image par image :
     1. après un passage par les Groupes (où est le bouclier) : l'écran
        s'ouvre aussitôt, sans un rond nulle part, et rien de ce qu'il montre
        ne change pendant qu'il glisse — ni la file, ni les Rappels, ni la
        liste des groupes ;
     2. une vraie nouveauté arrivée en route (un groupe créé) se pose une
        fois l'écran arrivé, d'un coup — elle n'est pas perdue ;
     3. pendant le glissement, le verre des cartes de l'écran qui arrive est
        à leur taille (aucune couche au-delà de 1 024 points) ; posé, il le
        garde (rien n'est recalé à l'arrivée), et prend la grande couche dès
        qu'on le fait défiler ;
     4. au repos, ces deux verres sont la même image, au pixel ;
     5. ouverte à froid (une notification, rien en main) : l'écran attend ce
        qu'il montre (au plus 0,7 s) et s'ouvre sans rond ;
     6. « Actualiser » montre qu'il travaille (bouton grisé), puis les lignes ;
     7. aucune erreur.
   Usage : node banc-essai/moderation-entiere.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 460) + ')' : '')); };

/* Le serveur : 300 ms par réponse. Un modérateur, deux signalements, des
   groupes ; la liste des groupes gagne un groupe à partir de « __plusUn ». */
const SERVEUR = () => {
  const lent = (v) => new Promise(r => setTimeout(() => r(v), 300));
  const maintenant = new Date().toISOString();
  const file = [1, 2].map(i => ({ id: i, raison: 'insulte', le: maintenant, nb: 1, groupe: 'g' + i, groupe_nom: 'Groupe ' + i, cible: 'c' + i, cible_nom: 'Personne ' + i,
    cible_photo_maj: 0, message: 10 + i, texte: 'Un message signalé numéro ' + i + '.', par_nom: 'Kim' }));
  const groupes = (n) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, nom: 'Groupe ' + i, description: '', ouvert: i % 2 === 0, teinte: i % 8, code: 'C' + i,
    nb_membres: 3 + i, dernier_message: maintenant }));
  const requete = (table) => { const q = {}; for (const m of ['select', 'eq', 'is', 'order', 'limit', 'in', 'gte', 'lte', 'neq', 'match', 'or', 'not', 'range', 'filter']) q[m] = () => q;
    const donnees = () => table === 'groupes' ? groupes(window.__plusUn ? 9 : 8) : [];
    q.maybeSingle = () => lent({ data: null, error: null }); q.single = q.maybeSingle;
    q.then = (r, e) => lent({ data: donnees(), error: null }).then(r, e); return q; };
  const canal = () => { const a = { on: () => a, subscribe(){ return a; }, track(){ return Promise.resolve('ok'); }, untrack(){ return Promise.resolve('ok'); },
    send(){ return Promise.resolve('ok'); }, presenceState(){ return {}; }, unsubscribe(){ return Promise.resolve('ok'); } }; return a; };
  net.supa = {
    from: (t) => { const q = requete(t); q.upsert = () => lent({ error: null }); q.insert = () => lent({ error: null }); q.update = () => requete(t); q.delete = () => requete(t); return q; },
    rpc: (nom) => {
      if (nom === 'mon_etat_groupes') return lent({ data: { participe: 'ok', moderateur: true, a_traiter: 2 }, error: null });
      if (nom === 'moderation_ouverte') return lent({ data: file, error: null });
      if (nom === 'rappels_etat') return lent({ data: { abonnes: 3, inscrit: true, cron: true, net: true, tache: { active: true, schedule: '*/5 * * * *' },
        messages_branches: true, lies: 2 }, error: null });
      return lent({ data: [], error: null });
    },
    functions: { invoke: () => lent({ data: { version: 340, vapid: 'ok', pub: VAPID_PUBLIC }, error: null }) },
    channel: canal, removeChannel: () => Promise.resolve('ok'),
    auth: { getSession: () => Promise.resolve({ data: { session: null }, error: null }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe(){} } } }) },
    storage: { from: () => ({ download: () => lent({ data: null, error: { message: 'non' } }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
  };
  compte.dispo = true; compte.session = { user: { id: 'moi-0', email: 'j@e.net' } }; compte.etape = 'connecte';
  grp.installe = true; grp.ouverts = true;
};

/* L'écran de la Modération, image par image : ce qu'il montre, et son verre. */
const FILMER = (duree) => new Promise(res => {
  const t0 = performance.now(), images = [];
  const tic = () => {
    const sc = [...document.querySelectorAll('#app > .screen:not(.screen-exit)')].find(e => e.querySelector('#modListe'));
    if (sc) {
      const r = sc.querySelector('#modRappels'), g = sc.querySelector('#modGroupes'), l = sc.querySelector('#modListe');
      const gs = [...sc.querySelectorAll('.has-gs > .gs:not(.gs-plein)')];
      images.push({ t: Math.round(performance.now() - t0), passage: !!(typeof passage !== 'undefined' && passage && passage.cote),
        ronds: sc.querySelectorAll('.spinner').length,
        rappels: r ? r.textContent.replace(/\s+/g, ' ').trim() : '', groupes: g ? g.querySelectorAll('.grp-ligne').length : -1,
        file: l ? l.querySelectorAll('.mod-carte, .grp-intro').length : -1,
        grandes: gs.filter(x => x.offsetHeight > 1024 || x.offsetWidth > 1024).length, couches: gs.length,
        sansVerre: [...sc.querySelectorAll('.card')].filter(c => !c.querySelector(':scope > .gs')).length });
    } else images.push({ t: Math.round(performance.now() - t0), ferme: true });
    if (performance.now() - t0 < duree) requestAnimationFrame(tic); else res(images);
  };
  requestAnimationFrame(tic);
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
  });
  const ouvrirPage = async () => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.waitForTimeout(800);
    await p.evaluate(`(${SERVEUR.toString()})()`);
    return p;
  };
  try {
    /* ---- 1 à 4 : comme on l'ouvre, depuis les Groupes ---- */
    const p = await ouvrirPage();
    await p.evaluate(() => { allerOnglet('groupes'); });
    await p.waitForTimeout(1800);
    const film = await p.evaluate(`(async () => { window.__plusUn = true; const f = (${FILMER.toString()})(1700); ouvrirModeration(); return f; })()`);
    const vus = film.filter(x => !x.ferme);
    /* (v429) Plus de verre : les cartes sont pleines, il n'y a plus de couche
       à mesurer (points 3 et 4) ni de « carte sans verre » à reprocher. */
    const sansVerreJeu = await p.evaluate(() => typeof VERRE !== 'undefined' && !VERRE);
    const premiere = vus[0];
    const enRoute = vus.filter(x => x.passage);
    const change = premiere ? enRoute.find(x => x.rappels !== premiere.rappels || x.groupes !== premiere.groupes || x.file !== premiere.file) : null;
    const ronds = vus.filter(x => x.ronds > 0);
    dit('1. depuis les Groupes : l\'écran s\'ouvre aussitôt, sans rond, et rien ne change pendant qu\'il glisse',
      !!premiere && premiere.t <= 120 && enRoute.length >= 5 && !ronds.length && !change && premiere.file === 2 && premiere.rappels.length > 20 && (sansVerreJeu || vus.every(x => x.sansVerre === 0)),
      premiere ? ('écran à ' + premiere.t + ' ms · ' + enRoute.length + ' images en route · ronds ' + ronds.length + (ronds[0] ? ' (dès ' + ronds[0].t + ' ms)' : '')
        + (change ? ' · CHANGÉ à ' + change.t + ' ms' : '') + ' · file ' + premiere.file + ' · groupes ' + premiere.groupes + ' · rappels « ' + premiere.rappels.slice(0, 60) + '… »'
        + ' · cartes sans verre ' + Math.max(...vus.map(x => x.sansVerre))) : 'jamais ouvert');
    const derniere = vus[vus.length - 1];
    const pose = vus.find(x => !x.passage && x.groupes === 9);
    dit('2. le groupe créé en route se pose une fois l\'écran arrivé, d\'un coup',
      !!derniere && derniere.groupes === 9 && !!pose && !enRoute.some(x => x.groupes === 9), 'groupes ' + (premiere && premiere.groupes) + ' → ' + (derniere && derniere.groupes) + (pose ? ' à ' + pose.t + ' ms' : ''));
    const grandesEnRoute = Math.max(0, ...enRoute.map(x => x.grandes));
    await p.waitForTimeout(400);
    /* 4 : la même image avec les deux verres, au repos — celui des cartes (l'écran posé, pas encore défilé)… */
    await p.evaluate(() => { window.__figees = document.getAnimations().filter(a => a.playState === 'running'); window.__figees.forEach(a => a.pause()); });
    const rects = await p.evaluate(() => { const sc = [...document.querySelectorAll('#app > .screen')].pop();
      return [...sc.querySelectorAll('.has-gs')].map(el => el.getBoundingClientRect()).filter(r => r.bottom > 0 && r.top < innerHeight)
        .map(r => [Math.round(r.left) + 3, Math.max(0, Math.round(r.top) + 3), Math.round(r.right) - 3, Math.min(innerHeight, Math.round(r.bottom) - 3)]); });
    const posees = await p.evaluate(() => { const sc = [...document.querySelectorAll('#app > .screen')].pop(); return sc.querySelectorAll('.has-gs > .gs.gs-carte').length; });
    const a = await p.screenshot();
    /* … et la grande couche, sans rien déplacer (la page est dite « défilée ») */
    const force = await p.evaluate(() => { const sc = [...document.querySelectorAll('#app > .screen')].pop();
      sc.querySelectorAll('.has-gs').forEach(el => { el._carteSt = -1; }); glassRelayout(); queueGlassSync();
      return [...sc.querySelectorAll('.has-gs > .gs:not(.gs-plein)')].filter(g => !g.classList.contains('gs-carte') && g.offsetHeight > 1024).length; });
    await p.waitForTimeout(250);
    const b = await p.screenshot();
    await p.evaluate(() => { (window.__figees || []).forEach(x => { try { x.play(); } catch (e) {} }); });
    /* 3 : et au premier défilement, la grande couche */
    const defile = await p.evaluate(() => new Promise(res => { const a = document.getElementById('app'); a.scrollTop = 0;
      /* l'écran tel qu'il est posé après son arrivée : un passage, fini */
      const sc = [...document.querySelectorAll('#app > .screen')].pop();
      passage = { cote: true, entrant: sc, sortant: null, anims: [], contre: [] }; glassRelayout(); queueGlassSync(); passage = null; queueGlassSync();
      const avant = sc.querySelectorAll('.has-gs > .gs.gs-carte').length;
      a.scrollTop = 160; queueGlassSync();
      setTimeout(() => res({ avant, apres: [...sc.querySelectorAll('.has-gs > .gs:not(.gs-plein)')].filter(g => !g.classList.contains('gs-carte') && /translate3d/.test(g.style.transform)).length }), 200); }));
    dit('3. en route, le verre des cartes est à leur taille (aucune couche > 1 024 points) ; posé, il le garde ; au premier défilement, la grande couche',
      enRoute.length >= 5 && grandesEnRoute === 0 && derniere && derniere.grandes === 0 && (sansVerreJeu || (posees > 3 && defile.avant > 3 && defile.apres > 0)),
      'en route : ' + grandesEnRoute + ' grande(s) sur ' + (enRoute[0] ? enRoute[0].couches : '?') + ' · posé : ' + (derniere ? derniere.grandes : '?') + ' grande(s), ' + posees + ' à la taille des cartes · défilé : ' + JSON.stringify(defile));
    const lecteur = await ctx.newPage();
    const e = await lecteur.evaluate(async ([a, b, rects, k]) => {
      const lire = async (b64) => { const im = new Image(); await new Promise(r => { im.onload = r; im.src = 'data:image/png;base64,' + b64; });
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
        return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
      const A = await lire(a), B = await lire(b);
      let n = 0, total = 0, max = 0;
      for (const [x0, y0, x1, y1] of rects) for (let y = Math.floor(y0 * k); y < Math.min(A.h, y1 * k); y++) for (let x = Math.max(0, Math.floor(x0 * k)); x < Math.min(A.w, x1 * k); x++) {
        const i = (y * A.w + x) * 4; const d = Math.max(Math.abs(A.d[i] - B.d[i]), Math.abs(A.d[i + 1] - B.d[i + 1]), Math.abs(A.d[i + 2] - B.d[i + 2]));
        total++; if (d > 3) n++; if (d > max) max = d; }
      return { total, n, max };
    }, [a.toString('base64'), b.toString('base64'), rects, 2]);
    await lecteur.close();
    dit('4. au repos, le verre à la taille des cartes et la grande couche donnent la même image, au pixel',
      sansVerreJeu || (posees > 3 && force > 3 && e.total > 50000 && e.n / e.total < 0.001 && e.max <= 12), (sansVerreJeu ? '(v429 : plus de verre, rien à comparer) ' : '') + 'à la taille des cartes : ' + posees + ' · grandes : ' + force + ' · ' + JSON.stringify(e));
    /* ---- 6 : Actualiser ---- */
    const act = await p.evaluate(() => new Promise(res => {
      const b0 = () => { const b = [...document.querySelectorAll('#modRappels .mod-act button')].find(x => /diagnosticRappels\(true\)/.test(x.getAttribute('onclick') || '')); return b; };
      const b = b0(); if (!b) return res({ ok: false, pourquoi: 'pas de bouton' });
      b.click();
      const pendant = !!(b0() && b0().disabled);
      setTimeout(() => res({ ok: true, pendant, apres: !!(b0() && !b0().disabled), lignes: document.querySelectorAll('#modRappels .rd-l').length }), 900);
    }));
    dit('6. « Actualiser » se grise le temps de la relecture, puis les lignes reviennent', act.ok && act.pendant && act.apres && act.lignes > 2, JSON.stringify(act));
    await p.close();

    /* ---- 5 : à froid ---- */
    const q = await ouvrirPage();
    const froid = await q.evaluate(`(async () => { await chargerEtatGroupes(); moderation = null; const f = (${FILMER.toString()})(1600); ouvrirModeration(); return f; })()`);
    const v2 = froid.filter(x => !x.ferme);
    const p2 = v2[0];
    dit('5. à froid (rien en main) : l\'écran attend ce qu\'il montre (au plus 0,7 s) et s\'ouvre sans rond',
      !!p2 && p2.t <= 760 && !v2.some(x => x.ronds > 0) && p2.file === 2 && p2.rappels.length > 20 && p2.groupes === 8,
      p2 ? ('écran à ' + p2.t + ' ms · ronds ' + v2.filter(x => x.ronds > 0).length + ' · file ' + p2.file + ' · groupes ' + p2.groupes + ' · rappels « ' + p2.rappels.slice(0, 50) + '… »') : 'jamais ouvert');
    await q.close();
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('7. aucune erreur', errs.length === 0, errs.join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la Modération s\'ouvre entière, et rien n\'arrive pendant qu\'elle glisse');
  process.exit(ko ? 1 : 0);
})();
