/* ====== LE VOLUME MONTE ET DESCEND EN PENTE, SANS MARCHE NI RETOUR (v438) ======
   « Je vérifie aussi que lorsque je monte ou je baisse le son dans les
     paramètres, le son se baisse naturellement et ça fait pas de gribouillis,
     de trucs qui bug. » (Taylor)
   Ce qui s'entend vraiment, relevé pendant qu'un doigt fait glisser le curseur :
     A. Android et ordinateur (le son calculé par la page) :
        1. le niveau suit le doigt sans une seule marche (jamais plus de 3 dB
           en 10 ms au-dessus du murmure), et se pose au bon endroit ;
        2. bougé juste après le début de la musique, pendant qu'elle arrive en
           fondu, il ne revient pas ensuite à l'ancien niveau ;
     B. iPhone (la musique est un fichier, lu par le téléphone ; on relit les
        échantillons du fichier à l'endroit où il joue) :
        3. d'un coup, de 60 % à 15 % puis à 80 % : le niveau entendu descend puis
           monte en pente, jamais plus de 2,5 dB en 10 ms ;
        4. au doigt, aller et retour : pareil, et le niveau final est le bon ;
        5. une fois posé, le fichier est refait au même niveau d'un bout à
           l'autre : au tour suivant du morceau, aucune trace de la pente ;
        4 bis. le doigt levé (un toucher comme un autre, qui relance la musique si
           elle s'était tue), rien ne se recharge et rien ne se tait (v440) ;
     6. aucune erreur.
   Usage : node banc-essai/volume-pente.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 460) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const ouvrir = async (ua, fichier) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript((f) => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: true, volume: 0.6 })); if (f) window.__musiqueFichier = true; }, fichier);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 });
    return { ctx, p };
  };
  const glisser = async (p, pas) => { const r = await p.locator('#volSlider').boundingBox(), cdp = await p.context().newCDPSession(p), x = (v) => r.x + 8 + (r.width - 16) * v, y = r.y + r.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x(pas[0]), y }] }); for (const v of pas.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x(v), y }] }); await p.waitForTimeout(40); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const rampe = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
  try {
    /* A */
    const A = await ouvrir(AND, false); {
      const { p } = A; await p.evaluate(() => openSettings()); await p.waitForTimeout(700);
      await p.touchscreen.tap(196, 95); await p.waitForFunction(() => musicPlaying && !!musicBusNode, null, { timeout: 8000 });
      await p.waitForTimeout(350);
      const tot = await p.evaluate(async () => { setVolume(0.1); await new Promise(r => setTimeout(r, 3600)); return [musicBusNode.gain.value, musicLevel()]; });
      dit('2. Android : bougé pendant l\'arrivée en fondu, le volume reste où le doigt l\'a mis', Math.abs(tot[0] / tot[1] - 1) < 0.03, 'niveau ' + tot[0].toFixed(4) + ' pour ' + tot[1].toFixed(4));
      await p.evaluate(() => { window.__g = []; (function pas() { window.__g.push([performance.now(), musicBusNode.gain.value]); if (window.__g.length < 400) requestAnimationFrame(pas); })(); });
      await glisser(p, rampe(0.1, 0.95, 14).concat(rampe(0.95, 0.3, 12))); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const g = window.__g; let pire = 0; for (let i = 1; i < g.length; i++) if (g[i][1] > 0.05 && g[i - 1][1] > 0.05) pire = Math.max(pire, Math.abs(20 * Math.log10(g[i][1] / g[i - 1][1])) * 10 / Math.max(10, g[i][0] - g[i - 1][0])); return { pire, fin: musicBusNode.gain.value, voulu: musicLevel(), haut: Math.max(...g.map(x => x[1])), volume: settings.volume }; });
      dit('1. Android : le niveau suit le doigt en pente, et se pose juste', r.pire < 3 && Math.abs(r.fin / r.voulu - 1) < 0.02 && r.haut > 0.5, JSON.stringify(r));
    } await A.ctx.close();
    /* B */
    const B = await ouvrir(IOS, true); {
      const { p } = B; await p.evaluate(() => openSettings()); await p.waitForTimeout(500); await p.touchscreen.tap(196, 95);
      await p.waitForFunction(() => !!mf.url && !!mf.audio && !mf.audio.paused && mf.audio.src === mf.url, null, { timeout: 60000 }); await p.waitForTimeout(900);
      await p.evaluate(() => {
        window.__fichiers = new Map(); const lire = (u) => { if (!window.__fichiers.has(u)) { window.__fichiers.set(u, null); fetch(u).then(r => r.arrayBuffer()).then(b => window.__fichiers.set(u, new Int16Array(b, 44))).catch(() => {}); } };
        window.__ecoute = () => { const out = []; window.__fin = false; const t0 = performance.now(); return new Promise(ok => { const iv = setInterval(() => { const a = [mf.audio, mf.reserve].filter(Boolean).filter(a => !a.paused && !a.muted && a.volume > 0.01 && a.src && a.src !== mf.silence); [mf.audio, mf.reserve].filter(Boolean).forEach(x => x.src && lire(x.src)); if (!a.length) window.__muet = (window.__muet || 0) + 1; else if (a[0].currentTime < 0.02) window.__zero = (window.__zero || 0) + 1; if (a.length) out.push([performance.now() - t0, a[0].src, a[0].currentTime]); if (window.__fin) { clearInterval(iv); ok(out); } }, 10); }); };
        /* Le niveau entendu : les échantillons du fichier, à l'endroit où il joue, rapportés au morceau gardé.
           Sous quatre unités de moyenne (sur 32 768), c'est l'arrondi qu'on mesurerait, pas la musique. */
        window.__niveaux = (rel) => rel.map(([t, u, pos]) => { const f = window.__fichiers.get(u); if (!f) return null; const i0 = Math.round(pos * MUSIQUE_SR) * 2, n = Math.round(MUSIQUE_SR * 0.03) * 2; let a = 0, b = 0; for (let i = i0; i < i0 + n && i < f.length; i++) { a += Math.abs(f[i]); b += Math.abs(mf.pcm[i]); } return b > n * 60 && a > n * 4 ? [Math.round(t), a / b * mf.norm] : null; }).filter(Boolean);
        window.__juger = (rel) => { const l = window.__niveaux(rel); let pire = 0, ou = 0; for (let i = 1; i < l.length; i++) { const dt = Math.max(10, l[i][0] - l[i - 1][0]); if (l[i][1] < 0.01 || l[i - 1][1] < 0.01) continue; const d = Math.abs(20 * Math.log10(l[i][1] / l[i - 1][1])) * 10 / dt; if (d > pire) { pire = d; ou = l[i][0]; } } return { releves: l.length, pire: +pire.toFixed(2), ou, debut: +l[0][1].toFixed(3), fin: +l[l.length - 1][1].toFixed(3), bas: +Math.min(...l.map(x => x[1])).toFixed(3), haut: +Math.max(...l.map(x => x[1])).toFixed(3), voulu: niveauVoulu() }; };
      });
      const prep = await p.evaluate(async () => { closeSettings(); await new Promise(r => setTimeout(r, 600)); const n0 = mf.niveau, u0 = mf.url; openSettings(); const t = performance.now(); while ((mf.avance == null || mf.relais) && performance.now() - t < 5000) await new Promise(r => setTimeout(r, 30)); return { avance: mf.avance, ms: Math.round(performance.now() - t), prevu: mf.prevu, meme: mf.niveau === n0 && mf.url === u0, voix: [mf.audio, mf.reserve].filter(x => x && !x.paused && !x.muted && x.volume > 0.01).length }; });
      dit('3 a. iPhone : à l\'ouverture des Réglages, le calage s\'apprend en silence', prep.avance != null && prep.meme && prep.voix === 1, JSON.stringify(prep));
      const r3 = await p.evaluate(async () => { const e = window.__ecoute(), d = (ms) => new Promise(r => setTimeout(r, ms)); await d(250); setVolume(0.15); const t = performance.now(); while (mf.niveau !== niveauVoulu() && performance.now() - t < 3000) await d(20); const delai = Math.round(performance.now() - t); await d(1700); const bas = niveauVoulu(); setVolume(0.8); await d(2800); window.__fin = true; return { ...window.__juger(await e), attenduBas: bas, delai }; });
      dit('3. iPhone, d\'un coup (60 → 15 → 80 %) : en pente, jamais une marche, parti en moins de deux secondes', r3.pire <= 2.5 && r3.delai <= 2000 && Math.abs(r3.fin / r3.voulu - 1) < 0.05 && Math.abs(r3.bas / r3.attenduBas - 1) < 0.08, JSON.stringify(r3));
      await p.evaluate(() => { window.__e = window.__ecoute(); }); await glisser(p, rampe(0.8, 0.12, 24).concat(Array(32).fill(0.12), rampe(0.12, 0.65, 24))); await p.waitForTimeout(3200);
      const r4 = await p.evaluate(async () => { window.__fin = true; return { ...window.__juger(await window.__e), prevu: +mf.prevu.toFixed(2), relais: mf.relaisJournal.map(x => x.ecart + '/' + x.niveau).join(' ') }; });
      dit('4. iPhone, au doigt, aller et retour : en pente aussi, et le bon niveau à la fin', r4.pire <= 2.5 && Math.abs(r4.fin / r4.voulu - 1) < 0.05 && r4.bas < 0.25, JSON.stringify(r4));
      const c4 = await p.evaluate(() => ({ muets: window.__muet || 0, rechargements: window.__zero || 0 }));
      dit('4 bis. iPhone : le doigt levé, la musique ne s\'arrête ni ne se recharge jamais', !c4.muets && !c4.rechargements, JSON.stringify(c4));
      const r5 = await p.waitForFunction(() => !mf.env && !mf.relais, null, { timeout: 15000 }).then(() => p.evaluate(async () => { const f = new Int16Array(await (await fetch(mf.url)).arrayBuffer(), 44); let min = 9, max = 0; const n = MUSIQUE_SR * 2; for (let o = 0; o + n < f.length; o += n) { let a = 0, b = 0; for (let i = o; i < o + n; i += 3) { a += Math.abs(f[i]); b += Math.abs(mf.pcm[i]); } if (b > n * 20) { const r = a / b * mf.norm; min = Math.min(min, r); max = Math.max(max, r); } } return { min, max, voulu: niveauVoulu(), joue: !mf.audio.paused }; })).catch(() => null);
      dit('5. iPhone, posé : le fichier est au même niveau d\'un bout à l\'autre', !!r5 && r5.joue && r5.max / r5.min < 1.03 && Math.abs(r5.max / r5.voulu - 1) < 0.03, JSON.stringify(r5));
    } await B.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('6. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le volume monte et descend en pente');
  process.exit(ko ? 1 : 0);
})();
