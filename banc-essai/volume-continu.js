/* ====== BANC « LE VOLUME MONTE ET BAISSE SANS JAMAIS COUPER » (v430) ======
   « Lorsque je bouge le curseur pour changer le son, lorsque j'applique, ça
     coupe et le son reprend. Ça doit se faire sans coupure : le son doit
     monter, baisser, mais sans avoir de coupure à quelque moment que ce
     soit. » (Taylor)
   Sur iPhone la musique est un fichier, et iOS ne laisse pas régler le
   volume d'un son qu'il lit : chaque niveau est un fichier. Deux lecteurs se
   relaient (index.html, LE VOLUME SANS COUPURE). Chromium n'est pas Safari :
   le banc force ce mode (window.__musiqueFichier) et relève, toutes les
   10 ms, ce qui sonne vraiment — un lecteur en lecture, non muet, sur le
   morceau :
     1. un réglage d'un coup (60 % → 20 %) : le niveau du fichier suit, et
        à aucun relevé il n'y a de silence — ni deux voix à la fois plus de
        60 ms d'affilée (le passage de relais : le premier lecteur ne se tait
        qu'une fois le second en route) ;
     2. … et le morceau ne saute pas : la position de ce qu'on entend suit
        l'horloge, à 30 ms près, d'un bout à l'autre ;
     3. au doigt (sept pas de curseur, 130 ms entre deux) : le niveau change
        PENDANT le geste, pas seulement au lâcher ;
     4. … puis se pose au lâcher sur le dernier niveau, en moins d'une
        seconde et demie (le relais s'installe, se cale, passe au calme) ;
     5. … et, du premier pas au niveau posé, ni silence, ni deux voix, ni
        saut dans le morceau (à 30 ms près, en plus de la dérive d'horloge
        relevée sur un témoin de même durée, sans relais) ;
     6. le fichier relayé est bien au niveau voulu (RMS à 3 % près) ;
     7. la musique coupée pendant un relais : plus rien ne sonne, aucun
        lecteur ne reste en route ;
     8. aucune erreur.
   Usage : node banc-essai/volume-continu.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 400) + ')' : '')); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(() => {
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
      localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: true, volume: 0.6 }));
      window.__musiqueFichier = true;
    });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 120 }] });
    await p.waitForTimeout(60);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const pret = await p.waitForFunction(() => !!mf.url && !!mf.audio && !mf.audio.paused && mf.audio.src === mf.url, null, { timeout: 60000 }).then(() => true).catch(() => false);
    if (!pret) { dit('la musique en fichier démarre', false, 'pas de lecteur en route'); throw new Error('arrêt'); }
    await p.waitForTimeout(1200);

    /* Le relevé : toutes les 10 ms, les voix (lecteur en lecture, non muet,
       sur un fichier du morceau) et la position de celle qu'on entend. */
    await p.evaluate(() => {
      window.__releve = (ms) => new Promise((ok) => {
        const out = []; const t0 = performance.now();
        const lecteurs = () => [mf.audio, mf.reserve].filter(Boolean);
        const iv = setInterval(() => {
          const t = performance.now() - t0;
          const voix = lecteurs().filter(a => !a.paused && !a.muted && a.volume > 0.01 && a.src && a.src !== mf.silence);
          out.push({ t, n: voix.length, pos: voix.length ? voix[0].currentTime : null, niveau: mf.niveau });
          if (t >= ms) { clearInterval(iv); ok(out); }
        }, 10);
      });
    });
    const juger = (r, duree) => {
      /* Deux voix ensemble : permis le temps d'un passage de relais (le
         premier lecteur ne se tait qu'une fois le second en route), soit
         60 ms d'affilée au plus — jamais plus longtemps. */
      let suite = 0, pire = 0; for (const x of r) { suite = x.n > 1 ? suite + 1 : 0; pire = Math.max(pire, suite); }
      const silences = r.filter(x => x.n === 0).length, doubles = pire > 6 ? r.filter(x => x.n > 1).length : 0;
      /* La position suit l'horloge : on compare chaque relevé au premier. */
      const d = (r.length && r[0].pos !== null) ? r[0] : null;
      let saut = 0;
      if (d) for (const x of r) if (x.pos !== null) { let e = (x.pos - d.pos) - (x.t - d.t) / 1000; if (e > duree / 2) e -= duree; if (e < -duree / 2) e += duree; saut = Math.max(saut, Math.abs(e)); }
      return { silences, doubles, saut: Math.round(saut * 1000) };
    };
    const duree = await p.evaluate(() => mf.pcm.length / 2 / MUSIQUE_SR);

    /* ---- 1-2 ---- */
    const r1p = p.evaluate(() => window.__releve(2600));
    await p.waitForTimeout(150);
    const url0 = await p.evaluate(() => mf.url);
    await p.evaluate(() => setVolume(0.2));
    const r1 = await r1p;
    const e1 = await p.evaluate(() => ({ niveau: mf.niveau, attendu: Math.round(volCurve(0.2) * 1000) / 1000, url: mf.url, deux: !!mf.reserve }));
    const j1 = juger(r1, duree);
    dit('1. d\'un coup (60 % → 20 %) : le fichier suit, jamais de silence ni deux voix', e1.niveau === e1.attendu && e1.url !== url0 && !j1.silences && !j1.doubles,
      'niveau ' + e1.niveau + ' (attendu ' + e1.attendu + ') · ' + r1.length + ' relevés, ' + j1.silences + ' sans voix, ' + j1.doubles + ' à deux voix · relais : ' + e1.deux);
    dit('2. … et le morceau ne saute pas (la position suit l\'horloge à 30 ms près)', j1.saut <= 30, 'écart le plus grand ' + j1.saut + ' ms');

    /* ---- 3-5 ---- au doigt */
    await p.waitForTimeout(600);
    /* Le témoin : 4,2 s sans rien toucher. L'horloge du son de Chromium sans
       carte son ne bat pas exactement comme celle de la page : la dérive
       relevée ici, sans aucun relais, est retirée de celle du geste. */
    const temoin = juger(await p.evaluate(() => window.__releve(4200)), duree);
    const g = await p.evaluate(async () => {
      const el = document.createElement('input');
      const n0 = mf.niveau;
      const rel = window.__releve(4200);
      const pas = [0.3, 0.45, 0.6, 0.75, 0.9, 0.7, 0.5];
      let pendant = false;
      for (const v of pas) { setVolume(v, el); await new Promise(r => setTimeout(r, 130)); if (mf.niveau !== n0) pendant = true; }
      await new Promise(r => setTimeout(r, 200)); if (mf.niveau !== n0) pendant = true;
      const t = performance.now(); volumeLache();
      const attendu = Math.round(volCurve(0.5) * 1000) / 1000;
      while (mf.niveau !== attendu && performance.now() - t < 2500) await new Promise(r => setTimeout(r, 20));
      const delai = Math.round(performance.now() - t);
      return { pendant, delai, niveau: mf.niveau, attendu, releve: await rel };
    });
    const j3 = juger(g.releve, duree);
    const niveaux = [...new Set(g.releve.map(x => x.niveau))];
    dit('3. au doigt : le niveau change pendant le geste, pas seulement au lâcher', g.pendant && niveaux.length >= 3, niveaux.length + ' niveaux entendus pendant le relevé : ' + niveaux.join(' → '));
    dit('4. … et se pose au lâcher sur le dernier niveau, en moins d\'une seconde et demie', g.niveau === g.attendu && g.delai <= 1500, 'niveau ' + g.niveau + ' (attendu ' + g.attendu + ') en ' + g.delai + ' ms');
    const journal = await p.evaluate(() => mf.relaisJournal.map(x => x.ecart));
    dit('5. … sans silence, sans deux voix, sans saut dans le morceau', !j3.silences && !j3.doubles && j3.saut <= temoin.saut + 30,
      g.releve.length + ' relevés, ' + j3.silences + ' sans voix, ' + j3.doubles + ' à deux voix, écart le plus grand ' + j3.saut + ' ms (témoin sans relais : ' + temoin.saut + ' ms) · écart des lecteurs à chaque relais : ' + journal.join(', ') + ' ms');

    /* ---- 6 ---- le fichier relayé, au niveau voulu */
    const rms = await p.evaluate(async () => {
      const lire = async (u) => { const b = await (await fetch(u)).arrayBuffer(); const s = new Int16Array(b, 44, new DataView(b).getUint32(40, true) / 2); let q = 0; for (let i = 0; i < s.length; i += 7) q += s[i] * s[i]; return Math.sqrt(q / Math.ceil(s.length / 7)); };
      const plein = URL.createObjectURL(wavMusique(mf.pcm, 1));
      const a = await lire(mf.url), b = await lire(plein);
      URL.revokeObjectURL(plein);
      return { rapport: a / b, attendu: mf.niveau / mf.norm };
    });
    dit('6. le fichier relayé est au niveau voulu (RMS à 3 % près)', Math.abs(rms.rapport / rms.attendu - 1) < 0.03, 'rapport ' + rms.rapport.toFixed(4) + ' pour ' + rms.attendu.toFixed(4));

    /* ---- 7 ---- la musique coupée en plein relais */
    const c7 = await p.evaluate(async () => {
      setVolume(0.95);
      await new Promise(r => setTimeout(r, 160));
      setMusic(false);
      await new Promise(r => setTimeout(r, 1200));
      const lecteurs = [mf.audio, mf.reserve].filter(Boolean);
      return { voix: lecteurs.filter(a => !a.paused && !a.muted && a.volume > 0.01 && a.src && a.src !== mf.silence).length, enRoute: lecteurs.filter(a => !a.paused).length, relais: mf.relais };
    });
    dit('7. la musique coupée pendant un relais : plus rien ne sonne, aucun lecteur en route', !c7.voix && !c7.enRoute && !c7.relais, JSON.stringify(c7));
  } catch (e) { if (e.message !== 'arrêt') errs.push(e.message); }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le volume monte et baisse sans jamais couper');
  process.exit(ko ? 1 : 0);
})();
