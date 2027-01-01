/* ====== LA FLÈCHE OBÉIT TOUT DE SUITE, MÊME EN PLEIN ÉLAN (v438) ======
   « Il faut vraiment que lorsque je clique ça me fasse remonter, et pas
     attendre que l'écran soit stabilisé puis ensuite que ça me fasse remonter. »
   Le doigt lance la page, elle file encore, et on touche la flèche :
     1. Android : un vrai lancer du doigt dans Chrome. Dès que le doigt
        se lève, la page repart vers la leçon ; elle y arrive au pixel ;
     2. iPhone : l'élan de Safari continue de pousser la page quoi que le jeu
        écrive, et le toucher qui l'interrompt ne donne pas toujours de « clic ».
        Ici l'élan est imité (il pousse à chaque image tant que la page peut
        défiler), et AUCUN clic n'est envoyé : la page doit quand même partir
        dès que le doigt se lève, sans repartir avec l'élan, et arriver au pixel ;
     3. un toucher complet (contact, puis clic) ne la lance qu'une fois ;
     4. au clavier ou au lecteur d'écran (un clic sans contact), elle marche ;
     5. après la course, la page défile de nouveau au doigt ;
     6. les autres boutons du même genre, en plein élan : « revenir en bas »
        d'une discussion, l'onglet Parcours retouché ;
     7. aucune erreur.
   Usage : node banc-essai/fleche-elan.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Mobile Safari/537.36';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ouvrir = async (ua) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.cdp = await ctx.newCDPSession(p);
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.evaluate(() => {
      const f = {}; let k = 0; for (let u = 0; u < PARCOURS.length && k < 25; u++) for (let l = 0; l < LECONS_PAR_UNITE && k < 25; l++, k++) f[cleLecon(u, l)] = '2026-11-0' + (1 + (k % 8));
      const P = loadParcours(); P.faites = Object.assign({}, P.faites || {}, f); saveParcours(P); ouvrirChemin();
      /* Le relevé, et l'élan de Safari : il garde SA position et la repose à chaque image, sauf si la page n'est plus défilable. */
      window.__film = []; (function pas() { const a = document.getElementById('app'); window.__film.push([performance.now(), a.scrollTop]); requestAnimationFrame(pas); })();
      window.__elan = (sel, v0) => { const a = document.querySelector(sel); let pos = a.scrollTop, v = v0, t = performance.now(), fini = false; window.__vivant = true;
        const mort = () => { fini = true; window.__vivant = false; }; a.addEventListener('touchstart', mort, { once: true });
        (function pas(n) { if (fini) return; const o = getComputedStyle(a).overflowY; if (o === 'hidden' || o === 'clip') return mort(); const d = Math.min(40, n - t || 16); t = n; pos += v * d; v *= Math.pow(0.998, d); if (Math.abs(v) < 0.02) return mort(); a.scrollTop = pos; requestAnimationFrame(pas); })(t); };
    });
    await p.waitForTimeout(1500); return { ctx, p };
  };
  const cible = (p) => p.evaluate(() => { const a = document.getElementById('app'); return cibleLeconCourante(a.querySelector('.chemin-ecran'), a); });
  const centre = (p, sel) => p.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
  const touche = (p, type, q) => p.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: q.x, y: q.y }] });
  /* Ce que la page a fait après le contact : au bout de combien de temps elle revient, de combien elle est encore partie. */
  const lire = (p, t0, but) => p.evaluate(([t0, but]) => { const f = window.__film.filter(x => x[0] >= t0 - 20), d0 = f[0][1], sens = Math.sign(but - d0); let pire = 0, debut = null;
    for (const [t, y] of f) { pire = Math.max(pire, -(y - d0) * sens); if (debut === null && (y - d0) * sens > 3) debut = t - t0; } return { depart: Math.round(d0), retour: debut === null ? null : Math.round(debut), derive: Math.round(pire), fin: f[f.length - 1][1] }; }, [t0, but]);
  /* Depuis le contact : 70 ms de doigt posé, puis les premiers pixels d'une courbe qui part en douceur. */
  const bon = (r, but) => r.retour !== null && r.retour <= 240 && Math.abs(r.fin - but) <= 1;
  try {
    /* 1. Android, un vrai lancer */
    const A = await ouvrir(AND); {
      const { p } = A, but = await cible(p);
      await touche(p, 'touchStart', { x: 190, y: 700 }); for (let y = 640; y >= 160; y -= 60) { await touche(p, 'touchMove', { x: 190, y }); await p.waitForTimeout(8); } await touche(p, 'touchEnd');
      await p.waitForTimeout(160);
      const vit = await p.evaluate(() => { const f = window.__film.slice(-5); return Math.round((f[4][1] - f[0][1]) / (f[4][0] - f[0][0]) * 1000); });
      await p.waitForFunction(() => { const b = document.getElementById('retourLecon'); return b && b.classList.contains('vu'); }, null, { timeout: 3000 }).catch(() => {});
      const q = await centre(p, '#retourLecon'), t0 = await p.evaluate(() => { window.__t0 = 0; document.addEventListener('pointerdown', () => { window.__t0 = performance.now(); }, { capture: true, once: true }); return 0; });
      await touche(p, 'touchStart', q); await p.waitForTimeout(70); await touche(p, 'touchEnd'); await p.waitForTimeout(2100);
      const r = await lire(p, await p.evaluate(() => window.__t0), but);
      dit('1. Android, la page lancée au doigt (' + vit + ' px/s) : la flèche la fait repartir aussitôt, jusqu\'à la leçon', Math.abs(vit) > 300 && bon(r, but), JSON.stringify({ but, ...r }));
    } await A.ctx.close();
    /* 2. iPhone, l'élan imité, sans clic */
    const B = await ouvrir(IOS); {
      const { p } = B, but = await cible(p), style0 = await p.evaluate(() => document.getElementById('app').style.overflowY);
      const essai = async (sel, zone, v0, clic, butDe) => {
        await p.evaluate(([z, v]) => window.__elan(z, v), [zone, v0]); await p.waitForTimeout(420);
        const but = butDe === undefined ? await cible(p) : butDe;
        if (!clic) await p.evaluate((s) => { const b = document.querySelector(s); window.__bloque = (e) => { if (e.isTrusted && b.contains(e.target)) { e.stopImmediatePropagation(); e.preventDefault(); } }; window.addEventListener('click', window.__bloque, true); }, sel);
        await p.evaluate(() => { document.addEventListener('pointerdown', () => { window.__t0 = performance.now(); window.__vivantAuContact = window.__vivant; }, { capture: true, once: true }); });
        const q = await centre(p, sel); await touche(p, 'touchStart', q); await p.waitForTimeout(70); await touche(p, 'touchEnd'); await p.waitForTimeout(2100);
        if (!clic) await p.evaluate(() => window.removeEventListener('click', window.__bloque, true));
        return { elan: await p.evaluate(() => window.__vivantAuContact), ...(await lire(p, await p.evaluate(() => window.__t0), but)), but };
      };
      const r = await essai('#retourLecon', '#app', 2.6, false);
      dit('2. iPhone, en plein élan et sans même un clic : la flèche ramène à la leçon dès que le doigt se lève', r.elan && bon(r, r.but), JSON.stringify(r));
      await p.evaluate(() => { const g = glisserVers; window.__courses = 0; window.glisserVers = function () { window.__courses++; return g.apply(this, arguments); }; });
      const r3 = await essai('#retourLecon', '#app', 2.6, true), n = await p.evaluate(() => window.__courses);
      dit('3. un toucher complet ne la lance qu\'une fois', bon(r3, r3.but) && n === 1, JSON.stringify({ courses: n, ...r3 }));
      const r4 = await p.evaluate(async () => { const a = document.getElementById('app'); a.scrollTop = a.scrollHeight; await new Promise(r => setTimeout(r, 300)); document.getElementById('retourLecon').click(); await new Promise(r => setTimeout(r, 1900)); return a.scrollTop; });
      dit('4. un clic sans contact (clavier, lecteur d\'écran) marche aussi', Math.abs(r4 - but) <= 1, r4 + ' pour ' + but);
      const r5 = await p.evaluate(() => { const a = document.getElementById('app'); return [getComputedStyle(a).overflowY, a.style.overflowY]; });
      dit('5. la course finie, la page se défile de nouveau, comme avant', /auto|scroll/.test(r5[0]) && r5[1] === style0, JSON.stringify([style0, ...r5]));
      /* Un doigt qui glisse depuis la flèche ne la touche pas. */
      await p.evaluate(() => { window.__courses = 0; window.__elan('#app', 2.6); }); await p.waitForTimeout(400);
      const g = await centre(p, '#retourLecon'); await touche(p, 'touchStart', g); for (let k = 1; k <= 4; k++) { await touche(p, 'touchMove', { x: g.x, y: g.y - 14 * k }); await p.waitForTimeout(12); } await touche(p, 'touchEnd'); await p.waitForTimeout(500);
      dit('5 bis. un doigt qui part de la flèche en glissant ne la déclenche pas', await p.evaluate(() => window.__courses) === 0);
      const r6 = await essai('#barreBas .bb-onglet[data-o="parcours"]', '#app', 2.6, true);
      dit('6a. l\'onglet Parcours retouché en plein élan ramène à la leçon', r6.elan && r6.retour !== null && r6.retour <= 240 && Math.abs(r6.fin - r6.but) <= 1, JSON.stringify(r6));
      await p.evaluate(() => {
        grp.etat = { participe: 'ok' }; grp.liste = [{ id: 'g1', nom: 'Les amis', teinte: 2, nb_membres: 3, notifs: 'tout', non_lus: 0, mentions: 0 }]; grp.membres.g1 = []; grp.profils.u2 = { nom: 'Benoît', couleur: '#E8734C' }; const t0 = Date.now() - 3600e3;
        grp.fils.g1 = { charge: true, tout: true, lu: 0, messages: Array.from({ length: 80 }, (_, i) => ({ id: i + 1, groupe: 'g1', auteur: i % 3 ? 'u2' : 'moi', genre: 'texte', texte: 'Message numéro ' + (i + 1), donnees: {}, cree_le: new Date(t0 + i * 30e3).toISOString(), masque: false, supprime_le: null })) };
        grp.courant = 'g1'; state.screen = 'groupe'; render(); });
      await p.waitForTimeout(1000);
      const zone = await p.evaluate(() => { let z = document.getElementById('filBas').parentElement.querySelector('*'); z = [...document.querySelectorAll('.groupe-ecran *')].find(e => e.scrollHeight > e.clientHeight + 200 && /auto|scroll/.test(getComputedStyle(e).overflowY)); z.id = z.id || 'zoneBanc'; window.__zone = z; window.__film2 = []; (function pas() { window.__film2.push([performance.now(), z.scrollTop]); requestAnimationFrame(pas); })(); return '#' + z.id; });
      await p.evaluate((z) => window.__elan(z, -2.4), zone); await p.waitForTimeout(500);
      await p.evaluate(() => { document.addEventListener('pointerdown', () => { window.__t0 = performance.now(); window.__vivantAuContact = window.__vivant; }, { capture: true, once: true }); });
      const q = await centre(p, '#filBas'); await touche(p, 'touchStart', q); await p.waitForTimeout(70); await touche(p, 'touchEnd'); await p.waitForTimeout(2000);
      const r7 = await p.evaluate(() => { const z = window.__zone, f = window.__film2.filter(x => x[0] >= window.__t0), d = f.find(x => x[1] > f[0][1] + 3); return { elan: window.__vivantAuContact, retour: d ? Math.round(d[0] - window.__t0) : null, reste: Math.round(z.scrollHeight - z.clientHeight - z.scrollTop) }; });
      dit('6b. « revenir en bas » d\'une discussion, en plein élan', r7.elan && r7.retour !== null && r7.retour <= 240 && r7.reste <= 2, JSON.stringify(r7));
    } await B.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — la flèche obéit au doigt, même en plein élan');
  process.exit(ko ? 1 : 0);
})();
