/* ====== LES INTERRUPTEURS VERTS : UN SON JUSTE, À CHAQUE FOIS (v438) ======
   « Pour le son des boutons dans les paramètres, les boutons verts qui servent
     à être on ou off : vérifie que tout est parfait à ce niveau-là, que tout
     fonctionne bien et que c'est parfaitement cohérent. » (Taylor)
   Chaque interrupteur du jeu, touché au doigt, allumé puis éteint :
     1. allumé, il monte ; éteint, il descend ; un seul son, jamais un autre
        par-dessus (effets, musique, rappels, prière, rapports, entrée des
        groupes). (v450) « Effets sonores » aussi : éteint, il fait encore son propre bruit, jusqu'au bout
        (« même lorsqu'on le coupe, il fait le son qu'il doit faire »), et plus rien ne sonne ensuite ;
     2. le réglage, la couleur et ce qu'entend un lecteur d'écran disent la
        même chose, et le réglage est gardé ;
     3. le son part avec la bulle : moins de 50 ms après le clic ;
     4. tapoté très vite, il finit dans le bon état, un son par toucher ;
     5. le téléphone refuse les rappels : l'interrupteur s'allume, puis revient
        EN GLISSANT et en redescendant, au lieu de sauter en silence ;
     6. les deux sons sont de la même force, sans claquement au début ni à la
        fin, et disent bien le contraire l'un de l'autre ;
     7. aucune erreur.
   Usage : node banc-essai/interrupteurs-son.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 520) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const ouvrir = async (perm) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript((perm) => {
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: true, music: false, volume: 0.4, rapport: false }));
      /* Le téléphone : la permission des rappels, accordée, ou refusée au bout d'une seconde (le temps de lire la demande). */
      let etat = perm === 'accorde' ? 'granted' : 'default';
      const N = function () {}; Object.defineProperty(N, 'permission', { get: () => etat }); N.requestPermission = () => new Promise(ok => setTimeout(() => { etat = 'denied'; ok('denied'); }, 1000));
      Object.defineProperty(window, 'Notification', { configurable: true, value: N });
    }, perm);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart') && gestesPrets.size === Object.keys(GESTES_SON).length; } catch (e) { return false; } }, null, { timeout: 40000 });
    await p.touchscreen.tap(196, 130); await p.waitForTimeout(1300);
    await p.evaluate(() => { const g = sonGeste; window.__sons = []; window.sonGeste = function (n, quandMeme) { if (settings.sfx || quandMeme) window.__sons.push([n, performance.now()]); return g.apply(this, arguments); };
      document.addEventListener('click', () => { window.__clic = performance.now(); }, true); window.notifPossible = () => true; });
    return { ctx, p };
  };
  const toucher = async (p, sel, attente) => { await p.evaluate(() => { window.__sons.length = 0; }); await p.locator(sel).scrollIntoViewIfNeeded(); const r = await p.locator(sel).boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(attente || 520);
    return p.evaluate((s) => { const b = document.querySelector(s); return { on: b.classList.contains('on'), aria: b.getAttribute('aria-checked'), sons: window.__sons.map(x => x[0]), delai: window.__sons[0] ? Math.round(window.__sons[0][1] - window.__clic) : null, garde: JSON.parse(localStorage.getItem('bt_settings') || '{}') }; }, sel); };
  try {
    const { ctx, p } = await ouvrir('accorde');
    await p.evaluate(() => { window.notifActiver = async () => { settings.notif = true; saveSettings(); notifRafraichir(); return true; }; window.notifCouper = async () => { settings.notif = false; saveSettings(); notifRafraichir(); };
      window.rappelHeureAllumer = async (k) => { settings[k] = true; saveSettings(); }; window.rappelHeureEteindre = async (k) => { settings[k] = false; saveSettings(); }; openSettings(); });
    await p.waitForTimeout(900);
    const ids = await p.evaluate(() => [...document.querySelectorAll('#settingsVeil .switch')].filter(b => !b.disabled && b.offsetParent).map(b => b.id));
    const mal = [], tout = [], delais = [];
    for (const id of ids) {
      for (let k = 0; k < 2; k++) {
        const avant = await p.evaluate((i) => document.getElementById(i).classList.contains('on'), id), r = await toucher(p, '#' + id);
        const att = [r.on ? 'allume' : 'eteint'];
        const cle = { swSfx: 'sfx', swMusic: 'music', swRapport: 'rapport', swNotif: 'notif' }[id];
        tout.push(id + (r.on ? '↑' : '↓') + (r.sons.join('+') || 'muet')); if (r.delai !== null) delais.push(r.delai);
        if (r.on === avant || JSON.stringify(r.sons) !== JSON.stringify(att)) mal.push(id + ' ' + avant + '→' + r.on + ' ' + r.sons.join('+'));
        if (r.aria !== String(r.on) || (cle && !!r.garde[cle] !== r.on)) mal.push(id + ' : aria ' + r.aria + ', gardé ' + (cle && r.garde[cle]));
      }
    }
    await p.evaluate(() => { closeSettings(); grp.ageOk = false; grp.reglesOk = false; compte.dispo = true; compte.session = { user: { id: 'm', email: 'a@b.c' } }; compte.etape = 'connecte'; grp.installe = true; grp.ouverts = true; grp.etat = { participe: 'regles' }; state.screen = 'groupes'; render(); });
    await p.waitForTimeout(900);
    const entree = await p.evaluate(() => [...document.querySelectorAll('.gb-ok .switch')].map((b, i) => { b.id = b.id || 'entree' + i; return b.id; }));
    for (const id of entree) for (let k = 0; k < 2; k++) { const r = await toucher(p, '#' + id); tout.push(id + (r.on ? '↑' : '↓') + r.sons.join('+')); if (JSON.stringify(r.sons) !== JSON.stringify([r.on ? 'allume' : 'eteint']) || r.aria !== String(r.on)) mal.push(id + ' ' + r.sons.join('+')); }
    dit('1-2. ' + (ids.length + entree.length) + ' interrupteurs : il monte quand on allume, il descend quand on éteint, un seul son, et tout dit la même chose', ids.length >= 4 && entree.length === 2 && !mal.length, mal.join(' | ') || tout.join(' '));
    dit('3. le son part avec la bulle', Math.max(...delais) <= 50, 'de ' + Math.min(...delais) + ' à ' + Math.max(...delais) + ' ms après le clic');
    /* 1 bis : ce qui sort vraiment du haut-parleur quand on coupe les effets */
    await p.evaluate(() => { state.screen = 'mode'; render(); openSettings(); }); await p.waitForTimeout(1300); const coupe = await p.evaluate(async () => { if (!settings.sfx) { setSfx(true); await new Promise(r => setTimeout(r, 700)); } const c = getCtx(), a = c.createAnalyser(); a.fftSize = 1024; masterGain.connect(a); const d = new Float32Array(1024), l = [], t0 = performance.now(); document.getElementById('swSfx').click();
      await new Promise(ok => { const pas = () => { a.getFloatTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); l.push([Math.round(performance.now() - t0), m]); performance.now() - t0 < 900 ? setTimeout(pas, 12) : ok(); }; pas(); });
      const pic = Math.max(...l.map(x => x[1])), dernier = l.filter(x => x[1] > pic * 0.02).pop(), duree = gestesPrets.get('eteint').duration * 1000; let apres = 0; const n = c.createBufferSource; c.createBufferSource = function () { apres++; return n.call(this); }; playTap(); sonGeste('enfonce'); sonGeste('allume'); delete c.createBufferSource; masterGain.disconnect(a);
      return { eteint: !settings.sfx, pic: +pic.toFixed(4), entendu: dernier && dernier[0], duree: Math.round(duree), apres }; });
    dit('1 bis. « Effets sonores » qu\'on coupe se fait entendre jusqu\'au bout, puis plus rien ne sonne', coupe.eteint && coupe.pic > 0.01 && coupe.entendu > 200 && coupe.apres === 0, JSON.stringify(coupe)); await p.evaluate(() => setSfx(true));
    /* 4 */
    await p.evaluate(() => { state.screen = 'mode'; render(); openSettings(); }); await p.waitForTimeout(900);
    const q = await p.locator('#swMusic').boundingBox(), d0 = await p.evaluate(() => { window.__sons.length = 0; return settings.music; });
    for (let k = 0; k < 5; k++) { await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await p.waitForTimeout(70); }
    await p.waitForTimeout(900);
    const v = await p.evaluate(() => ({ music: settings.music, on: document.getElementById('swMusic').classList.contains('on'), joue: musicPlaying, sons: window.__sons.map(x => x[0]) }));
    dit('4. cinq touchers très vite : le bon état à la fin, la musique avec, un son par toucher, montées et descentes alternées', v.music === !d0 && v.on === v.music && v.joue === v.music && v.sons.length === 5 && v.sons.every((s, i) => s === ((i % 2 === 0) === !d0 ? 'allume' : 'eteint')), JSON.stringify({ d0, ...v }));
    /* 6 */
    const son = await p.evaluate(() => ['allume', 'eteint'].map(n => { const b = gestesPrets.get(n), d = b.getChannelData(0), sr = b.sampleRate; let pic = 0, q = 0, saut = 0; for (let i = 0; i < d.length; i++) { pic = Math.max(pic, Math.abs(d[i])); if (i < sr * 0.5) q += d[i] * d[i]; if (i) saut = Math.max(saut, Math.abs(d[i] - d[i - 1])); }
      const h = (a, z) => { let m = 0, f = 0; for (let fr = 300; fr < 1100; fr += 4) { let c = 0, s = 0; for (let i = Math.round(a * sr); i < Math.round(z * sr); i += 2) { const w = 2 * Math.PI * fr * i / sr; c += d[i] * Math.cos(w); s += d[i] * Math.sin(w); } const e = c * c + s * s; if (e > m) { m = e; f = fr; } } return f; };
      return { n, pic, rms: Math.sqrt(q / (sr * 0.5)), debut: Math.abs(d[0]), fin: Math.max(...Array.from(d.slice(-40)).map(Math.abs)), saut, f1: h(0.01, 0.08), f2: h(0.1, 0.3) }; }));
    const db = (a, b) => Math.abs(20 * Math.log10(a / b));
    dit('6. les deux sons ont la même force, naissent et meurent sans claquer ; l\'un monte, l\'autre descend', db(son[0].rms, son[1].rms) < 2 && db(son[0].pic, son[1].pic) < 2.5 && son.every(s => s.debut < 0.002 && s.fin < 0.002 * s.pic + 1e-4) && son[0].f2 > son[0].f1 && son[1].f2 < son[1].f1, son.map(s => s.n + ' ' + s.f1 + '→' + s.f2 + ' Hz, pic ' + s.pic.toFixed(3) + ', rms ' + s.rms.toFixed(4) + ', bords ' + s.debut.toFixed(5) + '/' + s.fin.toFixed(5)).join(' · '));
    await ctx.close();
    /* 5 */
    const B = await ouvrir('refuse'); {
      const p = B.p; await p.evaluate(() => openSettings()); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { window.__anim = []; const a = Element.prototype.animate; Element.prototype.animate = function () { if (this.id === 'swNotif') window.__anim.push(Math.round(performance.now() - window.__clic)); return a.apply(this, arguments); }; });
      const f = await toucher(p, '#swNotif', 2200), an = await p.evaluate(() => window.__anim);
      dit('5. le téléphone refuse : l\'interrupteur revient en glissant, et le dit (il monte, puis il redescend)', !f.on && f.aria === 'false' && JSON.stringify(f.sons) === '["allume","eteint"]' && an.some(t => t > 800), JSON.stringify({ on: f.on, sons: f.sons, mouvements: an }));
    } await B.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — chaque interrupteur dit ce qu\'il fait');
  process.exit(ko ? 1 : 0);
})();
