/* ====== (v387) SUR PC, L'ICÔNE PREND LA PLACE QUI RESTE ======
   « Sur la version PC, l'icône qui est censée afficher les versets, elle est
     trop petite : fais en sorte qu'elle soit plus cohérente avec la version
     PC. » (Taylor)
   La v386 la réglait sur la hauteur de la page : sur un portable (fenêtre de
   600 à 800 px de haut), elle restait à 67-105 px. Elle prend maintenant la
   place libre au-dessus des cartes, mesurée au rendu. Pour huit fenêtres de
   PC (Windows à 150 % et 125 %, MacBook Air, écrans de bureau) :
     1. l'icône ne rapetisse jamais, et grandit là où la place le permet ;
     2. les cartes gardent leur air : 14 px au moins entre elles et au-dessus
        de la barre (ou ce qu'elles avaient, si c'était moins) ;
     3. la page ne défile pas ;
     4. son cadre blanc (5 px, v432 ; c'était un halo doré) tient entier, à 4 px au moins du haut de l'écran ;
     5. elle ne dépasse pas son plafond (9,8 rem) ;
   puis :
     6. la fenêtre agrandie, l'icône est refaite à la nouvelle place ;
     7. un téléphone et une tablette ne sont pas touchés ;
     8. aucune erreur.
   Usage : node banc-essai/icone-pc.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 600) + ')' : '')); };

const ouvrir = async (nav, errs, opts) => {
  const ctx = await nav.newContext(Object.assign({ serviceWorkers: 'block' }, opts));
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
  await ctx.addInitScript(() => { try { if (self !== top) return; } catch (e) { return; }
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Élise', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(1200);
  return { ctx, p };
};
/* Le relevé, avec la règle puis sans elle (la même page, la classe retirée). */
const relever = (p) => p.evaluate(() => {
  const ec = document.querySelector('#app > .screen.accueil'), z = ec.querySelector('.hero-zone');
  const m = () => {
    const ic = z.querySelector('.hero-icon'), wr = z.querySelector('.hero-icon-wrap').getBoundingClientRect();
    const c = [...ec.querySelectorAll('.home-cartes > .mode-card, .home-cartes > .parcours-card')].map(x => x.getBoundingClientRect());
    const barre = document.getElementById('barreBas').getBoundingClientRect();
    const app = document.getElementById('app');
    return { icone: ic.offsetWidth, halo: Math.round(wr.top - 5), ecart: Math.round(c[1].top - c[0].bottom),
             dessous: Math.round(barre.top - c[c.length - 1].bottom), deborde: app.scrollHeight - app.clientHeight };
  };
  const avec = m(), classe = z.classList.contains('hero-pc'), val = z.style.getPropertyValue('--hero-pc');
  z.classList.remove('hero-pc'); const sans = m(); if (classe) z.classList.add('hero-pc');
  const plafond = 9.8 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  return { avec, sans, classe, val, plafond };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const tailles = [[1280, 600], [1280, 650], [1366, 700], [1536, 730], [1440, 790], [1600, 800], [1440, 900], [1920, 1080]];
    const lignes = [];
    let pire = { air: true, airTxt: [], deborde: 0, halo: 99, plafond: true, recule: false };
    for (const [w, h] of tailles) {
      const { ctx, p } = await ouvrir(nav, errs, { viewport: { width: w, height: h } });
      const r = await relever(p);
      if (!(r.avec.ecart >= Math.min(14, r.sans.ecart) && r.avec.dessous >= Math.min(14, r.sans.dessous))) { pire.air = false; pire.airTxt.push(w + '×' + h); }
      pire.deborde = Math.max(pire.deborde, r.avec.deborde);
      pire.halo = Math.min(pire.halo, r.avec.halo);
      if (r.avec.icone > r.plafond + 0.5) pire.plafond = false;
      if (r.avec.icone < r.sans.icone) pire.recule = true;
      lignes.push(w + '×' + h + ' : ' + r.sans.icone + ' → ' + r.avec.icone + ' px' + (r.classe ? '' : ' (pas de place)') + ', halo à ' + r.avec.halo + ' px, entre les cartes ' + r.sans.ecart + ' → ' + r.avec.ecart + ' px, au-dessus de la barre ' + r.sans.dessous + ' → ' + r.avec.dessous + ' px');
      await ctx.close();
    }
    console.log('    ' + lignes.join('\n    '));
    const gagne = lignes.filter(l => !l.includes('pas de place')).length;
    dit('1. l\'icône ne rapetisse jamais, et grandit là où la place le permet', !pire.recule && gagne >= 5, gagne + ' fenêtres sur ' + tailles.length + ' lui font de la place');
    dit('2. les cartes gardent leur air (14 px au moins entre elles et au-dessus de la barre)', pire.air, pire.airTxt.join(', '));
    dit('3. la page ne défile pas', pire.deborde <= 0, 'dépassement le plus grand : ' + pire.deborde + ' px');
    dit('4. son cadre blanc tient entier, à 4 px au moins du haut de l\'écran', pire.halo >= 4, 'le plus haut : ' + pire.halo + ' px');
    dit('5. elle ne dépasse pas son plafond (9,8 rem)', pire.plafond);

    /* ---- 6 ---- */
    const { ctx, p } = await ouvrir(nav, errs, { viewport: { width: 1536, height: 730 } });
    const r1 = await relever(p);
    await p.setViewportSize({ width: 1920, height: 1080 });
    await p.waitForTimeout(700);
    const r2 = await relever(p);
    dit('6. la fenêtre agrandie, l\'icône est refaite à la nouvelle place', r2.avec.icone > r1.avec.icone && r2.avec.deborde <= 0 && r2.avec.halo >= 4,
      '1536×730 : ' + r1.avec.icone + ' px ; agrandie en 1920×1080 : ' + r2.avec.icone + ' px, halo à ' + r2.avec.halo + ' px');
    await ctx.close();

    /* ---- 7 ---- */
    const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const IPAD = 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    const t1 = await ouvrir(nav, errs, { viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS });
    const rt = await relever(t1.p); await t1.ctx.close();
    const t2 = await ouvrir(nav, errs, { viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IPAD });
    const rp = await relever(t2.p); await t2.ctx.close();
    dit('7. un téléphone et une tablette ne sont pas touchés', !rt.classe && !rp.classe && rt.avec.icone === rt.sans.icone && rp.avec.icone === rp.sans.icone,
      'iPhone ' + rt.avec.icone + ' px, iPad ' + rp.avec.icone + ' px');
  } catch (e) {
    console.log('  KO  le banc s\'est arrêté : ' + (e.stack || e).toString().slice(0, 500)); ko++;
  }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — sur PC, l\'icône prend la place qui reste, sans rien pousser');
  process.exit(ko ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
