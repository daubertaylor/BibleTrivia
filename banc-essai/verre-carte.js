/* ====== BANC « LE VERRE D'UN ÉCRAN QUI NE DÉFILE PAS » (v385) ======
   « Pour ce qui est de la partie jeu, le temps d'affichage lors d'une
     transition, il est pas bon. En fait, l'affichage s'affiche après la
     transition. Il y a un décalage, il faut que ça soit parfaitement affiché
     à tout moment. »
   Sur iPhone, Safari découpe en tuiles toute couche de plus de 1 280 points
   de côté (1 024 quand la mémoire manque), et ne les peint qu'au fil du
   glissement que le téléphone joue seul : le verre des cartes de l'écran qui
   arrive — une couche de 546 x 1 688 points par carte — se peignait en
   retard. Ce banc ne peut pas filmer Safari ; il vérifie ce dont Safari a
   besoin pour tout peindre avant la première image :
     1. sur chaque écran qui ne défile pas (Accueil, Jeux, Groupes, Mode
        Solo, Mode Groupe, Combien ?, Range les livres, Progression), la
        couche de verre de chaque carte a la taille de sa carte (un pixel de
        plus tout autour) — aucune ne dépasse 1 024 points ;
     2. au repos, le verre de chaque carte est le même, au pixel, qu'avec la
        grande couche (Accueil, Jeux, Mode Groupe) ;
     3. PENDANT le glissement de l'Accueil aux Jeux, dès la première image :
        aucune couche de l'écran qui arrive (son verre, l'écran lui-même) ne
        dépasse 1 024 points ;
     4. et rien n'est recalé pendant le glissement ni à l'arrivée : aucune
        écriture sur le verre de l'écran qui arrive ;
     5. un écran qui défile (le Parcours) prend la grande couche dès qu'on
        le fait défiler, et elle glisse à l'inverse de la page pour que le
        décor reste fixe ;
     6. un écran qui se met à déborder garde le verre de ses cartes tant
        qu'on ne le fait pas défiler, prend la grande couche dès qu'il défile,
        et rend celui de ses cartes quand il tient de nouveau ;
     7. une carte dont le contenu est réécrit (la ligne de Verset en
        morceaux, à chaque morceau touché) retrouve aussitôt son verre, à sa
        taille — il disparaissait (vu en plein geste) ;
     8. aucune erreur.
   Usage : node banc-essai/verre-carte.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const SEUIL = 1024;
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

/* Le verre des cartes de l'écran posé. Les tailles dans le repère de la carte
   (offsetWidth/Height) : c'est la taille de la couche pour le moteur
   graphique, même quand la carte est mise à l'échelle (le verset de
   l'Accueil). */
const releve = () => {
  const ecran = [...document.querySelectorAll('#app > .screen')].pop();
  return [...ecran.querySelectorAll('.has-gs')].map(el => {
    const gs = el.querySelector(':scope > .gs'); if (!gs || gs.classList.contains('gs-plein') || getComputedStyle(gs).display === 'none') return null;
    const r = el.getBoundingClientRect();
    return { nom: (el.className.split(' ').filter(c => c && c !== 'has-gs')[0] || el.tagName), carte: gs.classList.contains('gs-carte'),
      mode: gs.classList.contains('gs-carte') ? 'carte' : (/translate3d/.test(gs.style.transform) ? 'grande' : (r.bottom < -200 || r.top > innerHeight + 200 ? 'hors champ' : '?')),
      gw: gs.offsetWidth, gh: gs.offsetHeight, dw: gs.offsetWidth - el.offsetWidth, dh: gs.offsetHeight - el.offsetHeight,
      rect: [Math.round(r.left) + 3, Math.round(r.top) + 3, Math.round(r.right) - 3, Math.round(r.bottom) - 3] };
  }).filter(Boolean);
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
    Element.prototype.requestFullscreen = function () { return Promise.reject(new Error('hors sujet')); };
  });
  /* Une page neuve pour chaque épreuve : aucune ne dépend de ce qu'une autre a laissé. */
  const ouvrir = async () => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    /* (v429) Le verre est coupé (VERRE = false) : ce banc mesure son moteur
       (couches .gs, photo calée, couche pleine) — sans verre, il est sans
       objet. Il reprend tout seul si le verre revient. */
    if (await p.evaluate(() => typeof VERRE !== 'undefined' && !VERRE)) { console.log('  OK — le verre est coupé (VERRE = false) : banc du moteur de verre sans objet'); await nav.close(); process.exit(0); }
    await p.waitForTimeout(1500);
    return p;
  };
  /* Deux photos lues dans une toile (comme clignote.js) : l'écart, carte par carte. */
  const lecteur = await ctx.newPage();
  const ecart = (a, b, rects, k) => lecteur.evaluate(async ([a, b, rects, k]) => {
    const lire = async (b64) => { const im = new Image(); await new Promise(r => { im.onload = r; im.src = 'data:image/png;base64,' + b64; });
      const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
      return { w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
    const A = await lire(a), B = await lire(b);
    let n = 0, total = 0, max = 0;
    for (const [x0, y0, x1, y1] of rects) for (let y = Math.max(0, Math.floor(y0 * k)); y < Math.min(A.h, y1 * k); y++) for (let x = Math.max(0, Math.floor(x0 * k)); x < Math.min(A.w, x1 * k); x++) {
      const i = (y * A.w + x) * 4; const d = Math.max(Math.abs(A.d[i] - B.d[i]), Math.abs(A.d[i + 1] - B.d[i + 1]), Math.abs(A.d[i + 2] - B.d[i + 2]));
      total++; if (d > 3) n++; if (d > max) max = d; }
    return { total, n, max };
  }, [a.toString('base64'), b.toString('base64'), rects, k]);

  try {
    /* ---- 1, 2 ---- */
    const p = await ouvrir();
    const ECRANS = [
      ['Accueil', () => {}, true],
      ['Jeux', () => allerOnglet('jeux'), true],
      ['Groupes', () => allerOnglet('groupes')],
      ['Mode Solo', () => { allerOnglet('accueil'); selectMode('solo'); }],
      ['Mode Groupe', () => { state.teams = [{ name: 'Joueur 1' }, { name: 'Joueur 2' }, { name: 'Joueur 3' }]; selectMode('group'); }, true],
      ['Combien ?', () => lancerJeu('combien')],
      ['Range les livres', () => lancerJeu('livres')],
      ['Progression', () => { state.screen = 'profile'; render(); }],
    ];
    const trop = [], grandes = [], vus = [], pareils = [];
    for (const [nom, f, comparer] of ECRANS) {
      await p.evaluate(`(${f.toString()})()`);
      await p.waitForTimeout(1600);
      const tient = await p.evaluate(() => { const a = document.getElementById('app'); return a.scrollHeight <= a.clientHeight + 1; });
      const l = await p.evaluate(releve);
      vus.push(nom + ' ' + l.length + (tient ? '' : ' (défile)'));
      if (!tient) continue;
      l.forEach(s => {
        if (!s.carte || s.dw !== 2 || s.dh !== 2) trop.push(nom + ' · ' + s.nom + ' ' + s.gw + 'x' + s.gh);
        if (s.gw > SEUIL || s.gh > SEUIL) grandes.push(nom + ' · ' + s.nom + ' ' + s.gw + 'x' + s.gh);
      });
      if (!comparer) continue;
      /* 2 : la même image, carte par carte, avec la grande couche — on la
         force sans rien déplacer (l'écran est dit « qui déborde »), animations
         figées le temps des deux photos. */
      await p.evaluate(() => { window.__figees = document.getAnimations().filter(a => a.playState === 'running'); window.__figees.forEach(a => a.pause()); });
      const a = await p.screenshot();
      const mode = await p.evaluate(() => { if (typeof ecranQuiTient !== 'function') return 'sans couche à la taille des cartes';
        window.__tient = ecranQuiTient; ecranQuiTient = () => false; document.querySelectorAll('.has-gs').forEach(el => { el._carteSt = -1; }); glassRelayout(); queueGlassSync();
        return [...new Set([...[...document.querySelectorAll('#app > .screen')].pop().querySelectorAll('.has-gs > .gs:not(.gs-plein)')].map(g => /translate3d/.test(g.style.transform) && !g.classList.contains('gs-carte') ? 'grande' : 'autre'))].join(); });
      await p.waitForTimeout(250);
      const b = await p.screenshot();
      await p.evaluate(() => { if (window.__tient) ecranQuiTient = window.__tient; glassRelayout(); queueGlassSync(); (window.__figees || []).forEach(a => { try { a.play(); } catch (e) {} }); window.__figees = null; });
      await p.waitForTimeout(250);
      const rects = l.filter(s => s.carte).map(s => s.rect);
      const e = await ecart(a, b, rects, 3);
      pareils.push({ nom, cartes: rects.length, mode, ...e });
    }
    dit('1. écrans qui ne défilent pas : le verre de chaque carte a la taille de sa carte (+1 px tout autour), aucune couche au-delà de ' + SEUIL + ' points',
      trop.length === 0 && grandes.length === 0, trop.length || grandes.length ? [...new Set([...trop, ...grandes])].slice(0, 6).join(' | ') : vus.join(', '));
    dit('2. au repos, le verre de chaque carte est le même au pixel qu\'avec la grande couche (Accueil, Jeux, Mode Groupe)',
      pareils.length === 3 && pareils.every(c => c.cartes >= 3 && c.mode === 'grande' && c.total > 50000 && c.n / c.total < 0.001 && c.max <= 12), JSON.stringify(pareils));
    await p.close();

    /* ---- 3, 4 : le glissement de l'Accueil aux Jeux ---- */
    const p2 = await ouvrir();
    const film = await p2.evaluate(() => new Promise(res => {
      const images = [], ecrits = [];
      allerOnglet('jeux');
      const ecran = [...document.querySelectorAll('#app > .screen')].pop();
      const t0 = performance.now();
      const obs = new MutationObserver(ms => ms.forEach(m => { if (m.target.classList && m.target.classList.contains('gs') && ecran.contains(m.target)) ecrits.push(Math.round(performance.now() - t0)); }));
      ecran.querySelectorAll('.gs').forEach(g => obs.observe(g, { attributes: true, attributeFilter: ['style', 'class'] }));
      const image = () => {
        const gs = [...ecran.querySelectorAll('.gs')].filter(g => getComputedStyle(g).display !== 'none').map(g => [g.offsetWidth, g.offsetHeight]);
        images.push({ t: Math.round(performance.now() - t0), x: Math.round(ecran.getBoundingClientRect().left), gsMax: gs.reduce((m, v) => Math.max(m, v[0], v[1]), 0), ecranH: ecran.offsetHeight, n: gs.length });
        if (performance.now() - t0 < 900) requestAnimationFrame(image); else { obs.disconnect(); res({ images, ecrits }); }
      };
      requestAnimationFrame(image);
    }));
    const enVol = film.images.filter(i => i.x !== 0);
    dit('3. pendant le glissement de l\'Accueil aux Jeux, dès la première image : aucune couche de l\'écran qui arrive au-delà de ' + SEUIL + ' points (verre et écran)',
      enVol.length >= 3 && enVol.every(i => i.gsMax <= SEUIL && i.ecranH <= SEUIL), enVol.length + ' images en vol · premières : ' + JSON.stringify(enVol.slice(0, 3)));
    dit('4. rien n\'est recalé pendant le glissement ni à l\'arrivée : aucune écriture sur le verre de l\'écran qui arrive', film.ecrits.length === 0,
      film.ecrits.length ? film.ecrits.length + ' écriture(s) à ' + film.ecrits.slice(0, 8).join(', ') + ' ms' : 'aucune, sur ' + film.images.length + ' images');
    await p2.close();

    /* ---- 5 : un écran qui défile prend la grande couche dès qu'il défile ---- */
    const p3 = await ouvrir();
    await p3.evaluate(() => {
      const jour = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      const faites = {}; ['genese', 'exode', 'terre'].forEach((u, i) => { for (let l = 1; l <= 5; l++) faites[u + ':' + l] = jour(-20 + i * 5 + l); });
      localStorage.setItem('bt_parcours', JSON.stringify({ v: 1, faites }));
      allerOnglet('parcours');
    });
    await p3.waitForTimeout(1800);
    const parc = await p3.evaluate(() => new Promise(res => {
      const a = document.getElementById('app'), defile = a.scrollHeight > a.clientHeight + 1;
      a.scrollTop = 0; queueGlassSync();
      setTimeout(() => {
        const gs = [...[...document.querySelectorAll('#app > .screen')].pop().querySelectorAll('.has-gs > .gs:not(.gs-plein)')].filter(g => getComputedStyle(g).display !== 'none' && g.parentNode.getBoundingClientRect().bottom > 0 && g.parentNode.getBoundingClientRect().top < innerHeight);
        const avant = gs.map(g => g.style.transform);
        a.scrollTop = 120; queueGlassSync();
        setTimeout(() => res({ defile, n: gs.length, grandes: gs.filter(g => !g.classList.contains('gs-carte') && /translate3d/.test(g.style.transform) && g.offsetHeight > 1000).length,
          bouge: gs.filter((g, i) => g.style.transform !== avant[i]).length }), 300);
      }, 300);
    }));
    dit('5. un écran qui défile (le Parcours) prend la grande couche dès qu\'on le fait défiler, et elle glisse à l\'inverse de la page',
      parc.defile && parc.n > 0 && parc.grandes === parc.n && parc.bouge === parc.n, JSON.stringify(parc));
    await p3.close();

    /* ---- 6 : un écran qui se met à déborder, puis tient de nouveau ---- */
    const p4 = await ouvrir();
    await p4.evaluate(() => allerOnglet('jeux'));
    await p4.waitForTimeout(1600);
    const modes = () => p4.evaluate(() => [...new Set([...[...document.querySelectorAll('#app > .screen')].pop().querySelectorAll('.has-gs > .gs:not(.gs-plein)')].filter(g => getComputedStyle(g).display !== 'none').map(g => g.classList.contains('gs-carte') ? 'carte' : (/translate3d/.test(g.style.transform) ? 'grande' : '?')))].join());
    const avant = await modes();
    await p4.evaluate(() => { const ecran = [...document.querySelectorAll('#app > .screen')].pop();
      const c = document.createElement('div'); c.className = 'banc-cale'; c.style.height = '900px'; ecran.appendChild(c); glassRelayout(); queueGlassSync(); });
    await p4.waitForTimeout(300);
    const deborde0 = await modes();
    await p4.evaluate(() => { document.getElementById('app').scrollTop = 60; queueGlassSync(); });
    await p4.waitForTimeout(300);
    const deborde = await modes();
    await p4.evaluate(() => { document.querySelectorAll('.banc-cale').forEach(c => c.remove()); document.getElementById('app').scrollTop = 0; glassRelayout(); queueGlassSync(); });
    await p4.waitForTimeout(300);
    const apres = await modes();
    const tailles = await p4.evaluate(releve);
    dit('6. un écran qui se met à déborder garde le verre de ses cartes tant qu\'il ne défile pas, prend la grande couche dès qu\'il défile, et rend celui de ses cartes quand il tient de nouveau',
      avant === 'carte' && deborde0 === 'carte' && deborde === 'grande' && apres === 'carte' && tailles.every(s => s.carte && s.dw === 2 && s.dh === 2), JSON.stringify({ avant, deborde0, deborde, apres }));
    await p4.close();

    /* ---- 7 : une carte réécrite retrouve son verre ---- */
    const p5 = await ouvrir();
    await p5.evaluate(() => lancerJeu('morceaux'));
    await p5.waitForTimeout(1600);
    const ligne = () => p5.evaluate(() => { const l = document.getElementById('jxLigne'), g = l && l.querySelector(':scope > .gs');
      return g ? { carte: g.classList.contains('gs-carte'), dw: g.offsetWidth - l.offsetWidth, dh: g.offsetHeight - l.offsetHeight, pos: /px\s+-?\d+px$/.test(g.style.backgroundPosition) } : null; });
    const l0 = await ligne();
    await p5.locator('#jxZone .jx-bout[data-k="0"]').tap(); await p5.waitForTimeout(500);
    const l1 = await ligne();
    await p5.locator('#jxZone .jx-bout[data-k="1"]').tap(); await p5.waitForTimeout(500);
    const l2 = await ligne();
    const bon = (x) => !!x && x.carte && x.dw === 2 && x.dh === 2 && x.pos;
    dit('7. une carte dont le contenu est réécrit (la ligne du verset, à chaque morceau touché) retrouve aussitôt son verre, à sa taille',
      bon(l0) && bon(l1) && bon(l2), JSON.stringify({ avant: l0, apres1: l1, apres2: l2 }));
    await p5.close();
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('8. aucune erreur', errs.length === 0, errs.join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le verre d\'un écran qui ne défile pas est à la taille de sa carte : rien à peindre en retard');
  process.exit(ko ? 1 : 0);
})();
