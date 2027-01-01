/* ====== BANC « L'ÉCRAN DE CHARGEMENT » (v436) ======
   « Un écran de chargement de cette façon-là, mais avec notre DA à nous. » Une
   couleur, le caméléon de face, le nom en bas ; et rien qui apparaisse après.
     1. il est dans la page AVANT le jeu : sans aucun script, la première image
        est déjà complète (couleur, tête au centre, nom en bas) ;
     2. sur neuf écrans, du plus petit téléphone à l'ordinateur : la tête et le
        nom tiennent, centrés, sans se toucher ;
     3. l'image de lancement de l'iPhone est la même, pixel pour pixel (à la
        palette près), et chaque taille annoncée existe, à ses dimensions ;
     4. les deux yeux bougent chacun de leur côté, et il cligne ;
     5. il est court : une seconde et demie, puis l'accueil, et il ne reste rien
        de lui ; le ciel du jeu et la barre du système reprennent leur couleur ;
     6. après une mise à jour, on revient droit à l'accueil, sans lui ;
     7. changer de langue pose ce même écran, et Android peint la même couleur ;
     8. aucune erreur.
   Usage : node banc-essai/splash.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path'), R = path.resolve(__dirname, '..');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html', VERT = 'rgb(15, 169, 104)';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 300) + ')' : '')); };
const mesure = () => { const q = (s) => { const r = document.querySelector('#depart ' + s).getBoundingClientRect(); return { x: r.left + r.width / 2, h: r.top, b: r.bottom, l: r.width }; }; const d = document.getElementById('depart').getBoundingClientRect();
  return { fond: getComputedStyle(document.getElementById('depart')).backgroundColor, plein: d.width === innerWidth && d.height === innerHeight, t: q('.dp-tete'), m: q('.dp-mot'), W: innerWidth, H: innerHeight }; };
const bon = (m) => m.fond === VERT && m.plein && Math.abs(m.t.x - m.W / 2) < 1 && Math.abs(m.m.x - m.W / 2) < 1 && m.t.h > 0 && m.t.b + 12 < m.m.h && m.m.b < m.H - 10 && m.t.l < m.W * 0.6;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const page = async (o, js) => { const c = await nav.newContext(Object.assign({ viewport: { width: 393, height: 852 }, serviceWorkers: 'block' }, o || {}, js === false ? { javaScriptEnabled: false } : {}));
    await c.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await c.route(/supabase\.co|googlesyndication/, r => r.abort());
    if (js !== false) await c.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); return p; };
  try {
    /* 1 et 2 : sans script */
    const p = await page({}, false); await p.goto(URL, { waitUntil: 'domcontentloaded' });
    /* Sans script, la page ne se mesure pas : on la regarde par le protocole. */
    const cdp = await p.context().newCDPSession(p); await cdp.send('DOM.enable'); const { root } = await cdp.send('DOM.getDocument', { depth: 1 });
    const boite = async (s) => { const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: s }); const { model } = await cdp.send('DOM.getBoxModel', { nodeId }); const b = model.border; return { x: (b[0] + b[2]) / 2, h: b[1], b: b[5], l: b[2] - b[0] }; };
    const sans = { t: await boite('.dp-tete'), m: await boite('.dp-mot'), d: await boite('#depart') };
    dit('1. la première image est complète avant le moindre script', sans.d.l === 393 && Math.abs(sans.t.x - 196.5) < 1 && Math.abs(sans.m.x - 196.5) < 1 && sans.t.b < sans.m.h, JSON.stringify(sans)); await p.context().close();
    const q = await page(); await q.goto(URL); await q.waitForFunction(() => typeof DEPART_HTML === 'string' && state.screen === 'mode' && !document.getElementById('depart')); await q.evaluate(() => { const d = document.createElement('div'); document.getElementById('depart') && document.getElementById('depart').remove(); d.id = 'depart'; d.innerHTML = DEPART_HTML; document.body.appendChild(d); });
    const mauvais = []; for (const [w, h] of [[320, 568], [360, 640], [375, 667], [393, 852], [412, 915], [440, 956], [820, 1180], [1280, 800], [1920, 1080]]) { await q.setViewportSize({ width: w, height: h }); const m = await q.evaluate(mesure); if (!bon(m)) mauvais.push([w, h, m]); }
    dit('2. neuf écrans : la tête et le nom tiennent, centrés', !mauvais.length, JSON.stringify(mauvais)); 
    /* 4 */
    const yeux = await q.evaluate(() => { const a = document.getElementById('depart').getAnimations({ subtree: true }), lire = (s) => new DOMMatrix(getComputedStyle(document.querySelector(s)).transform); a.forEach(x => x.pause()); const t = (ms) => { a.forEach(x => { x.currentTime = 200 + ms; }); return [lire('#depart .dp-g > i').e, lire('#depart .dp-d > i').e, lire('#depart .dp-oeil > b').f]; }; return { zero: t(0), un: t(580), deux: t(1080), cligne: t(1716) }; });
    dit('4. les deux yeux bougent chacun de leur côté, et il cligne', yeux.zero.every(v => v === 0) && yeux.un[0] < -2 && yeux.un[1] > 2 && yeux.deux[0] > 2 && yeux.deux[1] < -2 && yeux.cligne[2] > 10, JSON.stringify(yeux)); await q.context().close();
    /* 3 : l'image de lancement */
    const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8'), liens = [...html.matchAll(/apple-touch-startup-image" media="\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\)[^"]*" href="([^"]+)"/g)];
    const faux = liens.filter(m => { const f = path.join(R, m[4]); if (!fs.existsSync(f)) return true; const b = fs.readFileSync(f); return b.readUInt32BE(16) !== m[1] * m[3] || b.readUInt32BE(20) !== m[2] * m[3]; }).map(m => m[4]);
    const v = await page({ deviceScaleFactor: 3 }); await v.goto(URL); await v.waitForFunction(() => state.screen === 'mode' && !document.getElementById('depart')); await v.evaluate(() => { renderSplash(); document.getElementById('depart').getAnimations({ subtree: true }).forEach(a => { a.pause(); a.currentTime = 0; }); }); await v.waitForTimeout(150);
    const ici = (await v.screenshot()).toString('base64'), la = fs.readFileSync(path.join(R, 'site/depart/1179-2556.png')).toString('base64');
    const ecart = await v.evaluate(async ([a, b]) => { const lire = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); }; const A = await lire(a), B = await lire(b); if (A.width !== B.width || A.height !== B.height) return [A.width, B.width]; let n = 0; for (let i = 0; i < A.data.length; i += 4) if (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2]) > 60) n++; return n; }, [ici, la]);
    dit('3. les images de lancement de l\'iPhone : la même image, et chaque taille à ses dimensions', liens.length >= 20 && !faux.length && ecart < 1200, liens.length + ' tailles, pixels différents : ' + ecart + ' ' + faux.join()); await v.context().close();
    /* 5 */
    const c = await page(); await c.goto(URL); await c.waitForFunction(() => state.screen === 'mode'); await c.waitForTimeout(900);
    const fin = await c.evaluate(() => ({ duree: DUREE_CHARGEMENT, reste: !!document.getElementById('depart'), ciel: document.documentElement.style.background, barre: document.querySelector('meta[name="theme-color"]').content, cartes: document.querySelectorAll('#app .mode-card').length }));
    dit('5. court, puis plus rien de lui ; le ciel et la barre du système reprennent leur couleur', fin.duree <= 1600 && !fin.reste && /F2F2F7|242, 242, 247/i.test(fin.ciel) && fin.barre === '#F2F2F7' && fin.cartes >= 3, JSON.stringify(fin));
    /* 7 */
    const voile = await c.evaluate(() => { voileRedemarrage(); const w = document.getElementById('redemVeil'); return { meme: w.innerHTML === DEPART_HTML, fond: getComputedStyle(w).backgroundColor }; }), man = JSON.parse(fs.readFileSync(path.join(R, 'manifest.json'), 'utf8'));
    dit('7. changer de langue pose ce même écran ; Android peint la même couleur', voile.meme && voile.fond === VERT && man.background_color === '#0FA968' && /<html[^>]*background:#0FA968/.test(html), JSON.stringify([voile, man.background_color]));
    /* 6 */
    await c.evaluate(() => sessionStorage.setItem('bt_maj', String(Date.now()))); await c.addInitScript(() => { window.__vu = 0; const b = () => { const d = document.getElementById('depart'); if (d && getComputedStyle(d).display !== 'none') window.__vu++; if (performance.now() < 2500) requestAnimationFrame(b); }; requestAnimationFrame(b); });
    await c.reload(); await c.waitForTimeout(1500); const maj = await c.evaluate(() => ({ vu: window.__vu, e: state.screen, reste: !!document.getElementById('depart') }));
    dit('6. après une mise à jour : droit à l\'accueil, sans lui', maj.vu === 0 && maj.e === 'mode' && !maj.reste, JSON.stringify(maj));
    dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false); }
  finally { await nav.close().catch(() => {}); }
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la première image est la bonne, et elle laisse la place à l\'accueil'); process.exit(ko ? 1 : 0);
})();
