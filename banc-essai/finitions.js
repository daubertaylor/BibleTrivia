/* ====== BANC « LES FINITIONS DE LA v391 » ======
   Ce que Taylor a demandé le 29/11/2026, et ce que ce banc exige :
     1. LES RÉGLAGES REMPLISSENT L'ÉCRAN (« je veux qu'elle prenne bien la
        taille de l'écran, harmonieuse sur tout type d'appareil ») : sur un
        iPhone et un Android, la page ne défile pas et son dernier élément
        (les liens) se pose au bas de l'écran, au pixel ; sur un petit écran,
        rien ne déborde sur rien ; après un changement de taille, elle se
        recale ;
     2. LE VOLUME EST UNE LIGNE COMME LES AUTRES : une seule ligne (pastille,
        mot, curseur, valeur), plus de seconde rangée, et 44 px au doigt ;
     3. « JOUEURS BLOQUÉS » TOUJOURS AU MÊME ENDROIT : connecté, la ligne est
        là même quand l'état des groupes n'a pas encore été lu, dans le
        dernier groupe des Réglages, avec les rapports de bug ; déconnecté,
        elle n'y est pas ;
     4. RETOUCHER L'ONGLET PARCOURS ne fait plus monter le chemin : sur sa
        leçon, rien ne bouge ; loin d'elle, on y revient en glissant ;
     5. LES UNITÉS FERMÉES, sauf les deux premières, ne sont calculées
        qu'près de l'écran (content-visibility), à leur vraie hauteur ;
     6. PLUS AUCUNE VIBRATION : plus un appel à navigator.vibrate, et les
        bulles de texte ne se sélectionnent plus à l'appui long (iPhone) ;
     7. UN JEU VERROUILLÉ DU PARCOURS N'A PLUS D'ÉTIQUETTE « Jeu » ; un jeu
        ouvert garde son nom ;
     8. SUR PC, LES CARTES DE L'ACCUEIL EN DEUX COLONNES (≥ 1 350 px,
        souris) : deux par rangée, la dernière sur toute la largeur, chaque
        sous-titre sur une ligne ; en dessous, une colonne, comme avant ;
     9. LES ICÔNES D'UNE SEULE MAIN : une ombre neutre sous chaque pastille
        (plus de lueur de couleur), une couleur par groupe des Réglages, des
        pictogrammes au trait de 2 ; le guide d'installation d'une seule
        couleur ;
    10. LA FLÈCHE DU PARCOURS A DU RELIEF, et LA CROIX D'UN JOUEUR a sa
        propre couche (Mode Groupe) ;
    11. LE DÉCOR NE BOUGE PAS quand on quitte le champ AVANT que le clavier
        ne descende (Android, fenêtre qui rétrécit) ;
    12. aucune erreur.
   Usage : node banc-essai/finitions.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const SAMSUNG = 'Mozilla/5.0 (Linux; Android 14; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 420) + ')' : '')); };
const errs = [];

async function ouvrir(nav, vp, ua, mobile, avant) {
  const ctx = await nav.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, userAgent: ua, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
  await p.addInitScript(() => { try { if (self !== top) return; } catch (e) { return; }
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: true, music: false, volume: 0.4, rapport: true })); });
  if (avant) await p.addInitScript(avant);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(500);
  return { ctx, p };
}
const reglages = (p) => p.evaluate(async () => {
  openSettings(); await new Promise(r => setTimeout(r, 1100));
  const f = document.querySelector('#settingsVeil .settings-sheet.reglages');
  const der = f.lastElementChild, cs = getComputedStyle(f);
  const bas = der.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(der).marginBottom) || 0);
  const fin = f.getBoundingClientRect().bottom - (parseFloat(cs.paddingBottom) || 0);
  /* Rien ne chevauche rien : chaque enfant commence sous le précédent. (Les
     liens remontent de 1,6 px sous l'ombre de « Partager le jeu » : une marge
     négative voulue, d'avant la v391 — d'où la tolérance de 2 px.) */
  const enf = [...f.children].filter(e => e.getBoundingClientRect().height > 0);
  let chevauche = 0;
  for (let i = 1; i < enf.length; i++) chevauche = Math.max(chevauche, enf[i - 1].getBoundingClientRect().bottom - enf[i].getBoundingClientRect().top);
  return { vide: Math.round((fin - bas) * 10) / 10, defile: f.scrollHeight - f.clientHeight, plein: f.classList.contains('rg-plein'), chevauche: Math.round(chevauche * 10) / 10 };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    /* ---------- 1. les Réglages remplissent l'écran ---------- */
    for (const [nom, vp, ua] of [['iPhone 390 × 844', { width: 390, height: 844 }, IOS], ['Android 412 × 915', { width: 412, height: 915 }, AND], ['grand iPhone 430 × 932', { width: 430, height: 932 }, IOS]]) {
      const { ctx, p } = await ouvrir(nav, vp, ua, true);
      const r = await reglages(p);
      dit('1. ' + nom + ' : les Réglages remplissent l\'écran, sans défiler, les liens posés au bas', r.plein && Math.abs(r.vide) <= 2 && r.defile <= 1 && r.chevauche <= 2, JSON.stringify(r));
      if (nom.startsWith('iPhone')) {
        /* … et se recalent quand la fenêtre change de taille */
        await p.setViewportSize({ width: 390, height: 760 });
        await p.waitForTimeout(500);
        const r2 = await p.evaluate(() => { const f = document.querySelector('#settingsVeil .settings-sheet.reglages'); const der = f.lastElementChild;
          const bas = der.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(der).marginBottom) || 0); const fin = f.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(f).paddingBottom) || 0);
          return { vide: Math.round((fin - bas) * 10) / 10, defile: f.scrollHeight - f.clientHeight }; });
        dit('1. … après un changement de taille (390 × 760), elle se recale', Math.abs(r2.vide) <= 2 && r2.defile <= 1, JSON.stringify(r2));
        /* 2. le volume */
        const v = await p.evaluate(() => {
          const l = document.querySelector('#settingsVeil .set-row.vol-ligne');
          const s = document.getElementById('volSlider'), pc = document.getElementById('volPct');
          return { ligne: !!l, dedans: !!(l && s && pc && l.contains(s) && l.contains(pc) && l.querySelector('.set-ico.vol')), ancienne: document.querySelectorAll('#settingsVeil .vol-row').length,
            doigt: s ? Math.round(s.getBoundingClientRect().height) : 0, uneLigne: l ? Math.round(l.getBoundingClientRect().height) : 0 };
        });
        dit('2. le volume tient sur une ligne (pastille, mot, curseur, valeur), plus de seconde rangée, 44 px au doigt', v.ligne && v.dedans && v.ancienne === 0 && v.doigt >= 40 && v.uneLigne < 80, JSON.stringify(v));
        /* 9. les icônes des Réglages : une couleur par groupe, une ombre neutre, un trait de 2 */
        const ic = await p.evaluate(() => {
          const groupes = [...document.querySelectorAll('#settingsVeil .reglages .set-groupe')].map(g => [...new Set([...g.querySelectorAll('.set-ico')].map(i => getComputedStyle(i).backgroundImage))]);
          const ombres = [...document.querySelectorAll('#settingsVeil .set-ico')].map(i => getComputedStyle(i).boxShadow).filter(b => !/rgba\(36, 24, 12, 0\.2\)/.test(b));
          const traits = [...document.querySelectorAll('#settingsVeil .set-ico svg :is(path, line, circle, rect, polyline)')].map(e => getComputedStyle(e).strokeWidth).filter(w => w !== '2px');
          return { couleurs: groupes.map(g => g.length), ombres: ombres.slice(0, 2), traits: [...new Set(traits)] };
        });
        dit('9. Réglages : une couleur par groupe, la même ombre neutre partout, des traits de 2', ic.couleurs.every(n => n <= 1) && !ic.ombres.length && !ic.traits.length, JSON.stringify(ic));
      }
      await ctx.close();
    }
    {
      const { ctx, p } = await ouvrir(nav, { width: 375, height: 667 }, IOS, true);
      const r = await reglages(p);
      dit('1. petit écran 375 × 667 : rien ne déborde sur rien (la page défile si elle doit)', r.chevauche <= 2 && (r.plein ? Math.abs(r.vide) <= 2 : r.defile >= 0), JSON.stringify(r));
      await ctx.close();
    }

    /* ---------- 3. « Joueurs bloqués » ---------- */
    {
      const { ctx, p } = await ouvrir(nav, { width: 390, height: 844 }, IOS, true);
      const r = await p.evaluate(async () => {
        compte.dispo = true; compte.session = { user: { id: 'moi-0', email: 'j@e.net' } }; compte.etape = 'connecte';
        grp.installe = true; grp.etat = null; grp.bloquesListe = null;
        openSettings(); await new Promise(r => setTimeout(r, 1000));
        const b = document.getElementById('bloquesGo');
        const groupes = [...document.querySelectorAll('#settingsVeil .reglages .set-groupe')];
        const sonGroupe = b ? b.closest('.set-groupe') : null;
        const co = { la: !!b, dernier: !!sonGroupe && sonGroupe === groupes[groupes.length - 1], avecBug: !!sonGroupe && !!sonGroupe.querySelector('.set-ico.rap') };
        closeSettings(); await new Promise(r => setTimeout(r, 900));
        compte.session = null; compte.etape = '';
        openSettings(); await new Promise(r => setTimeout(r, 1000));
        co.deconnecte = !!document.getElementById('bloquesGo');
        return co;
      });
      dit('3. connecté, « Joueurs bloqués » est là sans attendre l\'état des groupes, dans le dernier groupe avec les rapports de bug ; déconnecté, non', r.la && r.dernier && r.avecBug && !r.deconnecte, JSON.stringify(r));
      await ctx.close();
    }

    /* ---------- 4, 5, 7, 10. le Parcours ---------- */
    {
      const { ctx, p } = await ouvrir(nav, { width: 402, height: 874 }, IOS, true, () => {
        try { if (self !== top) return; } catch (e) { return; }
        window.__seme = true;
      });
      await p.evaluate(() => { const f = {}; let k = 0; for (let u = 0; u < PARCOURS.length && k < 18; u++) for (let l = 0; l < LECONS_PAR_UNITE && k < 18; l++, k++) f[cleLecon(u, l)] = '2026-11-01'; localStorage.setItem('bt_parcours', JSON.stringify({ faites: f })); });
      await p.evaluate(() => allerOnglet('parcours'));
      await p.waitForTimeout(1600);
      const filmer = (geste, ms) => p.evaluate(async ([geste, ms]) => {
        const a = document.getElementById('app'); const l = [a.scrollTop]; const t0 = performance.now();
        new Function(geste)();
        await new Promise(ok => { const f = () => { l.push(a.scrollTop); if (performance.now() - t0 < ms) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
        return l;
      }, [geste, ms]);
      const s = await filmer("allerOnglet('parcours')", 900);
      const ecart = Math.max(...s.map(x => Math.abs(x - s[0])));
      dit('4. sur sa leçon, retoucher l\'onglet Parcours ne fait rien bouger', ecart <= 2, 'écart ' + ecart + ' px · départ ' + s[0]);
      const cible = s[0];
      await p.evaluate(() => { document.getElementById('app').scrollTop = 0; });
      await p.waitForTimeout(300);
      const s2 = await filmer("allerOnglet('parcours')", 1400);
      const fin = s2[s2.length - 1], pas = new Set(s2.map(x => Math.round(x))).size;
      const monte = s2.slice(1).every((x, i) => x >= s2[i] - 1);
      dit('4. loin de sa leçon (tout en haut), retoucher l\'onglet y ramène en glissant — jamais vers le haut', Math.abs(fin - cible) <= 30 && pas >= 6 && monte, 'arrivée ' + Math.round(fin) + ' / ' + cible + ' · ' + pas + ' positions');
      await p.waitForTimeout(400);
      const u = await p.evaluate(async () => {
        const l = [...document.querySelectorAll('#app .chemin-ecran .ch-unite.fermee')];
        const cv = l.map(x => getComputedStyle(x).contentVisibility);
        const res = l.map(x => x.getBoundingClientRect().height);
        const st = document.createElement('style'); st.textContent = '.ch-unite.fermee{ content-visibility:visible !important; }'; document.head.appendChild(st);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        const vrai = l.map(x => x.getBoundingClientRect().height);
        st.remove();
        const jeuxFermes = document.querySelectorAll('#app .ch-jeu.fermee').length;
        const etiqFermes = document.querySelectorAll('#app .ch-jeu.fermee .ch-jeu-nom').length;
        const ouverts = [...document.querySelectorAll('#app .ch-jeu.ouverte, #app .ch-jeu.faite')];
        const nomsOuverts = ouverts.filter(j => j.querySelector('.ch-jeu-nom')).length;
        return { n: l.length, cv, ecart: Math.max(0, ...res.map((h, i) => Math.abs(h - vrai[i]))), jeuxFermes, etiqFermes, ouverts: ouverts.length, nomsOuverts };
      });
      dit('5. les unités fermées, sauf les deux premières, ne sont calculées que près de l\'écran — à leur vraie hauteur', u.n >= 4 && u.cv[0] !== 'auto' && u.cv[1] !== 'auto' && u.cv.slice(2).every(x => x === 'auto') && u.ecart <= 1.5,
        u.n + ' unités · ' + u.cv.join(' ') + ' · écart ' + Math.round(u.ecart * 100) / 100 + ' px');
      dit('7. un jeu verrouillé n\'a plus d\'étiquette « Jeu » ; un jeu ouvert garde son nom', u.jeuxFermes >= 2 && u.etiqFermes === 0 && u.nomsOuverts === u.ouverts, JSON.stringify(u).slice(0, 200));
      /* 10. la flèche, loin de la leçon */
      await p.evaluate(() => { document.getElementById('app').scrollTop = 0; });
      await p.waitForTimeout(900);
      const f = await p.evaluate(() => { const b = document.querySelector('.retour-lecon'); if (!b) return null; const c = getComputedStyle(b); return { l: Math.round(b.getBoundingClientRect().width), ombre: c.boxShadow }; });
      /* Le relief des pierres : le bas épaissi d'un trait plus sombre, en dedans (une ombre intérieure tirée vers le haut). */
      dit('10. la flèche qui ramène à sa leçon a le relief des pierres', !!f && f.l >= 50 && /0px -\d[\d.]*px 0px 0px inset/.test(f.ombre), f ? f.l + ' px · ' + f.ombre.slice(0, 90) : 'absente');
      await ctx.close();
    }

    /* ---------- 6. plus aucune vibration ---------- */
    {
      const racine = path.resolve(__dirname, '..');
      const src = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
      const appels = (src.match(/navigator\.vibrate\s*\(/g) || []).length;
      const { ctx, p } = await ouvrir(nav, { width: 390, height: 844 }, IOS, true);
      const sel = await p.evaluate(() => { const d = document.createElement('div'); d.className = 'b-bulle'; d.innerHTML = '<span>Bonjour</span>'; document.body.appendChild(d);
        const r = [getComputedStyle(d).userSelect || getComputedStyle(d).webkitUserSelect, getComputedStyle(d.firstChild).userSelect || getComputedStyle(d.firstChild).webkitUserSelect]; d.remove(); return r; });
      dit('6. plus un appel à navigator.vibrate ; une bulle ne se sélectionne plus à l\'appui long', appels === 0 && sel.every(x => x === 'none'), appels + ' appel(s) · bulle ' + sel.join('/'));
      /* 10. la croix d'un joueur a sa propre couche */
      const x = await p.evaluate(async () => { state.teams = [{ name: 'Taylor' }, { name: 'Joueur 2' }, { name: 'Joueur 3' }]; saveTeams();
        const carte = [...document.querySelectorAll('.mode-card')].find(c => /Groupe/.test(c.textContent)); carte.click();
        await new Promise(r => setTimeout(r, 1100)); const l = [...document.querySelectorAll('#app .screen:not(.screen-exit) .pl-x')]; return { n: l.length, wc: [...new Set(l.map(e => getComputedStyle(e).willChange))] }; });
      dit('10. Mode Groupe : la croix d\'un joueur a sa propre couche', x.n >= 3 && x.wc.length === 1 && x.wc[0] === 'transform', JSON.stringify(x));
      /* 9. le guide d'installation : une seule couleur */
      const g = await p.evaluate(async () => { closeModal && closeModal(); state.screen = 'mode'; render(); await new Promise(r => setTimeout(r, 400)); openFsGuide(); await new Promise(r => setTimeout(r, 900));
        return [...new Set([...document.querySelectorAll('#installVeil .install-etapes .set-ico')].map(i => getComputedStyle(i).backgroundImage))].length; });
      dit('9. le guide d\'installation : ses trois gestes d\'une seule couleur', g === 1, g + ' couleur(s)');
      await ctx.close();
    }

    /* ---------- 8, 9. l'accueil sur PC et sur téléphone ---------- */
    for (const [nom, vp, souris, grille] of [['PC 1440 × 900', { width: 1440, height: 900 }, true, true], ['PC 1920 × 1080', { width: 1920, height: 1080 }, true, true], ['PC 1280 × 800', { width: 1280, height: 800 }, true, false], ['iPhone 390 × 844', { width: 390, height: 844 }, false, false]]) {
      const { ctx, p } = await ouvrir(nav, vp, souris ? undefined : IOS, !souris);
      const r = await p.evaluate(() => {
        const h = document.querySelector('.accueil > .home-cartes');
        const b = [...h.querySelectorAll(':scope > button')];
        const gauches = [...new Set(b.map(x => Math.round(x.getBoundingClientRect().left)))];
        const der = b[b.length - 1], hr = h.getBoundingClientRect();
        const sousTitres = [...h.querySelectorAll('.mode-desc')].map(d => d.getClientRects().length <= 1 && d.getBoundingClientRect().height < parseFloat(getComputedStyle(d).fontSize) * 1.7);
        const ombres = [...document.querySelectorAll('.accueil .mode-icon')].map(i => getComputedStyle(i).boxShadow).filter(s => !/rgba\(36, 24, 12, 0\.2\)/.test(s));
        const traits = [...new Set([...document.querySelectorAll('.accueil .mode-icon svg :is(path, line, circle, rect, polyline, polygon)')].map(e => getComputedStyle(e).strokeWidth))];
        return { grille: getComputedStyle(h).display === 'grid', colonnes: gauches.length, pleine: Math.abs(der.getBoundingClientRect().width - hr.width) <= 1, uneLigne: sousTitres.every(Boolean), ombres: ombres.length, traits, bas: Math.round(h.getBoundingClientRect().bottom), H: innerHeight };
      });
      if (grille) dit('8. ' + nom + ' : deux colonnes, la dernière carte sur toute la largeur, chaque sous-titre sur une ligne', r.grille && r.colonnes === 2 && r.pleine && r.uneLigne && r.bas <= r.H, JSON.stringify(r));
      else dit('8. ' + nom + ' : une seule colonne, comme avant', !r.grille && r.colonnes === 1, JSON.stringify(r));
      if (nom === 'iPhone 390 × 844') dit('9. accueil : la même ombre neutre sous chaque pastille, des pictogrammes au trait de 2', r.ombres === 0 && r.traits.length === 1 && r.traits[0] === '2px', JSON.stringify({ ombres: r.ombres, traits: r.traits }));
      await ctx.close();
    }

    /* ---------- 11. le décor, quand on quitte le champ avant que le clavier descende ---------- */
    {
      const W = 412, H = 915, KB = 330;
      const { ctx, p } = await ouvrir(nav, { width: W, height: H }, SAMSUNG, true);
      await p.evaluate(() => { state.screen = 'profile'; render(); });
      await p.waitForTimeout(1000);
      const decor = () => p.evaluate(() => { const r = document.getElementById('bg-layer').getBoundingClientRect(); return Math.round(r.top) + '/' + Math.round(r.height); });
      const repos = await decor(); const vu = [];
      await p.locator('#profileName').tap(); await p.waitForTimeout(120);
      for (const f of [0.33, 0.66, 1]) { await p.setViewportSize({ width: W, height: H - Math.round(KB * f) }); await p.waitForTimeout(60); vu.push(await decor()); }
      await p.waitForTimeout(700);
      await p.evaluate(() => document.activeElement && document.activeElement.blur());
      await p.waitForTimeout(40); vu.push(await decor());
      for (const f of [0.66, 0.33, 0]) { await p.setViewportSize({ width: W, height: H - Math.round(KB * f) }); await p.waitForTimeout(60); vu.push(await decor()); }
      await p.waitForTimeout(700); vu.push(await decor());
      const bouge = vu.filter(x => x !== repos);
      dit('11. Android : le champ quitté avant que le clavier descende, le décor ne bouge pas d\'un pixel', !bouge.length, 'repos ' + repos + (bouge.length ? ' · vu ' + vu.join(' ') : ''));
      await ctx.close();
    }
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('12. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — les finitions de la v391 tiennent');
  process.exit(ko ? 1 : 0);
})();
