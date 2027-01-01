/* ====== (v387) SUR IPHONE, LA MUSIQUE EST UN FICHIER ======
   « Il y a toujours l'horrible bruit robotique lors de la fermeture, lors
     d'un changement de page et autres. » (Taylor)
   Sur iPhone, Web Audio sort par paquets de 2,7 ms qu'iOS impose, et il en
   manque quand la page travaille (bugs.webkit.org 255949) ; l'élément
   <audio>, joué par le lecteur d'iOS, n'est pas touché (258864). La musique
   y est donc rendue une fois, puis jouée comme un morceau (voir SUR IPHONE,
   LA MUSIQUE EST UN FICHIER). Chromium n'est pas Safari : le banc force ce
   mode (window.__musiqueFichier) et vérifie la mécanique, au vrai toucher :
     1. Chromium seul garde la musique calculée (le mode n'y est pas actif) ;
     2. le premier toucher déverrouille le lecteur ; le morceau rendu joue,
        en boucle, et plus rien ne se calcule en direct ;
     3. le fichier est un vrai WAV (stéréo, 16 bits, 32 000 Hz, 24 mesures
        exactement), qui sonne, sans saturer ;
     4. la boucle se referme sans clic : le morceau s'éteint et repart en
        douceur à ses bords (Safari marque un court blanc en bouclant) ;
     5. on change de page : le morceau continue, sans reprendre ni changer ;
     6. le volume : le fichier est refait au niveau du curseur (son RMS suit
        la courbe du curseur à 3 % près), et reprend au même endroit ;
        6 bis. au doigt, le niveau suit le geste, puis se pose au lâcher
        (v430 : deux lecteurs se relaient, voir volume-continu) ;
     7. l'app part en arrière-plan : le lecteur s'arrête ; elle revient : il
        repart là où il était ;
     8. la musique coupée puis remise dans les Réglages ;
     9. relancé, le morceau vient de la mémoire du téléphone (aucun rendu) ;
    10. un rendu impossible : la musique calculée prend le relais (le filet) ;
    11. aucune erreur.
   Usage : node banc-essai/musique-fichier.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 400) + ')' : '')); };

const nouveau = async (nav, errs, force, casser) => {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route('**/pagead2.googlesyndication.com/**', r => r.abort());
  await p.addInitScript(([force, casser]) => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: true, music: true, volume: 0.6 }));
    if (force !== null) window.__musiqueFichier = force;
    window.__rendus = 0;
    if (casser) { window.OfflineAudioContext = function () { throw new Error('pas de rendu'); }; window.webkitOfflineAudioContext = undefined; }
  }, [force, !!casser]);
  return { ctx, p };
};
const demarrer = async (p) => {
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.evaluate(() => { const r0 = window.rendreMesure; window.rendreMesure = function () { window.__rendus++; return r0.apply(this, arguments); }; });
  await p.waitForTimeout(400);
};
const toucher = async (ctx, p, x, y) => {
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await p.waitForTimeout(60);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
const lecteur = (p) => p.evaluate(() => ({ a: !!mf.audio, joue: !!mf.audio && !mf.audio.paused, src: mf.audio ? mf.audio.src : '', url: mf.url, t: mf.audio ? mf.audio.currentTime : -1,
  boucle: !!mf.audio && mf.audio.loop, voulu: mf.voulu, niveau: mf.niveau, echec: mf.echec, minuteur: !!musicTimer, rendus: window.__rendus, musique: musicPlaying,
  bus: !!musicBusNode, rendu: !!musiqueRendue }));
/* Le fichier que joue le lecteur, lu octet par octet : son en-tête, son
   niveau (RMS, crête), ses bords et ses pas d'un échantillon à l'autre. */
const lireWav = (p, url) => p.evaluate(async (url) => {
  const b = await (await fetch(url)).arrayBuffer(), v = new DataView(b);
  const tag = (o) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  const n = v.getUint32(40, true) / 2, s = new Int16Array(b, 44, n);
  let max = 0, somme = 0; const pas = [];
  for (let i = 0; i < n; i++) { const x = Math.abs(s[i]); if (x > max) max = x; somme += s[i] * s[i]; }
  for (let i = 2; i < n; i += 2) pas.push(Math.abs(s[i] - s[i - 2]));
  const tri = pas.slice().sort((a, b) => a - b);
  const B = Math.round(0.02 * 32000);
  let bordPas = 0;
  for (let i = 0; i < B; i++) bordPas = Math.max(bordPas, pas[i], pas[pas.length - 1 - i]);
  return { riff: tag(0), wave: tag(8), canaux: v.getUint16(22, true), sr: v.getUint32(24, true), bits: v.getUint16(34, true),
           trames: n / 2, attendu: Math.round(MF_MESURES * MUSIC_BAR * MUSIQUE_SR), max, rms: Math.sqrt(somme / n),
           bords: [s[0], s[1], s[n - 2], s[n - 1]], bordPas, p999: tri[Math.floor(tri.length * 0.999)] };
}, url);

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  try {
    /* ---- 1 ---- */
    let { ctx, p } = await nouveau(nav, errs, null);
    await demarrer(p);
    await toucher(ctx, p, 200, 120);
    await p.waitForFunction(() => musicPlaying, null, { timeout: 8000 }).catch(() => {});
    await p.waitForTimeout(800);
    let l = await lecteur(p);
    dit('1. Chromium seul garde la musique calculée', !l.a && l.minuteur && l.musique, JSON.stringify({ lecteur: l.a, minuteur: l.minuteur }));
    await ctx.close();

    /* ---- 2 ---- */
    ({ ctx, p } = await nouveau(nav, errs, true));
    await demarrer(p);
    await toucher(ctx, p, 200, 120);
    const pret = await p.waitForFunction(() => !!mf.url && !!mf.audio && !mf.audio.paused && mf.audio.src === mf.url, null, { timeout: 60000 }).then(() => true).catch(() => false);
    await p.waitForTimeout(600);
    l = await lecteur(p);
    dit('2. le premier toucher déverrouille ; le morceau rendu joue en boucle, rien ne se calcule en direct',
      pret && l.joue && l.boucle && !l.minuteur && l.rendus === 24 && l.musique && !l.bus && !l.rendu, JSON.stringify(l));

    /* ---- 3 et 4 ---- */
    const wav = await lireWav(p, l.url);
    dit('3. un vrai WAV : stéréo, 16 bits, 32 000 Hz, 24 mesures exactement, qui sonne sans saturer',
      wav.riff === 'RIFF' && wav.wave === 'WAVE' && wav.canaux === 2 && wav.sr === 32000 && wav.bits === 16 && wav.trames === wav.attendu && wav.rms > 20 && wav.max < 32000,
      JSON.stringify(wav));
    dit('4. la boucle se referme sans clic : le morceau s\'éteint et repart en douceur à ses bords',
      wav.bords.every(x => Math.abs(x) <= 2) && wav.bordPas <= Math.max(8, wav.p999),
      'bords ' + wav.bords.join(' ') + ', plus grand pas aux bords ' + wav.bordPas + ', pas courant (99,9 %) ' + wav.p999);

    /* ---- 5 ---- */
    const avant = await lecteur(p);
    for (const o of ['jeux', 'groupes', 'parcours', 'accueil']) {
      const b = await p.evaluate((o) => { const e = document.querySelector('.bb-onglet[data-o="' + o + '"]'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, o);
      if (b) await toucher(ctx, p, b.x, b.y);
      await p.waitForTimeout(900);
    }
    const apres = await lecteur(p);
    dit('5. quatre changements de page : le morceau continue, sans reprendre ni changer', apres.joue && apres.src === avant.src && apres.t > avant.t + 2 && !apres.minuteur,
      'de ' + avant.t.toFixed(2) + ' s à ' + apres.t.toFixed(2) + ' s, même fichier ' + (apres.src === avant.src));

    /* ---- 6 ---- */
    const t6 = (await lecteur(p)).t;
    await p.evaluate(() => setVolume(0.2));
    await p.waitForTimeout(2500);   // (v430) le relais : le second lecteur s'installe, se cale, puis prend la voix
    const v6 = await p.evaluate(() => ({ niveau: mf.niveau, attendu: Math.round(volCurve(0.2) * 1000) / 1000, src: mf.audio.src, url: mf.url, joue: !mf.audio.paused, t: mf.audio.currentTime,
      rapport: volCurve(0.2) / volCurve(0.6) }));
    /* (v438) Le fichier du relais porte une pente ; une seconde et demie après, il est refait au même niveau. */
    await p.waitForFunction(() => !mf.env && !mf.relais, null, { timeout: 9000 }).catch(() => {});
    const wav6 = await lireWav(p, await p.evaluate(() => mf.url));
    const rapport6 = wav6.rms / wav.rms;
    dit('6. le volume : le fichier est refait au niveau du curseur, et reprend au même endroit',
      v6.niveau === v6.attendu && v6.src === v6.url && v6.src !== apres.src && v6.joue && v6.t >= t6 - 0.3 && v6.t < t6 + 3 && Math.abs(rapport6 / v6.rapport - 1) < 0.03,
      'niveau ' + v6.niveau + ', reprise à ' + v6.t.toFixed(2) + ' s (avant : ' + t6.toFixed(2) + ' s), RMS ' + wav6.rms.toFixed(1) + ' contre ' + wav.rms.toFixed(1)
      + ' : rapport ' + rapport6.toFixed(4) + ' pour ' + v6.rapport.toFixed(4) + ' attendu');

    /* ---- 6 bis ---- (v423) « Lorsque je monte, je baisse le son de manière
       excessive, le son peut bugger. » Puis (v430) : « lorsque j'applique,
       ça coupe et le son reprend […] sans coupure à quelque moment que ce
       soit. » Deux lecteurs se relaient (LE VOLUME SANS COUPURE) : au doigt,
       le niveau suit le curseur PENDANT le geste, puis se pose au lâcher sur
       le dernier niveau, en moins d'une seconde et demie, le morceau continuant au même
       endroit. (Le relevé fin, toutes les 10 ms — ni silence, ni deux voix,
       ni saut — est le banc volume-continu.) */
    const g6 = await p.evaluate(async () => {
      const el = document.createElement('input');
      const url0 = mf.url;
      let pendant = false;
      for (const v of [0.3, 0.45, 0.6, 0.75, 0.9, 0.5, 0.35]) { setVolume(v, el); await new Promise(r => setTimeout(r, 420)); if (mf.url !== url0) pendant = true; }
      const avant = mf.audio.currentTime, t = performance.now(); volumeLache();
      const attendu = Math.round(volCurve(0.35) * 1000) / 1000;
      while (mf.niveau !== attendu && performance.now() - t < 2500) await new Promise(r => setTimeout(r, 20));
      const delai = Math.round(performance.now() - t);
      return { pendant, delai, niveau: mf.niveau, attendu, joue: !mf.audio.paused && mf.audio.src === mf.url,
        avant: +avant.toFixed(2), apres: +mf.audio.currentTime.toFixed(2) };
    });
    dit('6 bis. au doigt, le niveau suit le curseur pendant le geste, puis se pose au lâcher, en moins d\'une seconde et demie, au même endroit du morceau',
      g6.pendant && g6.niveau === g6.attendu && g6.delai <= 1500 && g6.joue && g6.apres >= g6.avant && g6.apres < g6.avant + 3, JSON.stringify(g6));

    /* ---- 7 ---- */
    const t7 = await p.evaluate(() => mf.audio.currentTime);
    await p.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await p.waitForTimeout(400);
    const cache7 = await lecteur(p);
    await p.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const repart = await p.waitForFunction(() => !mf.audio.paused, null, { timeout: 6000 }).then(() => true).catch(() => false);
    const retour7 = await lecteur(p);
    dit('7. en arrière-plan le lecteur s\'arrête ; au retour il repart là où il était', !cache7.joue && repart && retour7.t >= t7 - 0.2 && retour7.t < t7 + 4,
      'caché : ' + (cache7.joue ? 'joue' : 'arrêté') + ' · revenu : ' + (retour7.joue ? 'joue' : 'arrêté') + ' à ' + retour7.t.toFixed(2) + ' s (parti à ' + t7.toFixed(2) + ' s)');

    /* ---- 8 ---- */
    await p.evaluate(() => setMusic(false));
    await p.waitForTimeout(500);
    const off8 = await lecteur(p);
    await p.evaluate(() => setMusic(true));
    const on8 = await p.waitForFunction(() => !mf.audio.paused, null, { timeout: 6000 }).then(() => true).catch(() => false);
    dit('8. la musique coupée puis remise dans les Réglages', !off8.joue && !off8.musique && on8, 'coupée : ' + (off8.joue ? 'joue encore' : 'arrêtée') + ' · remise : ' + (on8 ? 'repart' : 'muette'));

    /* ---- 9 ---- */
    await demarrer(p);
    await toucher(ctx, p, 200, 120);
    const vite = Date.now();
    const pret9 = await p.waitForFunction(() => !!mf.url && !!mf.audio && !mf.audio.paused, null, { timeout: 20000 }).then(() => true).catch(() => false);
    const l9 = await lecteur(p);
    dit('9. relancé, le morceau vient de la mémoire du téléphone (aucun rendu)', pret9 && l9.rendus === 0, 'rendus ' + l9.rendus + ', parti en ' + (Date.now() - vite) + ' ms');
    await ctx.close();

    /* ---- 10 ---- */
    ({ ctx, p } = await nouveau(nav, errs, true, true));
    await demarrer(p);
    await toucher(ctx, p, 200, 120);
    const filet = await p.waitForFunction(() => mf.echec && musicPlaying && !!musicTimer, null, { timeout: 15000 }).then(() => true).catch(() => false);
    const l10 = await lecteur(p);
    dit('10. un rendu impossible : la musique calculée prend le relais', filet && !l10.joue, JSON.stringify({ echec: l10.echec, minuteur: l10.minuteur, musique: l10.musique, lecteur: l10.joue }));
    await ctx.close();
  } catch (e) {
    console.log('  KO  le banc s\'est arrêté : ' + (e.stack || e).toString().slice(0, 500)); ko++;
  }
  dit('11. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — sur iPhone, la musique joue comme un morceau : la page ne la touche plus');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
