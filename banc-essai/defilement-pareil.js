/* ====== BANC « LE MÊME DÉFILEMENT SUR TOUS LES TÉLÉPHONES » (v435) ======
   « Dans le Parcours, lorsque j'appuie sur la flèche pour remonter ou
     redescendre, c'est ultra clean sur Android, et sur iPhone ça l'est
     beaucoup moins. Essaie vraiment de copier au pixel près. »
   Le vrai Parcours, ouvert tout en haut ; on touche la flèche et l'on relève
   la position à chaque image, une fois avec le défilement de Chrome (un
   Android), une fois avec celui du jeu (un iPhone) :
     1. les deux durent racine(distance) / 60 seconde, à deux images près ;
     2. à chaque instant, les deux pages sont au même endroit : moins de 1,2 %
        de la distance d'écart (une image de décalage au plus fort) ;
     3. les deux arrivent exactement au même pixel ;
     4. un doigt posé pendant la glisse de l'iPhone l'arrête tout de suite ;
     5. plus aucun défilement « smooth » laissé au navigateur dans le jeu,
        hors de glisserVers ;
     6. aucune erreur.
   Usage : node banc-essai/defilement-pareil.js [url] */
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ADRESSE = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 300) + ')' : '')); };
function courbe(x) { const X = t => 3 * (1 - t) * (1 - t) * t * 0.4 + t * t * t, Y = t => 3 * (1 - t) * t * t + t * t * t;
  if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (X(m) < x) a = m; else b = m; } return Y((a + b) / 2); }
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  const telephone = async (nom, ua) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Lina', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage();
    p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
    await p.goto(ADRESSE); await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 40000 });
    await p.evaluate(() => { state.screen = 'chemin'; render(); });
    await p.waitForTimeout(1200);
    /* Loin de sa leçon, tout en bas du chemin affiché : la flèche est là. */
    await p.evaluate(() => { const a = document.getElementById('app'); a.scrollTop = 2600; });
    await p.waitForTimeout(500);
    return { ctx, p };
  };
  const glisse = (p) => p.evaluate(async () => {
    const a = document.getElementById('app'), pts = [], depart = a.scrollTop;
    const b = document.getElementById('retourLecon');
    if (!b || !b.classList.contains('vu')) return { absente: true };
    b.click();
    let calme = 0, avant = depart;
    await new Promise(fin => { const f = (t) => { const y = a.scrollTop; pts.push([t, y]); calme = Math.abs(y - avant) < 0.01 ? calme + 1 : 0; avant = y; if (pts.length > 240 || (calme > 12 && y !== depart)) fin(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    return { depart, arrivee: a.scrollTop, pts };
  });
  /* L'écart d'un relevé à la courbe : on cale le départ à la milliseconde. */
  const juger = (r) => {
    const d = r.arrivee - r.depart, D = Math.min(Math.sqrt(Math.abs(d)) / 60, 1.5) * 1000; let m = { e: 9 };
    for (let t0 = r.pts[0][0] - 40; t0 < r.pts[0][0] + 60; t0++) { let e = 0; for (const [t, y] of r.pts) e = Math.max(e, Math.abs((y - r.depart) / d - courbe((t - t0) / D))); if (e < m.e) m = { e, t0 }; }
    const i = r.pts.findIndex(x => Math.abs(x[1] - r.arrivee) < 0.6);
    return { d: Math.round(d), D: Math.round(D), ms: Math.round(r.pts[i][0] - m.t0), ecart: m.e };
  };
  const [A, I] = await Promise.all([telephone('Android', AND), telephone('iPhone', IOS)]);
  const a = await glisse(A.p), i = await glisse(I.p);
  if (a.absente || i.absente) dit('la flèche est à l\'écran', false, JSON.stringify([!!a.absente, !!i.absente]));
  else {
    const ja = juger(a), ji = juger(i);
    dit('1. même durée : racine(distance) / 60 seconde', Math.abs(ja.ms - ja.D) < 60 && Math.abs(ji.ms - ji.D) < 60, `${ja.d} px · Android ${ja.ms} ms, iPhone ${ji.ms} ms, attendu ${ja.D} ms`);
    dit('2. même endroit à chaque instant', ja.ecart < 0.012 && ji.ecart < 0.012, `écart à la courbe : Android ${(ja.ecart * 100).toFixed(2)} %, iPhone ${(ji.ecart * 100).toFixed(2)} %`);
    dit('3. même pixel à l\'arrivée', Math.abs(a.arrivee - i.arrivee) < 1, `${a.arrivee} / ${i.arrivee}`);
  }
  const stop = await I.p.evaluate(async () => {
    const a = document.getElementById('app'); a.scrollTop = 2600; await new Promise(r => setTimeout(r, 300));
    revenirALaLecon(); await new Promise(r => setTimeout(r, 160));
    a.dispatchEvent(new Event('touchstart', { bubbles: true })); const y = a.scrollTop; await new Promise(r => setTimeout(r, 300));
    return { y, apres: a.scrollTop };
  });
  dit('4. un doigt posé l\'arrête', stop.y < 2600 && Math.abs(stop.y - stop.apres) < 1, JSON.stringify(stop));
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const laisses = src.split('\n').filter(l => /behavior\s*:\s*["']smooth/.test(l) && !/DEFIL_CHROME/.test(l));
  dit('5. aucun autre défilement laissé au navigateur', laisses.length === 0, laisses.slice(0, 2).join(' | '));
  dit('6. aucune erreur', erreurs.length === 0, erreurs.join(' | '));
  await nav.close();
  console.log(ko ? '  ' + ko + ' défaut(s)' : '  tout est bon'); process.exit(ko ? 1 : 0);
})();
