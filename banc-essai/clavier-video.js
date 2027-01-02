/* ====== BANC « LE CLAVIER D'ANDROID, COMME SUR LA VIDÉO » (v444) ======
   « Je te montre ce que fait le clavier sur Android […] il faut le corriger un petit peu pour éviter
     qu'il monte un petit peu trop haut, qu'il se recale après. » (Taylor, vidéo d'une discussion.)
   Lu image par image : au toucher, tout l'écran monte de 220 points (l'en-tête sort par le haut), la
   barre d'écriture passe loin au-dessus du clavier, retombe, et se pose 48 points trop haut — la
   hauteur des boutons ■ ● ▼, comptée deux fois. Rejoué ici aux mêmes heures, avec les annonces que
   donne le Chrome d'aujourd'hui en plein écran (CompositorVirtualKeyboardHandler) :
     1. le toucher donne le curseur au champ avec preventScroll (Chrome renonce alors à faire glisser la
        page), une seule fois ; on écrit aussitôt ; un défilement du doigt sur la barre n'ouvre rien ;
     2. première ouverture : la barre se pose juste au-dessus du clavier (ni 48 points trop haut, ni
        dessous), que l'annonce compte la vue entière ou la page sans les boutons ;
     3. ouvertures suivantes : elle monte AVEC le clavier : jamais plus de 14 points derrière lui, jamais
        plus haut que sa place (1 point), toujours dans le même sens ; l'en-tête ne bouge pas ;
     4. aucune place retenue par une version d'avant (48 points trop haut) n'est reprise ;
     5. un clavier à touches est branché, aucun clavier ne monte : la barre redescend, et n'est plus devancée ;
     6. dans une feuille (nouveau sondage) : le champ touché reste visible au-dessus du clavier ;
     9. (v450) « C'est l'affichage qui monte en haut, pas le clavier : un saut bizarre, assez haut, et ça redescend
        tout de suite. » Android fait glisser la fenêtre entière dès que Chrome lui montre un curseur sous le
        clavier (voir ANDROID NE FAIT PLUS MONTER TOUTE LA PAGE) : à aucune image, du premier dixième de seconde à la
        fin, le vrai champ n'est dans la zone du clavier ; une copie identique au pixel monte à sa place, et il n'en
        reste rien ;
    10. (v450) le clavier rangé par le retour d'Android (le champ garde le curseur), puis la barre retouchée : elle
        monte avec lui, comme les autres fois ;
    11. (v450) ce qu'on écrit pendant la montée est là, dans la copie comme dans le champ ;
     7. sur iPhone, rien de tout cela ne s'applique ;
     8. aucune erreur.
   Usage : node banc-essai/clavier-video.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.env.URL_ESSAI || process.argv[2] || 'http://127.0.0.1:8099/index.html';
const CHROME = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const W = 393, H = 873, KB = 310, NAV = 48;
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

/* Le téléphone : la fenêtre, la zone visible et le clavier disent ce que Chrome dit, aux heures de la vidéo. */
const TELEPHONE = ({ ios, H, KB, NAV }) => {
  const ev = new EventTarget(), vk = new EventTarget(); let rect = new DOMRect(0, 0, 0, 0);
  const etat = window.__tel = { fen: H, zone: 0, mode: 'vue', clavier: true, t0: 0, sab: () => {} };
  Object.defineProperty(window, 'innerHeight', { configurable: true, get() { return etat.fen; } });
  const vv = { get width() { return innerWidth; }, get height() { return etat.fen - etat.zone; }, get offsetTop() { return 0; }, get offsetLeft() { return 0; }, get pageTop() { return 0; }, get pageLeft() { return 0; }, get scale() { return 1; },
    addEventListener: ev.addEventListener.bind(ev), removeEventListener: ev.removeEventListener.bind(ev), dispatchEvent: ev.dispatchEvent.bind(ev) };
  Object.defineProperty(window, 'visualViewport', { configurable: true, get() { return vv; } });
  if (!ios) {
    const mm = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode:\s*fullscreen/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q);
    vk.overlaysContent = false; vk.show = vk.hide = () => {}; Object.defineProperty(vk, 'boundingRect', { get() { return rect; } });
    Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, get() { return vk; } });
  }
  const dire = (r) => { rect = r; vk.dispatchEvent(new Event('geometrychange')); }, taille = (h) => { etat.fen = h; ev.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('resize')); };
  const COURBE = [[100, 0], [133, 0.53], [175, 0.7], [217, 0.8], [258, 0.89], [300, 0.97], [340, 1]];
  etat.haut = (t) => { if (!etat.clavier) return H; let p = 0; for (let i = 1; i < COURBE.length; i++) if (t >= COURBE[i - 1][0]) { const [a, x] = COURBE[i - 1], [b, y] = COURBE[i]; p = x + (y - x) * Math.min(1, (t - a) / (b - a)); } return H - KB * p; };
  etat.ouvrir = () => { etat.t0 = performance.now(); if (!etat.clavier) return;
    if (ios) { setTimeout(() => { etat.zone = KB; ev.dispatchEvent(new Event('resize')); }, 60); return; }
    setTimeout(() => window.__sab && window.__sab(NAV), 90);
    setTimeout(() => dire(new DOMRect(0, H - KB, innerWidth, KB)), 170);                       // la vue entière
    if (etat.mode === 'vue') setTimeout(() => taille(H - NAV), 420);                          // la page, sans les boutons : le clavier annoncé ne touche plus son bas
    else setTimeout(() => dire(new DOMRect(0, H - NAV - KB, innerWidth, KB)), 420);           // l'inverse : la page annoncée, la fenêtre pas encore raccourcie
  };
  etat.fermer = () => { if (ios) { etat.zone = 0; ev.dispatchEvent(new Event('resize')); return; } dire(new DOMRect(0, 0, 0, 0)); taille(H); window.__sab && window.__sab(0); };
  const f = HTMLElement.prototype.focus; window.__focus = []; HTMLElement.prototype.focus = function (o) { if (/^(INPUT|TEXTAREA)$/.test(this.tagName)) window.__focus.push(!!(o && o.preventScroll)); return f.apply(this, arguments); };
  document.addEventListener('focusin', (e) => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) etat.ouvrir(); }, true);
  document.addEventListener('click', (e) => { if (etat.range && e.target.closest('#compo')) { etat.range = false; etat.ouvrir(); } }, true);   // le champ avait gardé le curseur
};
const DISCUSSION = () => {
  grp.etat = { participe: 'ok' }; grp.liste = [{ id: 'g1', nom: 'Famille', teinte: 2, nb_membres: 3, notifs: 'tout', non_lus: 0, mentions: 0 }]; grp.membres.g1 = []; grp.profils.u2 = { nom: 'Kirens', couleur: '#E8734C' };
  const t0 = Date.now() - 3600e3; grp.fils.g1 = { charge: true, tout: true, lu: 0, messages: Array.from({ length: 16 }, (_, i) => ({ id: i + 1, groupe: 'g1', auteur: i % 3 ? 'u2' : 'moi', genre: 'texte', texte: 'Message ' + (i + 1), donnees: {}, cree_le: new Date(t0 + i * 60e3).toISOString(), masque: false, supprime_le: null })) };
  grp.courant = 'g1'; state.screen = 'groupe'; render();
};
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ouvrir = async (ios, avant) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: ios ? IOS : CHROME });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(TELEPHONE, { ios, H, KB, NAV });
    await ctx.addInitScript((avant) => { if (!localStorage.getItem('bt_profile')) { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); if (avant) localStorage.setItem('bt_clavier_fin', JSON.stringify(avant)); } }, avant || null);
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); p.on('pageerror', e => errs.push(e.message));
    await p.exposeFunction('__sab', (b) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: b } }).catch(() => {}));
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 40000 });
    await p.evaluate(DISCUSSION); await p.waitForTimeout(900); return { ctx, p, cdp };
  };
  /* Une ouverture, image par image : la barre, le clavier, l'en-tête. */
  const ouverture = async (p, mode, clavier) => {
    await p.evaluate(({ mode, clavier }) => { __tel.mode = mode; __tel.clavier = clavier !== false; __focus.length = 0; window.__sous = 0; window.__copie = 0; __tel.t0 = 0; window.__f = []; const fin = performance.now() + 2600, tete = document.querySelector('.screen:not(.screen-exit) .grp-titre, .screen:not(.screen-exit) h1, .screen:not(.screen-exit) .gd-tete') || document.querySelector('#app > .screen');
      const pas = () => { const t = __tel.t0 ? performance.now() - __tel.t0 : -1, b = document.getElementById('compo').getBoundingClientRect(); if (t >= 90 && __tel.clavier) { const q = document.getElementById('compoTexte').getBoundingClientRect(), hk = innerHeight > 700 ? 873 - 310 : 563; if (q.bottom > hk && q.top < 873) window.__sous = Math.max(window.__sous, Math.round(Math.min(873, q.bottom) - hk)); if (document.querySelector('.champ-copie')) window.__copie = Math.round(t); } if (t >= 0) __f.push([Math.round(t), b.bottom, __tel.haut(t), tete.getBoundingClientRect().top]); if (performance.now() < fin) requestAnimationFrame(pas); }; __tel.t0 = 0; requestAnimationFrame(pas); }, { mode, clavier });
    const r = await p.locator('#compoTexte').boundingBox(); await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await p.waitForTimeout(2700);
    return p.evaluate(({ H, KB }) => { const f = __f, der = f[f.length - 1], place = der[1]; let haut = 0, cache = -1e9, recul = 0, quand = 0;
      for (let i = 0; i < f.length; i++) { haut = Math.max(haut, place - f[i][1]); const c = f[i][1] - f[i][2]; if (f[i][2] < H - 2 && c > cache) { cache = c; quand = f[i][0]; } if (i) recul = Math.max(recul, f[i][1] - f[i - 1][1]); }
      const m = f.filter(x => x[0] < 1750).pop();   // avant que le jeu n'estime un clavier muet (1,9 s, v343)
      return { sous: window.__sous, copie: window.__copie, reste: document.querySelectorAll('.champ-copie, .champ-hors').length, a17: m ? m[1] : null, debut: f[0][1], vide: Math.round((H - KB - place) * 10) / 10, tropHaut: +haut.toFixed(1), cache: Math.round(cache), quand, recul: +recul.toFixed(1), tete: +Math.max(...f.map(x => Math.abs(x[3] - f[0][3]))).toFixed(1), images: f.length, focus: __focus.slice() }; }, { H, KB });
  };
  const fermer = async (p) => { await p.evaluate(() => { document.activeElement.blur(); __tel.fermer(); }); await p.waitForTimeout(1300); };
  try {
    /* 4 : une place d'avant, 48 points trop haut */
    const A = await ouvrir(false, { [W + 'x' + H + ':t']: { v: H - KB - NAV, t: Date.now() } }); {
      const p = A.p, bas0 = await p.evaluate(() => document.getElementById('compo').getBoundingClientRect().bottom);
      const un = await ouverture(p, 'vue'); await p.keyboard.type('Bonjour'); const ecrit = await p.evaluate(() => document.getElementById('compoTexte').value);
      dit('1. le toucher donne le curseur avec preventScroll, une seule fois, et l\'on écrit aussitôt', JSON.stringify(un.focus) === '[true]' && ecrit === 'Bonjour', JSON.stringify([un.focus, ecrit]));
      dit('2-4. première ouverture : juste au-dessus du clavier, sans reprendre la place trop haute d\'avant', un.vide >= 2 && un.vide <= 14 && un.tropHaut <= 1, JSON.stringify(un));
      await p.evaluate(() => { const t = document.getElementById('compoTexte'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); }); await fermer(p);
      const l = [];
      for (const mode of ['vue', 'page', 'vue']) { l.push(await ouverture(p, mode)); await fermer(p); }
      dit('2. que l\'annonce compte la vue entière ou la page sans les boutons : la même place', l.every(x => x.vide >= 2 && x.vide <= 14), l.map(x => x.vide).join(' | '));
      dit('3. ouvertures suivantes : avec le clavier, jamais loin derrière, jamais plus haut que sa place, sans retour ; l\'en-tête ne bouge pas', l.every(x => x.cache <= 14 && x.tropHaut <= 1 && x.recul <= 1 && x.tete <= 1 && x.images > 40), JSON.stringify(l));
      dit('9. le vrai champ n\'est jamais sous le clavier : la fenêtre n\'a rien à montrer, elle ne glisse pas ; la copie s\'en va', [un, ...l].every(x => x.sous === 0 && x.copie > 300 && x.reste === 0), JSON.stringify([un, ...l].map(x => [x.sous, x.copie, x.reste])));
      await ouverture(p, 'vue'); await p.evaluate(() => { __tel.fermer(); __tel.range = true; }); await p.waitForTimeout(1300);
      const garde = await p.evaluate(() => document.activeElement.id === 'compoTexte' && !document.documentElement.classList.contains('kb')), re = await ouverture(p, 'vue'); await fermer(p);
      dit('10. le champ avait gardé le curseur : la barre monte avec le clavier, sans se cacher derrière ni glisser', garde && re.cache <= 14 && re.tropHaut <= 1 && re.recul <= 1 && re.tete <= 1 && re.sous === 0 && re.reste === 0, JSON.stringify(re));
      const z = await p.locator('#compoTexte').boundingBox(); await p.touchscreen.tap(z.x + z.width / 2, z.y + z.height / 2); await p.waitForTimeout(120); await p.keyboard.type('Oui'); const en = await p.evaluate(() => [document.getElementById('compoTexte').value, (document.querySelector('.champ-copie') || {}).value]); await p.waitForTimeout(900); const fin = await p.evaluate(() => [document.getElementById('compoTexte').value, document.querySelectorAll('.champ-copie').length, document.activeElement.id]);
      dit('11. ce qu\'on écrit pendant la montée est dans la copie et dans le champ', JSON.stringify(en) === '["Oui","Oui"]' && JSON.stringify(fin) === '["Oui",0,"compoTexte"]', JSON.stringify([en, fin]));
      /* la copie, au pixel : le clavier ne vient pas, la barre ne bouge pas, on compare avant et pendant */
      await p.evaluate(() => document.activeElement.blur()); await fermer(p); await p.evaluate(() => { __tel.clavier = false; localStorage.removeItem('bt_clavier_fin'); }); const ecarts = [];
      for (const mot of ['Oui, et un message assez long pour passer sur deux lignes dans la barre', '']) { await p.evaluate(m => { const t = document.getElementById('compoTexte'); t.value = m; t.dispatchEvent(new Event('input', { bubbles: true })); }, mot); await p.waitForTimeout(500);
        const bb = await p.locator('#compoTexte').boundingBox(), clip = { x: Math.floor(bb.x), y: Math.floor(bb.y), width: Math.ceil(bb.width), height: Math.ceil(bb.height) }, A1 = await p.screenshot({ clip });
        const copie = await p.evaluate(async () => { const t = document.getElementById('compoTexte'); t.focus({ preventScroll: true }); await new Promise(r => setTimeout(r, 90)); return !!document.querySelector('.champ-copie'); }), B1 = await p.screenshot({ clip });
        ecarts.push([copie, await p.evaluate(async ([a, b]) => { const im = (x) => new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, i.width, i.height).data); }; i.src = 'data:image/png;base64,' + x; }); const [x, y] = [await im(a), await im(b)]; let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24) n++; return n; }, [A1.toString('base64'), B1.toString('base64')])]); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(900); }
      dit('9 bis. la copie est identique au champ, au pixel (vide, et sur deux lignes)', ecarts.every(x => x[0] && x[1] <= 4), JSON.stringify(ecarts)); await p.evaluate(() => { __tel.clavier = true; });
      const bas1 = await p.evaluate(() => document.getElementById('compo').getBoundingClientRect().bottom);
      dit('3 bis. clavier rangé : la barre est revenue exactement à sa place', Math.abs(bas1 - bas0) <= 1, bas0 + ' → ' + bas1);
      /* 1 bis : un défilement n'ouvre rien */
      const c = await p.locator('#compoTexte').boundingBox(); const X = c.x + c.width / 2, Y = c.y + c.height / 2; await p.evaluate(() => { __focus.length = 0; });
      await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: X, y: Y }] }); for (let k = 1; k <= 8; k++) { await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: X, y: Y - k * 9 }] }); await p.waitForTimeout(16); } await A.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500);
      dit('1 bis. un doigt qui défile sur la barre n\'ouvre rien', await p.evaluate(() => __focus.length === 0 && document.activeElement.id !== 'compoTexte'));
      /* 5 */
      const sans = await ouverture(p, 'vue', false), retenu = await p.evaluate(() => localStorage.getItem('bt_clavier_fin')); await fermer(p); const encore = await ouverture(p, 'vue', false); await fermer(p);
      dit('5. aucun clavier ne monte : la barre redescend, et n\'est plus devancée', Math.abs(sans.a17 - bas0) <= 1.5 && sans.recul > 1 && encore.recul <= 1 && Math.abs(encore.a17 - bas0) <= 1.5 && !/:t"/.test(retenu || ''), JSON.stringify({ bas0, sans, encore, retenu }));
      /* 6 */
      const f6 = await p.evaluate(async () => { __tel.clavier = true; const fn = ['ouvrirSondage', 'nouveauSondage', 'ouvrirNouveauSondage'].find(k => typeof window[k] === 'function'); if (!fn) return 'introuvable'; window[fn]('g1'); await new Promise(r => setTimeout(r, 2400)); const q = document.getElementById('sdQ'); if (!q) return 'pas de champ'; if (document.activeElement !== q) q.focus({ preventScroll: true }); await new Promise(r => setTimeout(r, 1400)); const b = q.getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; });
      dit('6. dans une feuille : le champ reste visible au-dessus du clavier', Array.isArray(f6) && f6[0] > 0 && f6[1] < H - KB, JSON.stringify(f6));
    } await A.ctx.close();
    const B = await ouvrir(true); {
      const r = await ouverture(B.p, 'vue'), g = await B.p.evaluate(() => localStorage.getItem('bt_clavier_fin'));
      dit('7. iPhone : la même place, rien de retenu', r.vide >= 2 && r.vide <= 14 && !g, JSON.stringify([r.vide, g]));
    } await B.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la barre monte avec le clavier et se pose juste au-dessus'); process.exit(ko ? 1 : 0);
})();
