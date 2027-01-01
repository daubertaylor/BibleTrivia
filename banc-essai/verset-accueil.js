/* ====== LE VERSET DE L'ACCUEIL EST ENTIER, DANS CHAQUE VERSION (v439) ======
   Vu sur les captures du guide : en anglais et en espagnol, « … and thine ears
   to the words of » s'arrêtait là. La fin et la référence tombaient sur une
   troisième ligne, coupée — dans sept versions sur dix, sur un téléphone
   courant.
     1. dans les dix versions, de 360 à 1280 px de large : deux lignes au plus,
        la référence visible en entier, rien qui dépasse de l'écran ;
     2. la ligne occupe la même place dans toutes les versions ;
     3. changer de version dans les Réglages réécrit la ligne à sa taille ;
     4. aucune erreur.
   Usage : node banc-essai/verset-accueil.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 600) + ')' : '')); };
const T = [[360, 740], [375, 812], [390, 844], [393, 852], [412, 915], [430, 932], [820, 1180], [1280, 800]];
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], f1 = [], f2 = [], f3 = []; let vues = 0;
  await Promise.all([0, 1, 2].map(async v => { for (let i = v; i < T.length; i += 3) {
    const [w, h] = T[i], ctx = await nav.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const hv = document.getElementById('homeVerse'), vrai = bibleActive, o = []; if (!hv.offsetWidth) return null;
      for (const B of BIBLES) { window.bibleActive = () => B; hv.innerHTML = ligneAccueil(); hv.style.setProperty('--hv', tailleAccueil()); const z = hv.getBoundingClientRect(), q = hv.querySelector('.hv-ref').getBoundingClientRect(); o.push({ v: B.cle, h: +z.height.toFixed(2), reste: +(z.bottom - q.bottom).toFixed(1), dans: q.right <= innerWidth - 4 && z.left >= 0 && z.right <= innerWidth, trop: hv.scrollHeight - Math.round(z.height), t: +parseFloat(getComputedStyle(hv).fontSize).toFixed(1) }); }
      window.bibleActive = vrai; return o; });
    if (!r) { await ctx.close(); continue; }
    vues++; for (const x of r) if (x.reste < -1 || !x.dans || x.t < 11.5) f1.push(w + ' ' + JSON.stringify(x));
    if (new Set(r.map(x => x.h)).size !== 1) f2.push(w + ' : ' + [...new Set(r.map(x => x.h))].join(' / '));
    if (w === 393) { const c = await p.evaluate(() => { const hv = document.getElementById('homeVerse'); hv.innerHTML = ligneAccueil(); hv.style.setProperty('--hv', tailleAccueil()); const a = hv.style.getPropertyValue('--hv'); setBible('darby'); return [a, hv.style.getPropertyValue('--hv'), hv.textContent]; }); if (!(+c[1] < +c[0]) || !/connaissance/i.test(c[2])) f3.push(JSON.stringify(c)); }
    await ctx.close(); } })).catch(e => { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 300)); });
  dit('1. dix versions, ' + vues + ' largeurs : deux lignes, et la référence entière', vues >= 7 && !f1.length, f1.length + ' : ' + f1.slice(0, 4).join(' | '));
  dit('2. la même place dans toutes les versions', !f2.length, f2.join(' | '));
  dit('3. changer de version réécrit la ligne à sa taille', !f3.length, f3.join(' | '));
  dit('4. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le verset de l\'accueil est entier'); process.exit(ko ? 1 : 0);
})();
