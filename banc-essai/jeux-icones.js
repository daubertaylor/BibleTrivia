/* ====== BANC « LES ICÔNES DES JEUX D'UNE SEULE MAIN » (v394) ======
   « Et aussi pour ces icônes-là, tu fais la même aussi. » (Taylor,
   30/11/2026, capture de l'onglet Jeux, après les objectifs et les logos
   des groupes.) Ce que ce banc exige :
     1. les cinq jeux et le jeu du jour portent chacun l'icône de leur jeu ;
     2. PLEINS, comme tous les pictogrammes du jeu depuis la v432 (ils
        étaient au trait de 2 jusque-là) ;
     3. LE MÊME CARRÉ : l'encre de chaque dessin mesure de 17 à 22,5 sur 24,
        centrée à 0,8 près ;
     4. une couleur de la palette par jeu, cinq couleurs différentes, et le
        jeu du jour dans la couleur de son jeu ;
     5. aucune erreur.
   Usage : node banc-essai/jeux-icones.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const ENCRE = require('./encre.js');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const errs = [];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
    await p.addInitScript(() => { try { if (self !== top) return; } catch (e) { return; }
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.evaluate(() => allerOnglet('jeux'));
    await p.waitForTimeout(1400);
    const r = await p.evaluate(() => {
      const nu = (svg) => {
        const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-200px;top:0;width:24px;height:24px'; d.innerHTML = svg; document.body.appendChild(d);
        const s = d.querySelector('svg'), formes = [...s.querySelectorAll('path, circle, ellipse, rect, polyline, polygon, line')];
        const o = { svg, plein: s.classList.contains('plein'), pleines: formes.filter(f => getComputedStyle(f).fill !== 'none').length };
        d.remove(); return o;
      };
      const fond = (el) => el ? getComputedStyle(el).backgroundImage : '';
      /* Un dessin relu par le navigateur s'écrit autrement que sa source (<path></path>) : on compare deux relectures. */
      const relu = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.firstElementChild ? d.firstElementChild.outerHTML : ''; };
      const pal = (n) => { const d = document.createElement('div'); d.style.background = 'var(--pal-' + n + ')'; document.body.appendChild(d); const v = getComputedStyle(d).backgroundImage; d.remove(); return v; };
      const grille = [...document.querySelectorAll('.jx-tuile')].map(t => ({ ico: t.querySelector('.jx-ico svg') ? t.querySelector('.jx-ico svg').outerHTML : '', fond: fond(t.querySelector('.jx-ico')) }));
      const duJour = document.querySelector('.jx-ico.grand');
      const jdj = jeuDuJour();
      return {
        jeux: JEUX.map(j => Object.assign({ id: j.id, teinte: j.teinte, palette: pal(j.teinte) }, nu(plein(j.ico)))),
        grille, duJour: { fond: fond(duJour), ico: duJour && duJour.querySelector('svg') ? duJour.querySelector('svg').outerHTML : '', attendu: relu(plein(jdj.ico)), palette: pal(jdj.teinte) },
        icones: JEUX.map(j => relu(plein(j.ico))),
      };
    });
    /* 1 */
    const parTuile = r.grille.length === 5 && r.grille.every((g, i) => g.ico && g.ico === r.icones[i]);
    dit('1. les cinq jeux et le jeu du jour portent l\'icône de leur jeu', parTuile && r.duJour.ico === r.duJour.attendu, r.grille.length + ' tuiles' + (r.duJour.ico ? ' · jeu du jour' : ' · jeu du jour sans icône'));
    /* 2 */
    const fautes2 = r.jeux.filter(j => !(j.plein && j.pleines > 0)).map(j => j.id);
    dit('2. pleins, comme tous les pictogrammes du jeu', !fautes2.length, fautes2.join(' · ') || r.jeux.length + ' dessins pleins');
    /* 3 */
    await p.evaluate(ENCRE);
    for (const j of r.jeux) j.encre = await p.evaluate((s) => window.__encre(s), j.svg);
    const tailles = r.jeux.map(j => { const { x, y, w, h } = j.encre; return { id: j.id, grand: Math.max(w, h), dx: x + w / 2 - 12, dy: y + h / 2 - 12 }; });
    const hors = tailles.filter(t => t.grand < 17 || t.grand > 22.5 || Math.abs(t.dx) > 0.8 || Math.abs(t.dy) > 0.8);
    dit('3. le même carré : l\'encre de chaque dessin mesure de 17 à 22,5 sur 24, centrée à 0,8 près', !hors.length,
      (hors.length ? hors : tailles).map(t => t.id + ' ' + t.grand.toFixed(1) + ' (' + t.dx.toFixed(1) + ', ' + t.dy.toFixed(1) + ')').join(' · '));
    /* 4 */
    const couleurs = new Set(r.jeux.map(j => j.palette));
    const ok4 = r.jeux.every(j => j.palette && j.palette !== 'none') && couleurs.size === 5 && r.grille.every((g, i) => g.fond === r.jeux[i].palette) && r.duJour.fond === r.duJour.palette;
    dit('4. une couleur de la palette par jeu, cinq différentes, et le jeu du jour dans la couleur de son jeu', ok4, r.jeux.map(j => j.id + ' ' + j.teinte).join(' · '));
    await ctx.close();
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — les icônes des jeux sont d\'une seule main');
  process.exit(ko ? 1 : 0);
})();
