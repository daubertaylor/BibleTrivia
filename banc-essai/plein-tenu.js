/* ====== ANDROID, JEU INSTALLÉ : LE PLEIN ÉCRAN TIENT, BARRES DU SYSTÈME OU NON (v437) ======
   « Il y a le bouton natif en bas d'Android. Je veux le retirer, je veux que le
     jeu soit en plein écran dès qu'on le lance. Et faire en sorte que ça crée
     pas trop de confusion avec le clavier, exactement comme l'ouverture d'un
     clavier iPhone. » (Taylor)
   Android rend ses boutons avec le clavier et les reprend après : la fenêtre du
   jeu perd leur hauteur, ou la marge sûre du bas grandit, selon le téléphone.
   Ici le navigateur dit « display-mode: fullscreen » (le jeu installé), et on
   joue les deux façons, sur deux tailles de téléphone :
     1. le manifeste installe en plein écran, avec « standalone » en repli ;
     2. au repos, les boutons reviennent puis repartent (une fenêtre du
        téléphone) : RIEN ne bouge, relevé à chaque image (en-tête, verset,
        cartes, barre du bas, taille des lettres) ;
     2 bis. (v444) « Lorsque j'accède au volet pour monter la luminosité et que
        je retourne sur le jeu, la barre en bas fait remonter un petit peu le
        jeu. » Les boutons restent trois secondes (le délai de Chrome), puis
        treize : l'écran regardé ne bouge pas d'un pixel. S'ils ne s'en vont
        pas, c'est l'écran SUIVANT qui se pose au-dessus d'eux, et tout
        revient en entier quand ils partent ;
     2 ter. (v449) « J'ai toujours l'écran qui descend un petit peu. » La barre du HAUT revient avec celle du bas
        et pousse la page de sa hauteur : à l'œil, le jeu ne bouge pas (sa place dans la page remonte d'autant),
        que la page ait une marge en haut ou non. Un doigt posé pendant ce temps donne la mesure exacte, et le
        téléphone s'en souvient ;
     3. le nom du Profil, puis la barre d'une discussion : le clavier monte avec
        les boutons. L'en-tête et la barre du bas ne bougent pas, la barre
        d'écriture se pose juste au-dessus du clavier, sans dépasser sa place
        ni revenir en arrière ;
     4. le clavier rangé, puis les boutons : tout est à sa place d'avant ;
     5. une fenêtre vraiment plus petite (écran partagé) finit par être prise,
        et l'écran revient entier quand elle repart ;
     6. hors plein écran (un onglet, l'iPhone), rien de tout cela ne s'arme ;
     7. aucune erreur.
   Usage : node banc-essai/plein-tenu.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36';
const AND_AVANT = AND.replace('Chrome/155', 'Chrome/130');
const BOUTONS = 48;
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + d + ')' : '')); };

/* Le clavier qui se dit. Chrome 152 et plus, en plein écran : sa hauteur BRUTE, boutons compris. Avant :
   sans les boutons (voir hauteurMesuree). Le grand téléphone joue le premier, le petit le second. */
const FAUX = () => {
  const vk = new EventTarget(); let rect = new DOMRect(0, 0, 0, 0);
  vk.overlaysContent = false; vk.show = () => {}; vk.hide = () => {};
  Object.defineProperty(vk, 'boundingRect', { get() { return rect; } });
  Object.defineProperty(navigator, 'virtualKeyboard', { configurable: true, get() { return vk; } });
  window.__clavier = (h) => { rect = h > 0 ? new DOMRect(0, innerHeight - h, innerWidth, h) : new DOMRect(0, 0, 0, 0); vk.dispatchEvent(new Event('geometrychange')); };
  /* Le relevé, à chaque image : la place de chaque repère. */
  window.__suivre = (sels) => { const l = []; window.__rel = l; window.__stop = false;
    (function pas() { l.push(sels.map(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [+r.top.toFixed(1), +r.bottom.toFixed(1), +r.left.toFixed(1)]; }).concat([[parseFloat(getComputedStyle(document.documentElement).fontSize)]])); if (!window.__stop) requestAnimationFrame(pas); })(); };
  window.__finir = () => { window.__stop = true; const l = window.__rel, n = l[0].length; return Array.from({ length: n }, (_, i) => l[0][i] && Math.max(...l.map(x => x[i] ? Math.max(...x[i].map((v, k) => Math.abs(v - l[0][i][k]))) : 999))); };
};
(async () => {
  const man = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'manifest.json'), 'utf8'));
  dit('1. le manifeste installe le jeu en plein écran, « standalone » en repli', man.display === 'fullscreen' && JSON.stringify(man.display_override) === '["fullscreen","standalone"]', man.display + ' ' + JSON.stringify(man.display_override));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ouvrir = async (W, H, plein, ua) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua || AND, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(FAUX);
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const cdp = await ctx.newCDPSession(p);
    if (plein) await p.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode:\s*fullscreen/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : m(q); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('barreBas').classList.contains('cachee'); } catch (e) { return false; } }, null, { timeout: 25000 });
    await p.waitForTimeout(700);
    /* Les boutons du téléphone : la fenêtre perd leur hauteur, ou la marge grandit. */
    p.boutons = async (facon, b) => { if (facon === 'fenêtre') await p.setViewportSize({ width: W, height: H - (b ? BOUTONS : 0) }); else await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, left: 0, right: 0, bottom: b ? BOUTONS : 0 } }); };
    return { ctx, p };
  };
  const max = (l) => Math.max(0, ...l.filter(x => x !== null));
  try {
    await Promise.all([[412, 915, 330, 'fenêtre'], [412, 915, 330, 'marge'], [360, 740, 290, 'fenêtre'], [360, 740, 290, 'marge']].map(async ([W, H, KB, facon]) => {
      const nom = W + '×' + H + ', ' + facon;
      const brut = W === 412, HK = KB + (brut ? BOUTONS : 0);
      const { ctx, p } = await ouvrir(W, H, true, brut ? AND : AND_AVANT);
      await p.waitForTimeout(900);
      /* 2. au repos */
      const arme = await p.evaluate(() => document.documentElement.classList.contains('plein-fige'));
      await p.evaluate(() => __suivre(['.app-header', '.hero-verse-card', '.mode-card', '#barreBas', '#app']));
      await p.boutons(facon, true); await p.waitForTimeout(700); await p.boutons(facon, false); await p.waitForTimeout(500);
      const r2 = await p.evaluate(() => __finir());
      dit('2. au repos, les boutons reviennent et repartent : rien ne bouge (' + nom + ')', arme && max(r2) <= 0.2, 'armé ' + arme + ' · écarts ' + JSON.stringify(r2));
      /* 2 bis. le retour du volet */
      if (brut) {
        const SELS = ['.app-header', '.hero-verse-card', '.mode-card', '#barreBas', '#app'];
        await p.evaluate((s) => __suivre(s), SELS);
        await p.boutons(facon, true); await p.waitForTimeout(3300); await p.evaluate(() => dispatchEvent(new Event('focus'))); await p.waitForTimeout(3300); await p.boutons(facon, false); await p.waitForTimeout(300);
        const r3s = await p.evaluate(() => __finir());
        dit('2 bis. au retour du volet, les boutons restent quelques secondes : rien ne bouge (' + nom + ')', max(r3s) <= 0.2, 'écarts ' + JSON.stringify(r3s));
        await p.evaluate((s) => __suivre(s), SELS);
        await p.boutons(facon, true); await p.waitForTimeout(12800);
        const r13 = await p.evaluate(() => __finir());
        const bas = () => p.evaluate(() => Math.round(document.getElementById('barreBas').getBoundingClientRect().bottom));
        const avantB = await bas();
        await p.tap('.bb-onglet[data-o="jeux"]'); await p.waitForTimeout(1300);
        const suivant = await bas();
        await p.boutons(facon, false); await p.waitForTimeout(300); const rendu = await bas();
        await p.evaluate(() => { state.screen = 'mode'; render(); }); await p.waitForTimeout(900);
        dit('2 bis. s\'ils ne partent pas : l\'écran regardé ne bouge toujours pas, le suivant se pose au-dessus d\'eux, puis tout revient (' + nom + ')', max(r13) <= 0.2 && avantB > H - BOUTONS && suivant <= H - BOUTONS && rendu === avantB, JSON.stringify({ ecarts: r13, avant: avantB, suivant, rendu, boutons: H - BOUTONS }));
      }
      /* 3. la discussion */
      await p.evaluate(() => {
        grp.etat = { participe: 'ok' }; grp.liste = [{ id: 'g1', nom: 'Les amis', teinte: 2, nb_membres: 3, notifs: 'tout', non_lus: 0, mentions: 0 }]; grp.membres.g1 = []; grp.profils.u2 = { nom: 'Benoît', couleur: '#E8734C' };
        const t0 = Date.now() - 3600e3;
        grp.fils.g1 = { charge: true, tout: true, lu: 0, messages: Array.from({ length: 20 }, (_, i) => ({ id: i + 1, groupe: 'g1', auteur: i % 3 ? 'u2' : 'moi', genre: 'texte', texte: 'Message numéro ' + (i + 1), donnees: {}, cree_le: new Date(t0 + i * 60e3).toISOString(), masque: false, supprime_le: null })) };
        grp.courant = 'g1'; state.screen = 'groupe'; render();
      });
      await p.waitForTimeout(900);
      const place = () => p.evaluate(() => { const q = s => { const r = document.querySelector(s).getBoundingClientRect(); return [+r.top.toFixed(1), +r.bottom.toFixed(1)]; }; return { tete: q('.grp-fil-tete'), compo: q('#compo') }; });
      const avant = await place();
      await p.locator('#compoTexte').tap();
      await p.evaluate(() => { const l = []; window.__compo = l; window.__stop = false; (function pas() { l.push([document.querySelector('.grp-fil-tete').getBoundingClientRect().top, document.getElementById('compo').getBoundingClientRect().bottom]); if (!window.__stop) requestAnimationFrame(pas); })(); });
      await p.waitForTimeout(60);
      await p.boutons(facon, true);
      for (const k of [0.25, 0.55, 0.8, 1]) { await p.evaluate((h) => __clavier(h), Math.round(HK * k)); await p.waitForTimeout(45); }
      await p.waitForTimeout(900);
      const pendant = await place();
      const suite = await p.evaluate(() => { window.__stop = true; return window.__compo; });
      const haut = H - KB - BOUTONS;                       // le vrai haut du clavier
      const tete = Math.max(...suite.map(x => Math.abs(x[0] - avant.tete[0]))), depasse = Math.max(0, ...suite.map(x => haut - x[1])), ecart = haut - pendant.compo[1];
      let recul = 0; for (let i = 1; i < suite.length; i++) recul = Math.max(recul, suite[i][1] - suite[i - 1][1]);
      dit('3. discussion : l\'en-tête ne bouge pas, la barre d\'écriture se pose juste au-dessus du clavier, d\'un seul mouvement (' + nom + ')',
        tete <= 0.5 && ecart >= -0.5 && ecart <= 24 && recul <= 1 && depasse <= ecart + 1, 'en-tête ' + tete.toFixed(1) + ' px · au-dessus du clavier de ' + ecart.toFixed(1) + ' px · recul ' + recul.toFixed(1) + ' px · dépassement ' + depasse.toFixed(1) + ' px');
      /* 4. tout rentre */
      await p.evaluate(() => { __clavier(0); document.activeElement.blur(); }); await p.waitForTimeout(160); await p.boutons(facon, false); await p.waitForTimeout(1200);
      const apres = await place();
      dit('4. clavier et boutons rangés : tout est à sa place d\'avant (' + nom + ')', Math.abs(apres.tete[0] - avant.tete[0]) <= 0.5 && Math.abs(apres.compo[1] - avant.compo[1]) <= 0.5, JSON.stringify({ avant, apres }));
      /* 3 bis. un champ de page : le nom du profil, la barre du bas */
      await p.evaluate(() => { state.screen = 'mode'; render(); openProfile(); });
      await p.waitForTimeout(1100);
      const champ = await p.evaluate(() => { const c = [...document.querySelectorAll('input')].find(e => ouvreUnClavier(e) && e.offsetParent); return c ? (c.id || (c.id = 'champBanc')) : ''; });
      if (champ) {
        await p.evaluate(() => __suivre(['#barreBas']));
        await p.locator('#' + champ).tap(); await p.waitForTimeout(60); await p.boutons(facon, true);
        await p.evaluate((h) => __clavier(h), HK); await p.waitForTimeout(700);
        const vu = await p.evaluate((id) => document.getElementById(id).getBoundingClientRect().bottom, champ);
        await p.evaluate(() => { __clavier(0); document.activeElement.blur(); }); await p.waitForTimeout(120); await p.boutons(facon, false); await p.waitForTimeout(900);
        const r3 = await p.evaluate(() => __finir());
        dit('3 bis. un champ de page (Profil) : la barre du bas ne bouge pas, le champ reste visible (' + nom + ')', max(r3) <= 0.5 && vu <= haut, 'barre ' + JSON.stringify(r3) + ' · champ à ' + Math.round(vu) + ' pour ' + haut);
      } else dit('3 bis. un champ de page trouvé (' + nom + ')', false, await p.evaluate(() => state.screen));
      /* 5. l'écran partagé */
      if (facon === 'fenêtre' && W === 412) {
        await p.evaluate(() => { state.screen = 'mode'; render(); }); await p.waitForTimeout(500);
        await p.setViewportSize({ width: W, height: 560 }); await p.waitForTimeout(3100);
        const petit = await p.evaluate(() => [Math.round(document.body.getBoundingClientRect().height), Math.round(document.getElementById('barreBas').getBoundingClientRect().bottom)]);
        await p.setViewportSize({ width: W, height: H }); await p.waitForTimeout(300);
        const grand = await p.evaluate(() => [Math.round(document.body.getBoundingClientRect().height), Math.round(document.getElementById('barreBas').getBoundingClientRect().bottom)]);
        dit('5. un écran partagé finit par être pris, puis l\'écran revient entier aussitôt', petit[0] === 560 && petit[1] <= 560 && grand[0] === H, JSON.stringify({ petit, grand }));
      }
      await ctx.close();
    }));
    /* 2 ter. la barre du haut */
    await Promise.all([[0, 37, 48], [30, 37, 48], [0, 41, 44]].map(async ([marge, haut, bas]) => {
      const { ctx, p } = await ouvrir(412, 915, true), cdp = await ctx.newCDPSession(p), insets = (t) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: t, left: 0, right: 0, bottom: 0 } });
      await p.evaluate(() => { window.__haut = 0; const v = Object.getOwnPropertyDescriptor(MouseEvent.prototype, 'clientY'); Object.defineProperty(MouseEvent.prototype, 'screenY', { configurable: true, get() { return v.get.call(this) + window.__haut; } }); });
      if (marge) { await insets(marge); await p.setViewportSize({ width: 412, height: 914 }); await p.waitForTimeout(60); await p.setViewportSize({ width: 412, height: 915 }); await p.waitForTimeout(400); }
      const SELS = ['.app-header', '.hero-verse-card', '.mode-card', '#barreBas'], lieux = () => p.evaluate(s => s.map(x => { const e = document.querySelector(x); return e ? +e.getBoundingClientRect().top.toFixed(1) : null; }), SELS);
      await p.touchscreen.tap(206, 300); await p.waitForTimeout(600); await p.evaluate(() => { document.querySelectorAll('.show-verse').forEach(e => e.classList.remove('show-verse')); }); await p.waitForTimeout(500); const avant = await lieux();
      const barres = async (b) => { if (marge) await insets(b ? 0 : marge); await p.evaluate(h => { window.__haut = h; }, b ? haut : 0); await p.setViewportSize({ width: 412, height: 915 - (b ? haut + bas : 0) }); await p.waitForTimeout(350); };
      const oeil = (l, d) => Math.max(...l.map((v, i) => v === null ? 0 : Math.abs(v + d - avant[i])));
      await barres(true); const e1 = oeil(await lieux(), haut); let e2 = 0, e3 = 0, memoire = null;
      if (bas !== 48) { await p.touchscreen.tap(4, 400); await p.waitForTimeout(250); e2 = oeil(await lieux(), haut); memoire = await p.evaluate(() => localStorage.getItem('bt_barres')); }
      await barres(false); const e4 = oeil(await lieux(), 0); if (bas !== 48) { await barres(true); e3 = oeil(await lieux(), haut); await barres(false); }
      dit('2 ter. la barre du haut revient aussi : à l\'œil, rien ne bouge (marge ' + marge + ', barres ' + haut + ' et ' + bas + ')', e1 <= (bas === 48 ? 0.6 : 4.6) && e2 <= 0.6 && e3 <= 0.6 && e4 <= 0.6, JSON.stringify({ retour: e1, doigt: e2, ensuite: e3, reparties: e4, memoire }));
      await ctx.close();
    }));
    /* 6. hors plein écran */
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
    const a = await ouvrir(412, 915, false), b = await ouvrir(393, 852, true, IOS);
    const libres = [await a.p.evaluate(() => document.documentElement.classList.contains('plein-fige')), await b.p.evaluate(() => document.documentElement.classList.contains('plein-fige'))];
    dit('6. dans un onglet et sur iPhone, rien ne s\'arme', !libres[0] && !libres[1], JSON.stringify(libres));
    await a.ctx.close(); await b.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le plein écran tient, barres du système ou non');
  process.exit(ko ? 1 : 0);
})();
