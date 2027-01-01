/* ====== BANC « AUCUN FILET ENTRE DEUX ÉCRANS » (v433) ======
   « Lorsque je suis à l'accueil et que je décide d'aller dans le parcours, ça
     fait comme un léger filet transparent qui fait une petite ligne. Que ça
     soit parfaitement propre. » (Taylor)
   Une brume (ou n'importe quel fond d'écran) qui n'est pas à zéro au bord de
   son écran dessine une ligne droite dès que l'écran glisse. On regarde donc ce
   que chaque écran peint SUR SES BORDS, tout contenu caché : le décor seul,
   puis le décor avec l'écran ; l'écart doit être nul sur les deux bords.
   Usage : node banc-essai/filet.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 300) + ')' : '')); };
const ECRANS = [
  ['Accueil', "state.screen='mode'; render();"], ['Parcours', "allerOnglet('parcours');"], ['Jeux', "allerOnglet('jeux');"], ['Groupes', "allerOnglet('groupes');"],
  ['Solo', "state.mode='solo'; state.revision=false; state.screen='setup'; render();"], ['En ligne', "state.screen='online'; render();"],
  ['Profil', "state.screen='profile'; render();"],
  ['Résultats', "state.mode='solo'; startGame(); state.answers=state.answers||[]; state.screen='end'; render();"],
];
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  const lire = (a, b) => p.evaluate(async ([a, b]) => { const g = async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height); };
    const A = await g(a), B = await g(b), W = A.width; const col = (X) => { let m = 0; for (let y = 0; y < A.height; y++) { const k = (y * W + X) * 4; m = Math.max(m, Math.abs(A.data[k] - B.data[k]), Math.abs(A.data[k + 1] - B.data[k + 1]), Math.abs(A.data[k + 2] - B.data[k + 2])); } return m; };
    return { bords: [col(0), col(1), col(W - 2), col(W - 1)], milieu: col(W >> 1) }; }, [a, b]);
  let brumes = 0;
  const mesurer = async () => {
    /* On écarte l'écran de 60 px : ses bords entrent dans la photo. */
    await p.evaluate(() => { document.getElementById('filetStyle')?.remove(); const s = document.createElement('style'); s.id = 'filetStyle'; s.textContent = '*, *::before, *::after{ animation-play-state:paused !important; } #app > .screen :not(.hero):not(.accueil):not(.end-hero):not(.online-hero):not(.profile-card){ visibility:hidden !important; } .hero > *, .end-hero > *, .online-hero > *, .profile-card > *{ visibility:hidden !important; } #barreBas, .toast, #achToast{ visibility:hidden !important; }'; document.head.appendChild(s); });
    await p.waitForTimeout(150);
    const avec = (await p.screenshot()).toString('base64');
    await p.evaluate(() => { const s = document.querySelector('#app > .screen:not(.screen-exit)'); s.style.visibility = 'hidden'; document.getElementById('filetStyle').textContent += ' #app > .screen, #app > .screen *, #app > .screen *::before, #app > .screen *::after{ visibility:hidden !important; }'; });
    await p.waitForTimeout(150);
    const sans = (await p.screenshot()).toString('base64');
    const r = await lire(avec, sans);
    await p.evaluate(() => { document.getElementById('filetStyle').remove(); const s = document.querySelector('#app > .screen:not(.screen-exit)'); if (s) s.style.removeProperty('visibility'); });
    return r;
  };
  const temoin = async () => { await p.evaluate(ECRANS[0][1]); await p.waitForTimeout(1300); await p.evaluate(() => { const s = document.createElement('style'); s.id = 'temoinBrume'; s.textContent = '.accueil > .hero::before{ content:""; position:absolute; z-index:-1; left:-1rem; right:-1rem; top:30%; bottom:-14%; background:rgba(200,220,240,0.9); }'; document.head.appendChild(s); }); return mesurer(); };
  for (const [nom, aller] of ECRANS) {
    await p.evaluate(aller); await p.waitForTimeout(1300);
    const r = await mesurer(); if (r.milieu > 4) brumes++;
    dit(nom + ' : rien n\'est peint sur ses bords', Math.max(...r.bords) <= 2, 'bords ' + r.bords.join(' ') + ', milieu ' + r.milieu);
  }
  /* (v436) Le fond est uni : plus aucune brume derrière un écran. Et pour être sûr que la mesure en verrait une,
     on en pose une fausse sur l'Accueil, coupée net aux bords : elle doit la voir, au milieu et sur les bords. */
  dit('le fond uni : plus rien n\'est peint derrière le contenu d\'un écran', brumes === 0, brumes + ' écran(s)');
  const t = await temoin(); dit('la mesure verrait une brume (témoin posé exprès)', t.milieu > 4 && Math.max(...t.bords) > 2, JSON.stringify(t));
  dit('aucune erreur', errs.length === 0, errs.slice(0, 2).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  Tout est bon.');
  process.exit(ko ? 1 : 0);
})();
