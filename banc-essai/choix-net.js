/* ====== BANC « LA CASE S'ENFONCE ET REMONTE EN ROUGE » (v433) ======
   « Pour les différents modes, l'animation des boutons : si je passe de toute
     la Bible à l'Ancien Testament, l'animation qui se fait est absolument
     dégueulasse. Lorsque j'appuie sur le bouton, ça passe directement à une
     animation simple, cohérente, sans pour autant avoir une animation du rouge
     qui se déplace. » (Taylor)
   Il remplace glisse-choix.js (v431), qui exigeait l'inverse.
   Pour chaque famille de choix, sur iPhone et sur Android, un vrai doigt posé
   puis levé, et chaque image enregistrée :
     1. le doigt posé, la case descend dans son rebord : même largeur, le bas ne
        bouge pas, aucune couleur ne change encore ;
     2. à chaque image, UNE seule case est choisie — jamais deux, jamais zéro —
        et le passage se fait dans la même image ;
     3. aucun rouge ne voyage : rien de corail dans la rangée hors de la case
        choisie, et une case n'a que deux teintes (avant, après), pas de fondu ;
     4. une demi-seconde après, elle est revenue à sa place exacte ;
     5. deux touchers coup sur coup : le second l'emporte ;
     6. aucune erreur.
   Usage : node banc-essai/choix-net.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 380) + ')' : '')); };
const SOLO = "state.mode='solo'; state.revision=false; state.livre=null; state.lengthKey='courte'; state.timerKey='15'; state.themeKey='tout'; state.screen='setup'; render();";
const SALON = "net.isHost=true; net.code='42CJ'; net.joueurs={a:{id:'a',name:'Ana',color:'#E8734C',score:0,idx:0,done:false,gone:false,vu:Date.now()}}; net.lengthKey='normale'; net.themeKey='tout'; net.livre=null; majAdversaire(); state.screen='online-room'; render();";
const FAMILLES = [
  { nom: 'Solo · durée', ouvrir: SOLO, groupe: '[data-group="len"]', de: 'courte', vers: 'longue', classe: 'active' },
  { nom: 'Solo · chrono', groupe: '[data-group="tmr"]', de: '15', vers: 'off', classe: 'active' },
  { nom: 'Solo · testament', groupe: '[data-group="theme"]', de: 'tout', vers: 'at', classe: 'active' },
  { nom: 'Groupe · durée', ouvrir: "state.mode='group'; state.revision=false; state.lengthKey='normale'; state.screen='setup'; render();", groupe: '[data-group="len"]', de: 'normale', vers: 'courte', classe: 'active' },
  { nom: 'En ligne · durée', ouvrir: SALON, groupe: '[data-rgroup="len"]', de: 'normale', vers: 'longue', classe: 'sel' },
  { nom: 'En ligne · livres', groupe: '[data-rgroup="theme"]', de: 'tout', vers: 'at', classe: 'sel' },
  { nom: 'Un livre', ouvrir: "state.mode='solo'; state.livre='Genèse'; state.screen='setup'; render(); setTimeout(()=>ouvrirLivreLocal(), 60);", groupe: '#livreVeil .bk-choix', de: '0', vers: '2', classe: 'sel', attendre: '#livreVeil .bk-choix[data-k="2"]', part: true },
];
async function appareil(nav, nom, ua) {
  const lignes = [];
  const dire = (q, b, d) => lignes.push([q, b, d]);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(p);
  const poser = (x, y) => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  const lever = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  for (const f of FAMILLES) {
    if (f.ouvrir) await p.evaluate(f.ouvrir);
    if (f.attendre) await p.waitForSelector(f.attendre, { timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(f.ouvrir ? 800 : 150);
    const r0 = await p.evaluate(([g, de, vers, c]) => { const a = document.querySelector(g + '[data-k="' + de + '"]'), b = document.querySelector(g + '[data-k="' + vers + '"]');
      if (!a || !b || !a.classList.contains(c) || b.classList.contains(c)) return null; const r = b.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, [f.groupe, f.de, f.vers, f.classe]);
    if (!r0) { dire(f.nom + ' : état de départ', false, 'cases introuvables'); continue; }
    await p.evaluate(([g, vers, c]) => {
      const im = window.__im = []; const fin = performance.now() + 1500;
      const pas = () => {
        const tous = [...document.querySelectorAll(g)], b = tous.find(e => e.dataset.k === vers);
        if (b && !b.closest('.closing')) { const cs = getComputedStyle(b), r = b.getBoundingClientRect();
          const coupe = (() => { const m = /path\(evenodd, "([^"]+)"/.exec(cs.clipPath); if (!m) return 0; const face = m[1].split('M').pop(); return b.offsetHeight - Math.max(...[...face.matchAll(/A([^A-Z]+)/g)].map(x => x[1].trim().split(/[\s,]+/).map(Number).pop())); })();   // (v444) la face, tracé 3 de la découpe
          const teinte = (e) => { const s = getComputedStyle(e); return s.backgroundImage + s.backgroundColor + s.color; };
          im.push({ choisies: tous.filter(e => e.classList.contains(c)).map(e => e.dataset.k).join(), haut: r.top, bas: r.bottom - coupe, l: r.width, teintes: tous.map(teinte), intrus: document.querySelectorAll('.glisse-choix, .gc-copie').length, doigt: window.__doigt || 0 }); }
        if (performance.now() < fin) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }, [f.groupe, f.vers, f.classe]);
    const x = r0.x + r0.w / 2, y = r0.y + r0.h / 2;
    await poser(x, y); await p.waitForTimeout(190);
    const nAvant = await p.evaluate(() => window.__im.length);
    await lever(); await p.waitForTimeout(f.part ? 300 : 620);
    const im = await p.evaluate(() => window.__im);
    const avant = im.slice(0, nAvant), pose = avant[avant.length - 1], der = im[im.length - 1];
    dire(f.nom + ' · 1. elle descend dans son rebord, sans changer de taille ni de couleur', pose && pose.haut - r0.y >= 1.9 && pose.haut - r0.y <= 5 && Math.abs(pose.bas - (r0.y + r0.h)) <= 0.6 && im.every(i => Math.abs(i.l - r0.w) < 0.6) && new Set(avant.map(i => i.teintes.join())).size === 1,
      pose && JSON.stringify({ descend: +(pose.haut - r0.y).toFixed(2), bas: +(pose.bas - r0.y - r0.h).toFixed(2) }));
    const suites = im.map(i => i.choisies).filter((v, k, t) => v !== t[k - 1]);
    dire(f.nom + ' · 2. une seule case choisie à chaque image, l\'échange dans la même', suites.join(' > ') === f.de + ' > ' + f.vers, suites.join(' > '));
    const teintes = im[0].teintes.map((_, k) => new Set(im.map(i => i.teintes[k])).size);
    dire(f.nom + ' · 3. aucun rouge ne voyage, aucune teinte ne se fond', im.every(i => i.intrus === 0) && Math.max(...teintes) <= 2 && teintes.filter(n => n === 2).length === 2, 'teintes par case ' + teintes.slice(0, 6).join(','));
    if (!f.part) dire(f.nom + ' · 4. revenue à sa place exacte', Math.abs(der.haut - r0.y) < 0.1 && Math.abs(der.bas - r0.y - r0.h) < 0.1, (der.haut - r0.y).toFixed(2));
    else { await p.waitForTimeout(700); dire(f.nom + ' · 4. le livre est pris, la page est repartie', await p.evaluate(() => state.livre === 'Lévitique' && !document.querySelector('#livreVeil:not(.closing)'))); }
  }
  await p.evaluate(() => document.querySelectorAll('.sheet-veil').forEach(e => e.remove())); await p.evaluate(SOLO); await p.waitForTimeout(700);
  const c = await p.evaluate(() => ['nt', 'at'].map(k => { const r = document.querySelector('[data-group="theme"][data-k="' + k + '"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }));
  await p.touchscreen.tap(...c[0]); await p.touchscreen.tap(...c[1]); await p.waitForTimeout(500);
  const fin = await p.evaluate(() => [[...document.querySelectorAll('[data-group="theme"].active')].map(e => e.dataset.k).join(), state.themeKey, [...document.querySelectorAll('[data-group="theme"]')].map(e => getComputedStyle(e).translate + getComputedStyle(e).clipPath).join()]);
  dire('5. deux touchers coup sur coup : le second l\'emporte, tout est revenu en place', fin[0] === 'at' && fin[1] === 'at' && /^(nonenone,?)+$/.test(fin[2]), JSON.stringify(fin));
  dire('6. aucune erreur', errs.length === 0, errs.slice(0, 2).join(' | '));
  await ctx.close();
  console.log('\n  — ' + nom); lignes.forEach(l => dit(...l));
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await appareil(nav, 'iPhone', IOS); await appareil(nav, 'Android', AND);
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  Tout est bon.');
  process.exit(ko ? 1 : 0);
})();
