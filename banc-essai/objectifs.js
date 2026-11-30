/* ====== BANC « LES OBJECTIFS D'UNE SEULE MAIN » (v392) ======
   « Ici, au niveau des badges d'objectifs, vérifie qu'ils sont tous bien dans
   la cohérence par rapport aux dernières mises à jour. Je veux que tout soit
   top et bien clean ; tu peux les modifier s'il y a besoin, ou changer les
   couleurs. » (Taylor, 30/11/2026, capture de la Progression, 16/16.)
   Ce que ce banc exige :
     1. seize objectifs, seize tuiles ;
     2. AU TRAIT, comme toutes les icônes depuis la v391 : aucune forme
        pleine, et un trait de 2 sur la grille de 24, même dans un dessin
        agrandi par un « transform » (son trait est compensé) ;
     3. LE MÊME CARRÉ : chaque dessin mesure de 15 à 19,5 sur 24 dans sa plus
        grande dimension, centré à 1,5 près ; plus de couronne large à côté
        de pas minuscules ;
     4. UNE COULEUR PAR FAMILLE, prise dans la palette : les bonnes réponses
        en indigo, les livres en or, les exploits d'une partie (séries, sans
        faute) en corail, la régularité en vert ;
     5. chaque famille D'UN SEUL BLOC dans l'ordre de lecture, et aucune
        couleur seule (l'Explorateur était le seul bleu) ;
     6. LA MÊME OMBRE sous les seize tuiles, celle des pastilles des Réglages :
        neutre, jamais de la couleur de la tuile ;
     7. LE MÊME DESSIN ET LA MÊME COULEUR PARTOUT : la fiche d'un objectif et
        le bandeau « Objectif débloqué » ; les bandeaux des gemmes et de la
        flamme gelée gardent leur bleu ;
     8. aucune erreur.
   Usage : node banc-essai/objectifs.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const errs = [];
const FAMILLES = {
  indigo: ['pas', 'centurion', 'erudit', 'millenaire'],
  or: ['premier-livre', 'explorateur', 'bibliophile', 'pentateuque', 'evangiles', 'prophetes', 'toute-bible'],
  corail: ['serie10', 'serie20', 'sans-faute'],
  vert: ['fidele7', 'assidu'],
};
const famille = (id) => Object.keys(FAMILLES).find(f => FAMILLES[f].includes(id));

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
    /* Tout gagné, comme sur la capture de Taylor : seize tuiles en couleur. */
    await p.evaluate(() => {
      const books = {}; BIBLE_BOOKS.forEach(b => { books[b] = 40; });
      const ach = {}; ACHIEVEMENTS.forEach(a => { ach[a.id] = 1; });
      saveProgress({ books, totalCorrect: 1908, bestStreak: 21, flawless: 1, ach });
      openParcours();
    });
    await p.waitForTimeout(1400);

    /* Ce que la grille montre, tuile par tuile. */
    const LIRE = (racine) => {
      const echelle = (el, svg) => { let k = 1; for (let e = el; e && e !== svg; e = e.parentNode) { const t = e.transform && e.transform.baseVal; if (t && t.numberOfItems) { const m = t.consolidate().matrix; k *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); } } return k; };
      return (t) => {
        const svg = t.querySelector(':scope > svg');
        if (!svg) return null;
        const formes = [...svg.querySelectorAll('path, circle, ellipse, rect, polyline, polygon, line')];
        const bb = svg.getBBox(), cs = getComputedStyle(t);
        return {
          classe: [...t.classList].find(c => c.startsWith('c-')) || '',
          fond: cs.backgroundImage, ombre: cs.boxShadow,
          pleines: formes.filter(f => getComputedStyle(f).fill !== 'none').length,
          traits: [...new Set(formes.map(f => (parseFloat(getComputedStyle(f).strokeWidth) * echelle(f, svg)).toFixed(2)))],
          bb: [bb.x, bb.y, bb.width, bb.height].map(v => +v.toFixed(2)),
          dessin: svg.outerHTML,
        };
      };
    };
    const grille = await p.evaluate((LIRE) => {
      const lire = eval(LIRE)();
      return [...document.querySelectorAll('.ach-grid .ach')].map((b, i) => Object.assign({ id: ACHIEVEMENTS[i] && ACHIEVEMENTS[i].id }, lire(b.querySelector('.ach-tile'))));
    }, LIRE.toString());
    const palette = await p.evaluate((noms) => {
      const o = {};
      for (const n of noms) { const d = document.createElement('div'); d.style.background = 'var(--pal-' + n + ')'; document.body.appendChild(d); o[n] = getComputedStyle(d).backgroundImage; d.remove(); }
      const d = document.createElement('span'); d.className = 'set-ico sfx'; d.style.cssText = 'position:fixed;left:-99px'; document.body.appendChild(d);
      o.ombreReglages = getComputedStyle(d).boxShadow; d.remove();
      return o;
    }, ['indigo', 'or', 'corail', 'vert', 'ciel']);

    /* 1 */
    dit('1. seize objectifs, seize tuiles', grille.length === 16 && grille.every(g => g && g.id), grille.length + ' tuiles');

    /* 2 */
    const pleins = grille.filter(g => g.pleines), traits = grille.filter(g => g.traits.some(w => Math.abs(w - 2) > 0.05));
    dit('2. au trait, comme toutes les icônes du jeu : aucune forme pleine, un trait de 2 sur 24 (compensé dans un dessin agrandi)', !pleins.length && !traits.length,
      (pleins.length ? 'pleins : ' + pleins.map(g => g.id + ' (' + g.pleines + ')').join(', ') + ' · ' : '') + (traits.length ? 'traits : ' + traits.map(g => g.id + ' ' + g.traits.join('/')).join(', ') : 'trait ' + [...new Set(grille.flatMap(g => g.traits))].join('/')));

    /* 3 */
    const tailles = grille.map(g => { const [x, y, w, h] = g.bb; return { id: g.id, grand: Math.max(w, h), dx: x + w / 2 - 12, dy: y + h / 2 - 12 }; });
    const horsCarre = tailles.filter(t => t.grand < 15 || t.grand > 19.5 || Math.abs(t.dx) > 1.5 || Math.abs(t.dy) > 1.5);
    const ecart = (k) => { const v = tailles.map(t => t[k]); return Math.min(...v).toFixed(1) + '–' + Math.max(...v).toFixed(1); };
    dit('3. le même carré : chaque dessin mesure de 15 à 19,5 sur 24, centré à 1,5 près', !horsCarre.length,
      horsCarre.length ? horsCarre.map(t => t.id + ' ' + t.grand.toFixed(1) + ' (' + t.dx.toFixed(1) + ', ' + t.dy.toFixed(1) + ')').join(' · ') : 'tailles ' + ecart('grand') + ' · décalages ' + ecart('dx') + ' / ' + ecart('dy'));

    /* 4 */
    const fausses = grille.filter(g => g.fond !== palette[famille(g.id)] || g.classe !== 'c-' + famille(g.id));
    dit('4. une couleur par famille, prise dans la palette : réponses en indigo, livres en or, exploits d\'une partie en corail, régularité en vert', !fausses.length,
      fausses.length ? fausses.map(g => g.id + ' : ' + g.classe + ' au lieu de c-' + famille(g.id)).join(' · ') : Object.keys(FAMILLES).map(f => f + ' ' + FAMILLES[f].length).join(' · '));

    /* 5 */
    const suite = grille.map(g => g.fond);
    const blocs = suite.filter((f, i) => i === 0 || f !== suite[i - 1]).length, couleurs = [...new Set(suite)];
    const seules = couleurs.filter(c => suite.filter(x => x === c).length < 2);
    dit('5. chaque famille d\'un seul bloc dans l\'ordre de lecture, et aucune couleur seule', blocs === couleurs.length && !seules.length,
      blocs + ' bloc(s) pour ' + couleurs.length + ' couleur(s)' + (seules.length ? ' · seule(s) : ' + grille.filter(g => seules.includes(g.fond)).map(g => g.id).join(', ') : ''));

    /* 6 */
    const couleurOmbre = (s) => (String(s).match(/rgba?\([^)]*\)/g) || ['']).pop();   // la dernière : l'ombre portée (la première est le reflet)
    const ombres = [...new Set(grille.map(g => couleurOmbre(g.ombre)))], celleDesReglages = couleurOmbre(palette.ombreReglages);
    dit('6. la même ombre sous les seize tuiles, neutre, celle des pastilles des Réglages', ombres.length === 1 && ombres[0] === celleDesReglages,
      ombres.join(' | ') + ' · Réglages ' + celleDesReglages);

    /* 7 */
    const ailleurs = await p.evaluate((LIRE) => new Promise((res) => {
      const lire = eval(LIRE)();
      openAchInfo('prophetes');
      setTimeout(() => {
        const fiche = lire(document.querySelector('.modal-card.ach-info .ach-tile'));
        closeModal();
        setTimeout(() => {
          document.querySelectorAll('.ach-toast').forEach(t => t.remove());
          achToastPause = false; achToastBusy = false; achToastQueue.length = 0;
          achToastQueue.push(ACHIEVEMENTS.find(a => a.id === 'serie10')); pumpAchToast();
          setTimeout(() => {
            const t = document.querySelector('.ach-toast .at-tile');
            const bandeau = t ? Object.assign(lire(t), { fond: getComputedStyle(t).backgroundImage }) : null;
            const bleu = document.createElement('span'); bleu.className = 'at-tile c-blue'; document.body.appendChild(bleu);
            const fondBleu = getComputedStyle(bleu).backgroundImage; bleu.remove();
            res({ fiche, bandeau, fondBleu });
          }, 500);
        }, 600);
      }, 700);
    }), LIRE.toString());
    const g = (id) => grille.find(x => x.id === id) || {};
    const ficheOk = ailleurs.fiche && ailleurs.fiche.classe === 'c-or' && ailleurs.fiche.fond === palette.or && ailleurs.fiche.dessin === g('prophetes').dessin;
    const bandeauOk = ailleurs.bandeau && ailleurs.bandeau.classe === 'c-corail' && ailleurs.bandeau.fond === palette.corail && ailleurs.bandeau.dessin === g('serie10').dessin;
    dit('7. le même dessin et la même couleur dans la fiche d\'un objectif et dans le bandeau « Objectif débloqué » ; le bleu reste aux gemmes et à la flamme gelée',
      ficheOk && bandeauOk && ailleurs.fondBleu === palette.ciel,
      'fiche ' + (ailleurs.fiche ? ailleurs.fiche.classe : 'absente') + (ficheOk ? '' : ' ✗') + ' · bandeau ' + (ailleurs.bandeau ? ailleurs.bandeau.classe : 'absent') + (bandeauOk ? '' : ' ✗') + ' · bleu ' + (ailleurs.fondBleu === palette.ciel ? 'gardé' : 'PERDU'));
    await ctx.close();
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — les objectifs sont d\'une seule main');
  process.exit(ko ? 1 : 0);
})();
