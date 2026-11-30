/* ====== BANC « LES LOGOS DES GROUPES D'UNE SEULE MAIN » (v393) ======
   « Et vois aussi pour les icônes de groupe, pareil : tu fais la même. »
   (Taylor, 30/11/2026, juste après les objectifs de la v392.)
   Ce que ce banc exige :
     1. LES NUMÉROS NE BOUGENT PAS : le serveur ne garde que le numéro du
        logo (groupes.logo). Seize places, la première vide (l'initiale),
        puis les quinze noms dans le même ordre qu'avant ;
     2. AU TRAIT, comme toutes les icônes du jeu : aucune forme pleine, un
        trait de 2 sur la grille de 24 ;
     3. LE MÊME CARRÉ : chaque dessin mesure de 14,5 à 19,5 sur 24 dans sa
        plus grande dimension, centré à 1,5 près (la colombe et le poisson
        étaient petits, la croix grande) ;
     4. LA MÊME MAIN QUE LE RESTE DU JEU : la croix, la flamme et la couronne
        sont celles des objectifs, la bougie celle de la Prière, l'étoile
        celle du jeu (mêmes tracés) ;
     5. LE MÊME DESSIN PARTOUT : la pastille d'un groupe dans la liste et sa
        vignette dans le menu des logos ;
     6. aucune erreur.
   Usage : node banc-essai/logos-groupe.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 520) + ')' : '')); };
const errs = [];
const NOMS = ['Croix', 'Bible', 'Colombe', 'Poisson', 'Flamme', 'Cœur', 'Couronne', 'Étoile', 'Église', 'Musique', 'Bougie', 'Soleil', 'Montagne', "Rameau d'olivier", 'Ancre'];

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

    /* 1 */
    const noms = await p.evaluate(() => LOGOS_GROUPE.map(l => l ? l.nom() : null));
    dit('1. les numéros ne bougent pas : seize places, l\'initiale puis les quinze noms dans le même ordre', noms.length === 16 && noms[0] === null && NOMS.every((n, i) => noms[i + 1] === n),
      noms.length + ' places · ' + noms.slice(1).join(', '));

    /* Les quinze groupes de la liste, un par logo, sur les huit couleurs. */
    await p.evaluate(() => {
      const il = (h) => new Date(Date.now() - h * 3600000).toISOString();
      compte.dispo = true; compte.session = { user: { id: 'moi-0', email: 'j@e.net' } }; compte.etape = 'connecte';
      grp.installe = true; grp.ouverts = true; grp.message = '';
      grp.etat = { participe: 'ok', moderateur: false, ouverts: true };
      grp.profils = { 'moi-0': { nom: 'Taylor', couleur: '#4C86E8' } };
      grp.liste = LOGOS_GROUPE.slice(1).map((l, i) => ({ id: 'g-' + i, nom: 'Groupe ' + (i + 1), teinte: i % 8, logo: i + 1, ouvert: false, code: 'ABC2' + i, nb_membres: 3, non_lus: 0, dernier_message: il(i + 1), apercu: null }));
      grp.publics = []; grp.membres = {}; grp.fils = {}; grp.courant = null;
      window.logosServeur = () => true; window.photosServeur = () => false;
      state.screen = 'groupes'; render();
    });
    await p.waitForTimeout(1300);
    const LIRE = () => {
      const echelle = (el, svg) => { let k = 1; for (let e = el; e && e !== svg; e = e.parentNode) { const t = e.transform && e.transform.baseVal; if (t && t.numberOfItems) { const m = t.consolidate().matrix; k *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); } } return k; };
      return (svg) => {
        const formes = [...svg.querySelectorAll('path, circle, ellipse, rect, polyline, polygon, line')];
        const bb = svg.getBBox();
        return {
          pleines: formes.filter(f => getComputedStyle(f).fill !== 'none').length,
          traits: [...new Set(formes.map(f => (parseFloat(getComputedStyle(f).strokeWidth) * echelle(f, svg)).toFixed(2)))],
          bb: [bb.x, bb.y, bb.width, bb.height].map(v => +v.toFixed(2)),
          dessin: svg.innerHTML,
        };
      };
    };
    const liste = await p.evaluate((LIRE) => {
      const lire = eval(LIRE)();
      return [...document.querySelectorAll('#grpMes .grp-av.a-logo')].map(a => { const s = a.querySelector(':scope > svg'); return s ? lire(s) : null; });
    }, LIRE.toString());

    /* 2 */
    const pleins = liste.map((l, i) => l && l.pleines ? NOMS[i] + ' (' + l.pleines + ')' : null).filter(Boolean);
    const traits = liste.map((l, i) => l && l.traits.some(w => Math.abs(w - 2) > 0.05) ? NOMS[i] + ' ' + l.traits.join('/') : null).filter(Boolean);
    dit('2. au trait, comme toutes les icônes du jeu : aucune forme pleine, un trait de 2 sur 24', liste.length === 15 && liste.every(Boolean) && !pleins.length && !traits.length,
      liste.length + ' logos dans la liste' + (pleins.length ? ' · pleins : ' + pleins.join(', ') : '') + (traits.length ? ' · traits : ' + traits.join(', ') : ''));

    /* 3 */
    const tailles = liste.map((l, i) => { if (!l) return { nom: NOMS[i], grand: 0, dx: 99, dy: 99 }; const [x, y, w, h] = l.bb; return { nom: NOMS[i], grand: Math.max(w, h), dx: x + w / 2 - 12, dy: y + h / 2 - 12 }; });
    const hors = tailles.filter(t => t.grand < 14.5 || t.grand > 19.5 || Math.abs(t.dx) > 1.5 || Math.abs(t.dy) > 1.5);
    const ecart = (k) => { const v = tailles.map(t => t[k]); return Math.min(...v).toFixed(1) + '–' + Math.max(...v).toFixed(1); };
    dit('3. le même carré : chaque dessin mesure de 14,5 à 19,5 sur 24, centré à 1,5 près', !hors.length,
      hors.length ? hors.map(t => t.nom + ' ' + t.grand.toFixed(1) + ' (' + t.dx.toFixed(1) + ', ' + t.dy.toFixed(1) + ')').join(' · ') : 'tailles ' + ecart('grand') + ' · décalages ' + ecart('dx') + ' / ' + ecart('dy'));

    /* 4 */
    const parentes = await p.evaluate(() => {
      const traces = (svg) => { const d = document.createElement('div'); d.innerHTML = svg; return [...d.querySelectorAll('path, circle, ellipse, rect, polyline, polygon, line')].map(e => e.outerHTML.replace(/\s*\/?>.*$/s, '').replace(/ (stroke|fill)[-a-z]*="[^"]*"/g, '')).join('|'); };
      const paires = [['Croix', 1, ACH_ICONS.cross], ['Flamme', 5, ACH_ICONS.flame], ['Couronne', 7, ACH_ICONS.crown], ['Étoile', 8, ICONS.etoile], ['Bougie', 11, ICONS.priere]];
      return paires.map(([n, k, ref]) => ({ n, pareil: traces(LOGOS_GROUPE[k].svg) === traces(ref) }));
    });
    const autres = parentes.filter(x => !x.pareil).map(x => x.n);
    dit('4. la même main que le reste du jeu : croix, flamme et couronne des objectifs, bougie de la Prière, étoile du jeu', !autres.length,
      autres.length ? 'dessinés à part : ' + autres.join(', ') : parentes.map(x => x.n).join(', '));

    /* 5 */
    const menu = await p.evaluate((LIRE) => new Promise((res) => {
      const lire = eval(LIRE)();
      try { creation.logo = 3; } catch (e) {}
      choisirImageGroupe();
      setTimeout(() => res([...document.querySelectorAll('#grpImageVeil .grp-logo-b .grp-av')].map(a => { const s = a.querySelector(':scope > svg'); return s ? lire(s).dessin : null; })), 900);
    }), LIRE.toString());
    const dif = liste.map((l, i) => (l && menu[i + 1] === l.dessin) ? null : NOMS[i]).filter(Boolean);
    dit('5. le même dessin dans la liste des groupes et dans le menu des logos', menu.length === 16 && menu[0] === null && !dif.length,
      menu.length + ' vignettes' + (dif.length ? ' · différents : ' + dif.join(', ') : ''));
    await ctx.close();
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('6. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — les logos des groupes sont d\'une seule main');
  process.exit(ko ? 1 : 0);
})();
