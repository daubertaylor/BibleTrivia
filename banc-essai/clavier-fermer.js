/* ====== BANC « FERMER LE CLAVIER, SUR ANDROID » (v452) ======
   « Sur Android, sur le clavier, il n'y a pas le bouton pour le fermer, trouve une solution », puis : « la place
     pour écrire sera vraiment restreinte, trouve une autre solution à la place de le mettre ici », et « vérifiez
     bien que la hauteur soit juste, pour pas que ça déséquilibre le tout ».
     1. dans une discussion, clavier ouvert : une petite encoche, au milieu, et rien d'elle dans la barre ;
     2. l'en-tête, les messages, la barre et le champ sont au même endroit, au centième, avec et sans elle ;
     3. elle ne cache pas le dernier message ; une liste de mentions ouverte passe devant elle ;
     4. un toucher : le clavier se ferme, l'encoche s'en va ; clavier fermé, elle n'existe pas à l'œil ;
     5. partout où l'on écrit (aide, profil, nouveau groupe, sondage, e-mail) : la même, au ras du clavier, à
        droite, sans couvrir le champ où l'on écrit ni un mot ; un toucher ferme ;
     6. sur iPhone, rien : Safari a déjà sa coche, qu'une page ne peut pas retirer ;
     7. aucune erreur.
   Le téléphone simulé est celui de clavier-video.js. Usage : node banc-essai/clavier-fermer.js [url] */
const fs = require('fs'), path = require('path'), { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html', src = fs.readFileSync(path.join(__dirname, 'clavier-video.js'), 'utf8');
const [TELEPHONE, DISCUSSION] = eval('(()=>{' + src.slice(src.indexOf('const TELEPHONE'), src.indexOf('(async () => {')) + ';return [TELEPHONE, DISCUSSION];})()');
const CHROME = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36', IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', W = 393, H = 873, KB = 310, NAV = 48;
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  const ouvrir = async (ios) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: ios ? IOS : CHROME });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(TELEPHONE, { ios, H, KB, NAV }); await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); p.on('pageerror', e => errs.push(e.message)); await p.exposeFunction('__sab', (b) => cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: b } }).catch(() => {}));
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 40000 }); return { ctx, p };
  };
  const taper = async (p, sel) => { const r = await p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getBoundingClientRect().width > 20 && !x.closest('.screen-exit')); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + Math.min(40, q.width / 2), y: q.top + Math.min(20, q.height / 2) }; }, sel); if (!r) throw new Error('introuvable : ' + sel); await p.touchscreen.tap(r.x, r.y); };
  const places = (p) => p.evaluate(() => ['.grp-fil-tete', '.fil-carte', '#compo', '#compoTexte'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => v.toFixed(2)).join(','); }).join(' | '));
  try {
    const { ctx, p } = await ouvrir(false); await p.evaluate(DISCUSSION); await p.waitForTimeout(900);
    const ferme0 = await p.evaluate(() => { const b = document.querySelector('.fk-langue'); return !!b && b.getBoundingClientRect().width === 0; });
    await taper(p, '#compoTexte'); await p.waitForTimeout(1500);
    const e = await p.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), b = q('.fk-langue'), c = q('#compo'), t = q('#compoTexte'); const r = document.createRange(), l = [...document.querySelectorAll('#fil *')].filter(x => !x.children.length && x.textContent.trim()); return { l: b.width, h: b.height, milieu: b.left + b.width / 2 - innerWidth / 2, dansBarre: !!document.querySelector('#compo .fk-langue'), surChamp: b.bottom - t.top, dernier: b.top - l[l.length - 1].getBoundingClientRect().bottom }; });
    dit('1. clavier ouvert : une petite encoche au milieu, hors de la barre', e.l > 40 && e.h < 32 && Math.abs(e.milieu) < 1 && !e.dansBarre && e.surChamp <= 3, JSON.stringify(e));
    const avec = await places(p), sans = await p.evaluate(() => { document.querySelector('.fk-place').style.display = 'none'; }).then(() => places(p)); await p.evaluate(() => { document.querySelector('.fk-place').style.display = ''; });
    dit('2. rien ne bouge d\'un centième avec ou sans elle', avec === sans, avec);
    const men = await p.evaluate(() => { const n = document.getElementById('compoNoms'); n.hidden = false; const w = document.querySelector('.fk-langue').getBoundingClientRect().width; n.hidden = true; return w; });
    dit('3. le dernier message reste entier ; la liste des mentions passe devant', e.dernier >= 2 && men === 0, 'écart ' + e.dernier.toFixed(1));
    await taper(p, '.fk-langue'); await p.waitForTimeout(200); const f = await p.evaluate(() => document.activeElement.tagName); await p.evaluate(() => __tel.fermer()); await p.waitForTimeout(700);
    dit('4. un toucher ferme le clavier, et elle s\'en va', ferme0 && f !== 'TEXTAREA' && await p.evaluate(() => document.querySelector('.fk-langue').getBoundingClientRect().width === 0), f); await ctx.close();
    const E = [['aide', () => ouvrirDemandeAide('bug'), '#contactModoTexte'], ['profil', () => { state.screen = 'profile'; render(); }, '#profileName'], ['nouveau groupe', () => ouvrirCreation(), '#grpNom'], ['sondage', () => { state.screen = 'groupe'; render(); ouvrirSondage(); }, '#sondageVeil .sd-rep:last-of-type input'], ['e-mail', () => { compte.session = null; compte.etape = 'choix'; state.screen = 'profile'; render(); }, '#compteMail']], mal = [], vus = [];
    await Promise.all(E.map(async ([nom, aller, champ]) => { const { ctx, p } = await ouvrir(false); await p.evaluate(DISCUSSION); await p.evaluate(() => { compte.dispo = true; compte.session = { user: { id: 'moi', email: 'a@b.c' } }; compte.etape = 'connecte'; grp.installe = true; grp.ouverts = true; }); await p.evaluate('(' + aller + ')()'); await p.waitForTimeout(1200);
      await taper(p, champ); await p.waitForTimeout(1900); const m = await p.evaluate((kb) => { const b = document.getElementById('fermeClavier'); if (!b) return null; const r = b.getBoundingClientRect(), a = document.activeElement.getBoundingClientRect(); return { bas: kb - r.bottom, droite: innerWidth - r.right, mot: [...document.querySelectorAll('button, p, h3, span, b')].filter(x => x !== b && !b.contains(x) && !x.closest('.screen-exit') && x.offsetParent && !x.children.length && x.textContent.trim()).some(x => { const g = document.createRange(); g.selectNodeContents(x); return [...g.getClientRects()].some(c => c.right > r.left + 2 && c.left < r.right - 2 && c.bottom > r.top + 2 && c.top < r.bottom - 2 && x.contains(document.elementsFromPoint(c.left + c.width / 2, c.top + c.height / 2).find(y => y !== b && !b.contains(y)))); }), champ: r.top - a.bottom }; }, H - KB);
      if (m) { await taper(p, '#fermeClavier'); await p.waitForTimeout(250); } const apres = await p.evaluate(() => /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)); vus.push(nom + ' ' + JSON.stringify(m)); if (!m || m.bas < 2 || m.bas > 14 || m.droite < 10 || m.droite > 26 || m.mot || m.champ < 2 || apres) mal.push(nom); await ctx.close(); }));
    dit('5. partout où l\'on écrit : la même, au ras du clavier, sans couvrir le champ ni un mot ; un toucher ferme', !mal.length, mal.join(', ') || vus.join(' · '));
    const I = await ouvrir(true); await I.p.evaluate(DISCUSSION); await I.p.waitForTimeout(800); await taper(I.p, '#compoTexte'); await I.p.waitForTimeout(1200);
    dit('6. sur iPhone, rien de plus que la coche de Safari', await I.p.evaluate(() => !document.querySelector('.fk-langue, #fermeClavier'))); await I.ctx.close();
  } catch (x) { dit('le banc va au bout', false, x.message); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | ')); await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  tout est bon'); process.exit(ko ? 1 : 0);
})();
