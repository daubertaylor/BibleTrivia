/* ====== BANC « LE SITE A SON RETOUR » (v385) ======
   « Lorsque je suis sur cette page précise et que je reviens en arrière, je
     dois revenir sur la page précédente et pas sur le jeu. » (IMG_4369 : la
     Politique de confidentialité, ouverte par un lien depuis le Guide.)
   Ce banc ouvre le site dans le jeu sur le Guide, le fait défiler, suit le
   VRAI lien « Confidentialité » de la page, puis :
     1. la flèche ‹ ramène au Guide — pas au jeu —, à l'endroit où on l'avait
        laissé (défilement compris), titre et onglet compris ;
     2. une seconde flèche, plus rien derrière : le site se referme ;
     3. le geste depuis le bord, au doigt : les deux pages suivent le doigt,
        et lâché au-delà du tiers, le Guide revient ; lâché tôt, tout revient
        en place (la page reste, le Guide se recache) ;
     4. un onglet touché repart de zéro : le retour referme alors le site ;
     5. Android : le bouton retour du téléphone fait la même chose, et le
        site reste ouvert avec sa marque reposée (un second retour le ferme) ;
     6. aucune erreur.
   Usage : node banc-essai/site-retour.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const page = async (ua) => {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await ctx.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices/, r => r.abort());
    /* Le serveur des bancs ne connaît pas les adresses sans « .html » (le vrai site, si) */
    await ctx.route(/\/confidentialite(\?.*)?$/, async r => { const rep = await r.fetch({ url: r.request().url().replace(/\/confidentialite(\?.*)?$/, '/confidentialite.html') }); r.fulfill({ response: rep }); });
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.waitForTimeout(800);
    return p;
  };
  /* L'état du site : titre, onglet, la page vue, les pages gardées. */
  const etat = (p) => p.evaluate(() => {
    const v = document.getElementById('siteVeil');
    if (!v || v.classList.contains('closing')) return { ferme: true };
    const vues = [...v.querySelectorAll('.site-couche')].filter(c => getComputedStyle(c).visibility !== 'hidden');
    const f = vues.length ? vues[vues.length - 1].querySelector('.site-cadre') : null;
    let ici = '', y = -1; try { ici = f.contentWindow.location.pathname; y = Math.round(f.contentWindow.scrollY); } catch (e) {}
    const onglet = v.querySelector('.so-onglet.actif');
    return { ferme: false, titre: (v.querySelector('.page-tete .st-mot') || {}).textContent || '', onglet: onglet ? onglet.textContent.trim() : '',
      ici, y, vues: vues.length, couches: v.querySelectorAll('.site-couche').length, hist: (v._hist || []).length };
  });
  const charge = (p) => p.waitForFunction(() => { const v = document.getElementById('siteVeil'); if (!v) return false;
    const c = [...v.querySelectorAll('.site-couche')].pop(); const f = c && c.querySelector('.site-cadre');
    try { return f.contentDocument.readyState === 'complete' && f.contentDocument.body && f.contentDocument.body.children.length > 0; } catch (e) { return false; } }, null, { timeout: 15000 });
  /* Le Guide, défilé, puis le vrai lien « Confidentialité » de la page. */
  const versConfidentialite = async (p) => {
    await p.evaluate(() => ouvrirSite('guide/'));
    await charge(p); await p.waitForTimeout(900);
    await p.evaluate(() => { const f = document.querySelector('#siteVeil .site-cadre'); f.contentWindow.scrollTo(0, 600); });
    await p.waitForTimeout(200);
    const lien = await p.evaluate(() => { const f = [...document.querySelectorAll('#siteVeil .site-cadre')].pop(); const d = f.contentDocument;
      const a = [...d.querySelectorAll('a[href]')].find(x => /confidentialite/.test(x.getAttribute('href'))); if (!a) return null; a.click(); return a.getAttribute('href'); });
    await p.waitForTimeout(400); await charge(p); await p.waitForTimeout(900);
    return lien;
  };
  try {
    /* ---- 1, 2 ---- */
    const p = await page(IOS);
    const lien = await versConfidentialite(p);
    const e0 = await etat(p);
    await p.evaluate(() => document.querySelector('#siteVeil .page-tete .sheet-grab').click());
    await p.waitForTimeout(900);
    const e1 = await etat(p);
    dit('1. la flèche ‹ ramène au Guide (pas au jeu), défilement, titre et onglet compris',
      !!lien && e0.titre === 'Politique de confidentialité' && !e1.ferme && /\/guide\//.test(e1.ici) && e1.y === 600 && e1.titre === 'Guide' && e1.onglet === 'Guide' && e1.couches === 1,
      'lien ' + lien + ' · avant ' + JSON.stringify(e0) + ' · après ' + JSON.stringify(e1));
    await p.evaluate(() => document.querySelector('#siteVeil .page-tete .sheet-grab').click());
    await p.waitForTimeout(900);
    const e2 = await etat(p);
    dit('2. une seconde flèche, plus rien derrière : le site se referme', e2.ferme, JSON.stringify(e2));

    /* ---- 3 : au doigt ---- */
    await versConfidentialite(p);
    const geste = async (jusqu, pas, attente) => {
      const b = await p.evaluate(() => { const r = document.querySelector('#siteVeil .site-bord').getBoundingClientRect(); return { x: r.left + 6, y: r.top + r.height / 2 }; });
      await p.evaluate(([x, y]) => { const el = document.querySelector('#siteVeil .site-bord');
        const ev = (t, cx) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: cx, clientY: y, isPrimary: true }));
        window.__geste = ev; ev('pointerdown', x); }, [b.x, b.y]);
      const mi = [];
      for (let i = 1; i <= pas; i++) {
        await p.evaluate(([cx]) => window.__geste('pointermove', cx), [b.x + jusqu * i / pas]);
        await p.waitForTimeout(attente);
        if (i === Math.round(pas / 2)) mi.push(await p.evaluate(() => { const c = [...document.querySelectorAll('#siteVeil .site-couche')];
          return c.map(x => ({ t: x.style.transform, vis: getComputedStyle(x).visibility })); }));
      }
      await p.evaluate(([cx]) => window.__geste('pointerup', cx), [b.x + jusqu]);
      await p.waitForTimeout(700);
      return mi[0];
    };
    const court = await geste(70, 6, 60);
    const e3 = await etat(p);
    const garde = await p.evaluate(() => [...document.querySelectorAll('#siteVeil .site-couche')].map(c => c.classList.contains('gardee')));
    const long = await geste(260, 8, 20);
    const e4 = await etat(p);
    dit('3. au doigt : les deux pages suivent ; lâché tôt, tout revient (le Guide se recache) ; au-delà du tiers, le Guide revient',
      !!court && court.length === 2 && court.every(c => c.vis === 'visible') && /translateX\(-/.test(court[0].t) && /translateX\(\d/.test(court[1].t)
        && !e3.ferme && e3.titre === 'Politique de confidentialité' && garde.join() === 'true,false'
        && !e4.ferme && /\/guide\//.test(e4.ici) && e4.y === 600 && e4.titre === 'Guide' && e4.couches === 1,
      'à mi-geste ' + JSON.stringify(court) + ' · lâché tôt ' + JSON.stringify(e3) + ' gardées ' + garde.join() + ' · au-delà ' + JSON.stringify(e4));
    await p.evaluate(() => fermerFeuilleGroupe('siteVeil'));
    await p.waitForTimeout(800);

    /* ---- 4 : un onglet repart de zéro ---- */
    await versConfidentialite(p);
    await p.evaluate(() => allerSite(5));   // FAQ (v386 : « Questions bibliques » est le deuxième onglet ; v388 : « Versets bibliques » le troisième)
    await p.waitForTimeout(400); await charge(p); await p.waitForTimeout(900);
    const e5 = await etat(p);
    await p.evaluate(() => document.querySelector('#siteVeil .page-tete .sheet-grab').click());
    await p.waitForTimeout(900);
    const e6 = await etat(p);
    dit('4. un onglet touché repart de zéro : plus de page gardée, et le retour referme le site',
      !e5.ferme && e5.titre === 'FAQ' && e5.hist === 0 && e5.couches === 1 && e6.ferme, JSON.stringify(e5) + ' → ' + JSON.stringify(e6));
    await p.close();

    /* ---- 5 : Android, le bouton retour du téléphone ---- */
    const a = await page(ANDROID);
    await versConfidentialite(a);
    const m0 = await a.evaluate(() => history.length);
    await a.evaluate(() => history.back());
    await a.waitForTimeout(1000);
    const e7 = await etat(a);
    const arme = await a.evaluate(() => (typeof retourArme !== 'undefined') ? retourArme : null);
    await a.evaluate(() => history.back());
    await a.waitForTimeout(1000);
    const e8 = await etat(a);
    const ici = await a.evaluate(() => location.pathname);
    dit('5. Android : le retour du téléphone ramène au Guide, le site reste ouvert (marque reposée) ; un second retour le ferme, sans quitter le jeu',
      !e7.ferme && /\/guide\//.test(e7.ici) && e7.titre === 'Guide' && arme === true && e8.ferme && /index\.html$|\/$/.test(ici),
      'historique ' + m0 + ' · après un retour ' + JSON.stringify(e7) + ' marque ' + arme + ' · après deux ' + JSON.stringify(e8) + ' ' + ici);
    await a.close();
  } catch (e) { errs.push('le banc s\'est arrêté : ' + (e.stack || e.message)); }
  dit('6. aucune erreur', errs.length === 0, errs.join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — le retour ramène à la page d\'avant, et seulement ensuite au jeu');
  process.exit(ko ? 1 : 0);
})();
