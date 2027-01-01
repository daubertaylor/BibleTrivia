/* ====== LE NOM DESSINÉ (v439) ======
   « Styliser le nom Yada, sur l'écran d'accueil et autre, pour qu'il soit
     comme les grandes entreprises. » (Taylor, qui a choisi « la queue »)
     1. un seul dessin : le tracé de contenu/nom.js est mot pour mot celui du
        jeu, de l'écran de chargement, de site/nom.svg et des pages du site ;
     2. sur chaque taille d'écran, le nom est entier, centré, sous la tête et
        au-dessus du verset, sans toucher ni l'un ni l'autre ;
     3. l'écran de chargement : le nom entier, et la tête toujours la même
        (neutre, aucune humeur) ;
     4. le mot reste écrit pour les lecteurs d'écran, une seule fois ;
     5. aucune erreur.
   Usage : node banc-essai/nom.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html', R = path.resolve(__dirname, '..'), { NOM } = require('../contenu/nom.js');
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 500) + ')' : '')); };
const TAILLES = [[320, 568], [375, 667], [393, 852], [412, 915], [430, 932], [820, 1180], [1280, 800]];
(async () => {
  const lis = (f) => fs.readFileSync(path.join(R, f), 'utf8'), manque = [], jeu = lis('index.html');
  if (jeu.split(NOM.d).length !== 3) manque.push('index.html : ' + (jeu.split(NOM.d).length - 1) + ' fois au lieu de 2');
  for (const f of ['site/nom.svg', 'guide/index.html', 'quiz-biblique/index.html', 'en/bible-quiz/index.html', '404.html']) if (!lis(f).includes(NOM.d)) manque.push(f);
  dit('1. un seul dessin partout (jeu, chargement, site)', !manque.length, manque.join(' | '));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], f2 = [], f3 = [], f4 = [];
  await Promise.all([0, 1, 2].map(async v => { for (let i = v; i < TAILLES.length; i += 3) {
    const [w, h] = TAILLES[i], ctx = await nav.newContext({ viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 }); await p.waitForTimeout(600);
    const r = await p.evaluate(() => { const b = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); return q.width ? { h: q.top, b: q.bottom, g: q.left, d: q.right, m: (q.left + q.right) / 2 } : null; };
      const t = document.querySelector('.hero-title'), n = b(t.querySelector('.nom-yada path')), tete = b(document.querySelector('.hero-icon')), v = b(document.querySelector('.home-verse')), c = b(document.querySelector('.home-cartes .mode-card'));
      const d = document.createElement('div'); d.id = 'depart'; d.innerHTML = DEPART_HTML; document.body.appendChild(d); const dn = b(d.querySelector('.dp-mot path')), dt = b(d.querySelector('.dp-tete')), hum = /hum-/.test(d.innerHTML); d.remove();
      return { n, tete, v, c, dn, dt, hum, W: innerWidth, H: innerHeight, mot: t.textContent.trim() }; });
    const q = w + '×' + h + ' : ', dessous = r.v || r.c;
    if (!(r.n && r.n.g > 0 && r.n.d < r.W && Math.abs(r.n.m - r.W / 2) < 3)) f2.push(q + 'pas centré ' + JSON.stringify(r.n));
    if (!(r.n.h >= r.tete.b - 1 && r.n.b <= dessous.h - 2)) f2.push(q + 'tête ' + r.tete.b.toFixed(1) + ', nom ' + r.n.h.toFixed(1) + ' à ' + r.n.b.toFixed(1) + ', dessous ' + dessous.h.toFixed(1));
    if (!(r.dn && r.dn.g > 0 && r.dn.d < r.W && r.dn.b < r.H - 8 && r.dn.h > r.dt.b + 8) || r.hum) f3.push(q + JSON.stringify(r.dn) + (r.hum ? ' une humeur au chargement' : ''));
    if (r.mot !== 'Yada') f4.push(q + r.mot);
    await ctx.close(); } })).catch(e => { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 300)); });
  dit('2. l\'accueil : le nom entier, centré, entre la tête et le verset', !f2.length, f2.join(' | '));
  dit('3. le chargement : le nom entier sous la tête d\'origine', !f3.length, f3.join(' | '));
  dit('4. le mot « Yada » reste écrit, une seule fois', !f4.length, f4.join(' | '));
  dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — Yada écrit son nom'); process.exit(ko ? 1 : 0);
})();
