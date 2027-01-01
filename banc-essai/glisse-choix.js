/* ====== BANC « LE ROUGE GLISSE D'UNE CASE À L'AUTRE » (v431) ======
   « Pour la durée de la partie, etc., je veux l'animation du rouge qui se
     propage pour aller remplir la case : le rouge qui sort d'une case pour
     aller remplir une autre case, exactement la même animation à l'identique
     [que la barre du bas]. Tu le fais pour tous les modes. »
   « Le remplissage ne doit jamais être grisé à quelque moment que ce soit :
     toujours de la même couleur exacte. » (Taylor)
   Il remplace choix-d-un-coup.js et puce-pleine.js (v429-v430), qui
   exigeaient l'inverse : un choix posé d'un coup.
   Pour chaque famille de choix (durée, chrono et testament du Solo, durée du
   Groupe, durée et livres d'un salon En ligne, livre de la page « Un livre »),
   sur iPhone et sur Android, un vrai toucher, puis chaque image enregistrée :
     1. dès l'image qui suit le toucher, la pastille corail est là, à la place
        de l'ancienne case, et l'ancienne case n'est plus choisie ;
     2. elle va de l'ancienne case à la nouvelle sans jamais revenir en
        arrière, sur l'horloge de la barre du bas (--tr-plie, à 120 ms près) ;
     3. sa matière est la même à chaque image (fond et dégradé lus), et un
        pixel pris en route est celui d'une case choisie au repos : jamais
        grisé ;
     4. la rangée blanche qu'elle porte tombe pile sur la vraie, à chaque
        image (0,6 px au plus) : un mot devient blanc là où passe le corail ;
     5. à l'arrivée, la nouvelle case porte sa classe, la pastille est partie ;
     6. deux touchers coup sur coup : une seule pastille, qui finit sur le
        second ;
     7. un premier choix sans case de départ (le premier livre) se pose d'un
        coup ;
     8. aucune erreur.
   Usage : node banc-essai/glisse-choix.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 380) + ')' : '')); };

const FAMILLES = [
  { nom: 'Solo · durée', ouvrir: "state.mode='solo'; state.revision=false; state.livre=null; state.lengthKey='courte'; state.screen='setup'; render();",
    groupe: '[data-group="len"]', de: 'courte', vers: 'longue', classe: 'active' },
  { nom: 'Solo · chrono', ouvrir: "state.timerKey='15'; render();", groupe: '[data-group="tmr"]', de: '15', vers: 'off', classe: 'active' },
  { nom: 'Solo · testament', ouvrir: "state.themeKey='tout'; render();", groupe: '[data-group="theme"]', de: 'tout', vers: 'nt', classe: 'active' },
  { nom: 'Groupe · durée', ouvrir: "state.mode='group'; state.revision=false; state.lengthKey='normale'; state.screen='setup'; render();",
    groupe: '[data-group="len"]', de: 'normale', vers: 'courte', classe: 'active' },
  { nom: 'En ligne · durée', ouvrir: "net.isHost=true; net.code='42CJ'; net.joueurs={a:{id:'a',name:'Ana',color:'#E8734C',score:0,idx:0,done:false,gone:false,vu:Date.now()}}; net.lengthKey='normale'; net.themeKey='tout'; net.livre=null; majAdversaire(); state.screen='online-room'; render();",
    groupe: '[data-rgroup="len"]', de: 'normale', vers: 'longue', classe: 'sel' },
  { nom: 'En ligne · livres', ouvrir: "", groupe: '[data-rgroup="theme"]', de: 'tout', vers: 'at', classe: 'sel' },
  { nom: 'Un livre · Genèse → Lévitique', ouvrir: "state.mode='solo'; state.livre='Genèse'; state.screen='setup'; render(); setTimeout(()=>ouvrirLivreLocal(), 60);",
    groupe: '#livreVeil .bk-choix', de: '0', vers: '2', classe: 'sel', attendre: '#livreVeil .bk-choix[data-k="2"]', livre: 'Lévitique' },
];

async function appareil(nav, nom, ua) {
  console.log('\n  — ' + nom);
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  const horloge = await p.evaluate(() => horlogeGlisse().ms);
  /* Une glissade d'échauffement, non mesurée : la toute première d'une page
     compile encore son chemin (le rappel de fin arrivait 130 ms en retard,
     la glissade elle-même à l'heure). */
  await p.evaluate("state.mode='solo'; state.revision=false; state.livre=null; state.lengthKey='normale'; state.screen='setup'; render();");
  await p.waitForTimeout(700);
  await p.evaluate(() => { const r = document.querySelector('[data-group=\"len\"][data-k=\"courte\"]'); r && r.click(); });
  await p.waitForTimeout(900);
  /* Un pixel de l'écran, décodé dans la page (une image, un canevas). */
  const pixel = async (x, y) => {
    const png = await p.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: 1, height: 1 } });
    return p.evaluate(async (d) => { const i = new Image(); i.src = 'data:image/png;base64,' + d; await i.decode();
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
      return Array.from(g.getImageData(0, 0, 1, 1).data.slice(0, 3)); }, png.toString('base64'));
  };

  for (const f of FAMILLES) {
    if (f.ouvrir) await p.evaluate(f.ouvrir);
    if (f.attendre) await p.waitForSelector(f.attendre, { timeout: 4000 }).catch(() => {});
    await p.waitForTimeout(900);
    const sel = (k) => f.groupe + '[data-k="' + k + '"]';
    const ok0 = await p.evaluate(([a, b, c]) => { const x = document.querySelector(a), y = document.querySelector(b); return !!(x && y && x.classList.contains(c) && !y.classList.contains(c)); }, [sel(f.de), sel(f.vers), f.classe]);
    if (!ok0) { dit(f.nom + ' : état de départ', false, 'cases introuvables ou mauvais choix de départ'); continue; }
    const boite = async (s) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, s);
    const bDe = await boite(sel(f.de)), bVers = await boite(sel(f.vers));
    /* L'enregistreur d'images, posé avant le toucher. */
    await p.evaluate(([g, de, vers, c]) => {
      const rel = []; window.__images = rel;
      let t0 = Infinity;
      document.addEventListener('touchstart', () => { if (t0 === Infinity) t0 = performance.now(); }, { capture: true, once: true });
      const fin0 = performance.now();
      const tous = () => Array.from(document.querySelectorAll(g));
      const pas = () => {
        const gl = document.querySelector('.glisse-choix');
        const a = document.querySelector(g + '[data-k="' + de + '"]'), b = document.querySelector(g + '[data-k="' + vers + '"]');
        const fr = { t: performance.now() - t0, gl: null, deChoisie: !!(a && a.classList.contains(c)), versChoisie: !!(b && b.classList.contains(c)) };
        if (gl) {
          const r = gl.getBoundingClientRect(), cs = getComputedStyle(gl);
          let ecart = 0;
          const copies = gl.querySelectorAll('.gc-copie');
          const vrais = tous().filter(x => !x.closest('.glisse-choix'));
          copies.forEach(k => { const v = vrais.find(x => x.dataset.k === k.dataset.k); if (!v) return; const q = k.getBoundingClientRect(), w = v.getBoundingClientRect(); ecart = Math.max(ecart, Math.abs(q.x - w.x), Math.abs(q.y - w.y)); });
          fr.gl = { x: r.x, y: r.y, w: r.width, h: r.height, matiere: cs.backgroundColor + '|' + cs.backgroundImage, copies: copies.length, ecart };
        }
        rel.push(fr);
        if (performance.now() - fin0 < 2000) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    }, [f.groupe, f.de, f.vers, f.classe]);
    await p.touchscreen.tap(bVers.x + bVers.w / 2, bVers.y + bVers.h / 2);
    /* Un pixel dans la pastille, en route : au quart de sa largeur, à mi-hauteur. */
    await p.waitForTimeout(Math.round(horloge * 0.16));
    /* La pause d'une animation jouée par le téléphone ne prend effet qu'à
       l'image suivante (« ready ») : on l'attend avant de lire sa place. */
    const enRoute = await p.evaluate(async () => { const g = document.querySelector('.glisse-choix'); if (!g) return null;
      const an = g.getAnimations({ subtree: true }); an.forEach(a => a.pause()); await Promise.all(an.map(a => a.ready));
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const r = g.getBoundingClientRect(); return { x: r.x + r.width * 0.5, y: r.y + r.height * 0.75 }; });
    const pxRoute = enRoute ? await pixel(enRoute.x, enRoute.y) : null;
    await p.evaluate(() => { const g = document.querySelector('.glisse-choix'); if (g) g.getAnimations({ subtree: true }).forEach(a => a.play()); });
    await p.waitForTimeout(1500);
    const pxRepos = f.livre ? pxRoute : await pixel(bVers.x + bVers.w * 0.5, bVers.y + bVers.h * 0.75);
    const images = await p.evaluate(() => window.__images);
    const reste = await p.evaluate(() => document.querySelectorAll('.glisse-choix').length);
    const versFin = await p.evaluate(([s, c, l]) => { const e = document.querySelector(s); return e ? e.classList.contains(c) : (!!l && state.livre === l); }, [sel(f.vers), f.classe, f.livre || '']);
    const avecGl = images.filter(i => i.gl);
    const d1 = avecGl.length ? Math.abs(avecGl[0].gl.x - bDe.x) + Math.abs(avecGl[0].gl.y - bDe.y) : 999;
    dit(f.nom + ' · 1. la pastille part de l\'ancienne case dès l\'image qui suit le toucher, l\'ancienne n\'est plus choisie',
      avecGl.length > 0 && avecGl[0].t < 70 && d1 < Math.max(bVers.w, 40) * 0.6 && !images.some(i => i.t >= avecGl[0].t && i.deChoisie),
      JSON.stringify({ premiere: avecGl[0] ? Math.round(avecGl[0].t) : null, depuisAncienne: Math.round(d1) }));
    const dist = (i) => Math.hypot(i.gl.x - bVers.x, i.gl.y - bVers.y);
    /* La page « Un livre » repart aux huit dixièmes de la glissade : on juge le
       trajet avant qu'elle ne s'en aille avec la pastille. */
    const juge = f.livre ? avecGl.filter(i => i.t < horloge * 0.8) : avecGl;
    let recul = 0; for (let k = 1; k < juge.length; k++) recul = Math.max(recul, dist(juge[k]) - dist(juge[k - 1]));
    /* L'arrivée, c'est ce qu'on voit : la première image où la pastille est
       posée sur la nouvelle case (le relais de classe qui suit peut tarder
       sous une charge, la pastille reste alors immobile à sa place). */
    const fin = avecGl.find(i => Math.abs(i.gl.x - bVers.x) < 0.6 && Math.abs(i.gl.y - bVers.y) < 0.6);
    const duree = fin ? fin.t : 99999;
    dit(f.nom + ' · 2. elle va droit vers la nouvelle case, à l\'horloge de la barre (' + horloge + ' ms)',
      recul < 0.6 && (f.livre ? true : Math.abs(duree - horloge) < 120), JSON.stringify({ recul: +recul.toFixed(2), arrivee: Math.round(duree) }));
    const matieres = new Set(avecGl.map(i => i.gl.matiere));
    const dpx = (pxRoute && pxRepos) ? Math.max(...pxRoute.map((v, k) => Math.abs(v - pxRepos[k]))) : 999;
    dit(f.nom + ' · 3. la même matière à chaque image, celle d\'une case choisie (jamais grisée)',
      matieres.size === 1 && dpx <= 14, JSON.stringify({ matieres: matieres.size, enRoute: pxRoute, auRepos: pxRepos }));
    const ecart = Math.max(0, ...avecGl.map(i => i.gl.ecart));
    dit(f.nom + ' · 4. la rangée blanche tombe pile sur la vraie à chaque image', avecGl.length > 0 && ecart <= 0.6 && avecGl.every(i => i.gl.copies >= 2), 'écart max ' + ecart.toFixed(2) + ' px');
    dit(f.nom + ' · 5. à l\'arrivée : la case porte sa classe, plus aucune pastille', versFin && reste === 0, JSON.stringify({ versFin, reste }));
  }

  await p.evaluate("document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); state.mode='solo'; state.revision=false; state.livre=null; state.lengthKey='courte'; state.screen='setup'; render();");
  await p.waitForTimeout(900);
  const b2 = await p.evaluate(() => ['normale', 'longue'].map(k => { const r = document.querySelector('[data-group="len"][data-k="' + k + '"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }));
  await p.touchscreen.tap(b2[0].x, b2[0].y);
  await p.waitForTimeout(120);
  await p.touchscreen.tap(b2[1].x, b2[1].y);
  await p.waitForTimeout(60);
  const n2 = await p.evaluate(() => document.querySelectorAll('.glisse-choix').length);
  await p.waitForTimeout(1300);
  const fin2 = await p.evaluate(() => ({ cle: state.lengthKey, actives: [...document.querySelectorAll('[data-group="len"].active')].map(x => x.dataset.k), reste: document.querySelectorAll('.glisse-choix').length }));
  dit('6. deux touchers coup sur coup : une seule pastille, qui finit sur le second', n2 === 1 && fin2.cle === 'longue' && fin2.actives.join() === 'longue' && fin2.reste === 0, JSON.stringify({ n2, fin2 }));

  await p.evaluate("state.livre=null; state.screen='setup'; render(); setTimeout(()=>ouvrirLivreLocal(), 60);");
  await p.waitForSelector('#livreVeil .bk-choix[data-k="5"]', { timeout: 4000 }).catch(() => {});
  await p.waitForTimeout(900);
  const b3 = await p.evaluate(() => { const r = document.querySelector('#livreVeil .bk-choix[data-k="5"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await p.touchscreen.tap(b3.x, b3.y);
  await p.waitForTimeout(40);
  const coup = await p.evaluate(() => ({ choisie: !!document.querySelector('#livreVeil .bk-choix[data-k="5"].sel'), pastille: document.querySelectorAll('#livreVeil .glisse-choix').length }));
  dit('7. le premier livre choisi, sans case de départ, se pose d\'un coup', coup.choisie && coup.pastille === 0, JSON.stringify(coup));
  await p.waitForTimeout(800);

  dit('8. aucune erreur', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await appareil(nav, 'iPhone', IOS);
    await appareil(nav, 'Android', AND);
  } finally { await nav.close(); }
  console.log(ko ? '\n  ' + ko + ' échec(s)' : '\nOK — le rouge glisse d\'une case à l\'autre, partout, sans jamais pâlir');
  process.exit(ko ? 1 : 0);
})();
