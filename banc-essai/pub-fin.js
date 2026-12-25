/* ====== LA PUBLICITÉ EN PLEIN ÉCRAN, ENTRE DEUX PARTIES — LE POINT D'ACCROCHE ======
   « Je veux que les pubs apparaissent exactement là où on veut, en fin de
     partie. » — « La pub doit prendre tout l'écran, pas comme ça. »
   L'ancienne régie a été retirée le 13/12/2026 (décision de Taylor : elle
   refusait le site, faite pour des pages à lire, pas pour un jeu). Il ne
   reste que le point d'accroche neutre, en attente de la future régie :
   partieFinie() arme l'occasion à l'affichage des résultats, pubAvant()
   intercepte la sortie de l'écran des résultats. Sans régie branchée, ce
   banc vérifie que le jeu passe exactement comme avant, sans attendre :
     1. AUCUN CODE DE RÉGIE : pas de script d'annonces, pas de balise de
        compte, pas d'ads.txt, et rien ne part vers un domaine publicitaire ;
     2. LES RÉSULTATS D'ABORD : à la fin de chaque partie (Solo, « À revoir »,
        Groupe, les cinq jeux), l'écran des résultats arrive sans annonce ;
     3. EN LES QUITTANT, ON PASSE AUSSITÔT : Rejouer (Solo, Groupe, un jeu),
        Quitter, Autres jeux — aucun délai, on arrive là où l'on allait ;
     4. LE SON DU JEU CONTINUE : rien ne le coupe en quittant les résultats ;
     5. JAMAIS AILLEURS : pas en pleine partie, pas en quittant une partie en
        cours, pas à la fin d'une partie en ligne ;
     6. L'ADRESSE DU JEU est https://yadaquiz.app/ : « Partager », et les
        invitations des groupes ;
     7. aucune erreur.
   Le jour où la régie sera branchée sur pubAvant(), ce banc devra être
   réécrit pour vérifier l'annonce elle-même (plein écran, son coupé,
   délai de garde, plafond de fréquence).
   Usage : node banc-essai/pub-fin.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

const PREPARER = () => {
  if (!/^http/.test(location.protocol)) return;
  localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_pub_consentement', 'non');
  try { navigator.share = (d) => { window.__partage = d; return Promise.resolve(); }; } catch (e) {}
};

async function ouvrir(nav) {
  const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p._errs = []; p.on('pageerror', e => p._errs.push(e.message));
  p._pub = []; p.on('request', r => { if (/googlesyndication|doubleclick|adtrafficquality|adservice\.google|adinplay|venatus|acscdn|adcash/.test(r.url())) p._pub.push(r.url().slice(0, 90)); });
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
  await p.addInitScript(PREPARER);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.waitForTimeout(700);
  return { ctx, p };
}
/* Les écrans de fin, posés comme le jeu les pose (une partie finie). */
const FINIR = async (p, quoi) => {
  await p.evaluate((quoi) => {
    document.querySelectorAll('#modalVeil').forEach(e => e.remove());
    if (quoi === 'solo') { state.mode = 'solo'; state.revision = false; startGame(); state.soloScore = 120; state.soloCorrect = 9; state.screen = 'end'; render(); }
    else if (quoi === 'revoir') { state.mode = 'solo'; startGame(); state.revision = true; state.revisionDe = 'setup'; state.soloMissed = []; state.screen = 'end'; render(); }
    else if (quoi === 'groupe') { state.revision = false; state.mode = 'group'; state.teams = [{ name: 'Taylor' }, { name: 'Benoît' }, { name: 'Sam' }]; state.scores = [40, 30, 10]; state.screen = 'end'; render(); }
    else { jeu = null; state.screen = 'jeux'; render(); lancerJeu(quoi); jeu.pct = 80; jeu.bons = jeu.manches.length - 1; jeu.points = 50; jeu.meilleure = 3; jeu.nouveau = false; jeu.record = 60; state.screen = 'jeu-fin'; render(); }
  }, quoi);
  await p.waitForFunction(() => document.querySelectorAll('#app > .screen').length === 1, null, { timeout: 6000 }).catch(() => {});
  await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('#modalVeil').forEach(e => e.remove()));
};
const etat = (p) => p.evaluate(() => ({ ecran: state.screen, due: typeof pubDue !== 'undefined' && pubDue, plein: typeof pubEcranPlein !== 'undefined' && pubEcranPlein }));

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const { ctx, p } = await ouvrir(nav);

    /* 1 */
    const tete = await p.evaluate(async () => {
      const scripts = [...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
      const meta = document.querySelector('meta[name="google-adsense-account"]'); const monetag = !!document.querySelector('meta[name="monetag"]');
      let ads = null; try { const r = await fetch(new URL('ads.txt', location.href).href, { cache: 'no-store' }); ads = r.status; } catch (e) {}
      return { scripts: scripts.filter(s => /adsbygoogle|googlesyndication|adinplay|venatus|acscdn|adcash/.test(s)), meta: !!meta, monetag, ads,
        fonctions: typeof window.adBreak + '/' + typeof window.adConfig,
        accroche: typeof partieFinie + '/' + typeof pubAvant };
    });
    dit('1. aucun script de régie dans la page (Adcash ne se charge qu\'après consentement), balise Monetag conservée, pas d\'ads.txt',
      !tete.scripts.length && !tete.meta && tete.monetag && tete.ads === 404 && tete.fonctions === 'undefined/undefined' && tete.accroche === 'function/function',
      JSON.stringify(tete));

    /* 2 */
    const fautes2 = [];
    for (const e of ['solo', 'revoir', 'groupe', 'livres', 'quiou', 'combien', 'erreur', 'morceaux']) {
      await FINIR(p, e);
      const r = await etat(p);
      if (!((r.ecran === 'end' || r.ecran === 'jeu-fin') && r.due === true && r.plein === false)) fautes2.push(e + ' ' + JSON.stringify(r));
    }
    dit('2. les résultats d\'abord : chaque fin de partie arrive sans annonce, l\'occasion est armée (Solo, À revoir, Groupe, les cinq jeux)',
      !fautes2.length, fautes2.join(' | '));

    /* 3 et 4 : en quittant les résultats, on passe aussitôt, le son continue */
    const fautes3 = [], son = [];
    const CAS = [
      ['solo', '.end-actions .btn-replay', 'play'],
      ['solo', '.end-actions .btn-quit', 'setup'],
      ['groupe', '.end-actions .btn-replay', 'play'],
      ['revoir', '.end-actions .btn-replay', 'setup'],
      ['combien', '.jx-rejouer', 'jeu'],
      ['morceaux', '.jx-autres', 'jeux'],
    ];
    for (const [fin, bouton, apres] of CAS) {
      await FINIR(p, fin);
      await p.evaluate(() => { try { audioUnlocked = true; settings.music = true; getCtx(); startMusic(); } catch (e) {} });
      const avantSon = await p.evaluate(() => typeof musicPlaying !== 'undefined' && musicPlaying);
      const t = Date.now();
      await p.locator(bouton).first().tap();
      await p.waitForFunction((a) => state.screen === a, apres, { timeout: 4000 }).catch(() => {});
      const d = Date.now() - t;
      const r = await p.evaluate(() => ({ ecran: state.screen, due: pubDue, plein: pubEcranPlein,
        musique: typeof musicPlaying !== 'undefined' && musicPlaying, coupe: typeof masterCoupe !== 'undefined' && masterCoupe }));
      if (!(r.ecran === apres && r.due === false && r.plein === false && d < 900)) fautes3.push(fin + ' ' + bouton + ' ' + d + 'ms ' + JSON.stringify(r));
      son.push({ fin, avant: avantSon, apres: r.musique, coupe: r.coupe });
      await p.evaluate(() => { try { jeu = null; } catch (e) {} state.screen = 'mode'; render(); });
      await p.waitForTimeout(400);
    }
    dit('3. en quittant les résultats (Rejouer, Quitter, Autres jeux), on passe aussitôt, sans attendre, et l\'on arrive là où l\'on allait',
      !fautes3.length, fautes3.join(' | ') || CAS.map(c => c[0] + '→' + c[2]).join(', '));
    dit('4. le son du jeu continue : rien ne le coupe en quittant les résultats',
      son.every(s => s.avant === true && s.apres === true && s.coupe === false), JSON.stringify(son));

    /* 5. Jamais ailleurs */
    const r5 = await p.evaluate(async () => {
      const z = (ms) => new Promise(r => setTimeout(r, ms));
      state.mode = 'solo'; state.revision = false; startGame(); await z(600);
      const enPartie = pubDue;
      retourAuMode(); await z(400);
      const quitterEnCours = { ecran: state.screen, due: pubDue };
      lancerJeu('combien'); await z(400); allerOnglet('jeux'); await z(400);
      const jeuQuitte = { ecran: state.screen, due: pubDue };
      const j = (id, n, c) => ({ id, name: n, color: c, score: 30, idx: 0, done: true, gone: false, vu: Date.now(), arrive: 1 });
      net.room = { id: 'E' }; net.isHost = true; net.code = 'E'; net.score = 40; net.oppScore = 30;
      net.joueurs = { 'j-g': j('j-g', 'Alex', '#E0526B'), 'j-h': j('j-h', 'Sam', '#39B98A') };
      state.screen = 'online-end'; render(); await z(500);
      const enLigne = pubDue;
      try { net.room = null; net.joueurs = {}; } catch (e) {}
      state.screen = 'mode'; render(); await z(300);
      return { enPartie, quitterEnCours, jeuQuitte, enLigne };
    });
    dit('5. jamais ailleurs : ni en pleine partie, ni en quittant une partie en cours, ni à la fin d\'une partie en ligne',
      r5.enPartie === false && r5.quitterEnCours.due === false && r5.jeuQuitte.due === false && r5.enLigne === false,
      JSON.stringify(r5));

    /* 6. L'adresse du jeu */
    const r6 = await p.evaluate(async () => {
      try { shareGame(); } catch (e) {}
      await new Promise(res => setTimeout(res, 200));
      return { constante: GAME_URL, partage: window.__partage && window.__partage.url, invitation: lienInvitation({ code: 'ABC123' }) };
    });
    dit('6. l\'adresse du jeu est https://yadaquiz.app/ : « Partager » et les invitations des groupes',
      r6.constante === 'https://yadaquiz.app/' && r6.invitation === 'https://yadaquiz.app/?groupe=ABC123' && (!r6.partage || r6.partage === 'https://yadaquiz.app/'), JSON.stringify(r6));

    dit('1b. rien n\'est parti vers un domaine publicitaire pendant tout le banc (refus mémorisé)', p._pub.length === 0, p._pub.slice(0, 2).join(' | '));

    /* 8 et 9 : le consentement, dans un contexte neuf, navigateur non piloté */
    const ctx2 = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p2 = await ctx2.newPage();
    p2._errs = []; p2.on('pageerror', e => p2._errs.push(e.message));
    const reqPub = []; p2.on('request', r => { if (/acscdn|adcash/.test(r.url())) reqPub.push(r.url()); });
    await p2.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p2.route('**/acscdn.com/**', r => r.fulfill({ status: 200, contentType: 'application/javascript',
      body: "window.aclib={runInterstitial:function(o){window.__zone=o.zoneId;var d=document.createElement('div');d.id='fausse-pub';d.style.cssText='position:fixed;inset:0;z-index:999;background:#000';document.body.appendChild(d);setTimeout(function(){d.remove();},900);}};" }));
    await p2.addInitScript(() => {
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
      try { Object.defineProperty(navigator, 'webdriver', { get: () => false }); } catch (e) {}
    });
    await p2.goto(URL);
    await p2.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
    await p2.waitForSelector('#pubConsent', { timeout: 4000 }).catch(() => {});
    const carte = await p2.evaluate(() => ({ carte: !!document.getElementById('pubConsent'),
      titre: (document.querySelector('.pub-consent-carte h2') || {}).textContent,
      boutons: [...document.querySelectorAll('.pub-consent-btns button')].map(b => b.textContent.trim()),
      ecran: state.screen }));
    dit('8. premier passage : la carte cookies paraît dès l\'arrivée sur l\'accueil, avant toute partie, Refuser et Accepter à égalité, rien chargé avant le choix',
      carte.carte && carte.titre === 'Cookies et publicité' && carte.ecran === 'mode' && carte.boutons.join('/') === 'Refuser/Accepter' && reqPub.length === 0, JSON.stringify(carte) + ' req=' + reqPub.length);
    await p2.locator('#pubRefuser').tap();
    await p2.waitForTimeout(400);
    const apresRefus = await p2.evaluate(() => ({ ecran: state.screen, choix: localStorage.getItem('bt_pub_consentement'), carte: !!document.getElementById('pubConsent') }));
    dit('8b. refus à l\'arrivée : carte fermée, choix mémorisé, aucun script publicitaire chargé',
      apresRefus.ecran === 'mode' && apresRefus.choix === 'non' && !apresRefus.carte && reqPub.length === 0, JSON.stringify(apresRefus) + ' req=' + reqPub.length);
    /* acceptation via le lien des Réglages, puis annonce simulée en fin de partie */
    await p2.evaluate(() => { state.screen = 'mode'; render(); ouvrirChoixPub(); });
    await p2.waitForSelector('#pubConsent', { timeout: 4000 }).catch(() => {});
    await p2.locator('#pubAccepter').tap();
    await FINIR(p2, 'solo');
    const t9 = Date.now();
    await p2.locator('.end-actions .btn-replay').first().tap();
    await p2.waitForFunction(() => state.screen === 'play', null, { timeout: 8000 }).catch(() => {});
    const apresPub = await p2.evaluate(() => ({ ecran: state.screen, zone: window.__zone || null, choix: localStorage.getItem('bt_pub_consentement'), plafondPose: pubDerniere > 0 }));
    dit('9. acceptation : script chargé après accord, interstitiel zone 12596722 en quittant les résultats, puis le jeu repart',
      apresPub.ecran === 'play' && apresPub.zone === '12596722' && apresPub.choix === 'oui' && apresPub.plafondPose && reqPub.length >= 1,
      JSON.stringify(apresPub) + ' req=' + reqPub.length + ' ' + (Date.now() - t9) + 'ms');
    p2._errs.forEach(e => errs.push(e));
    await ctx2.close();
    p._errs.forEach(e => errs.push(e));
    await ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — consentement d\'abord, Adcash seulement après accord, en fin de partie, jamais pendant');
  process.exit(ko ? 1 : 0);
})();
