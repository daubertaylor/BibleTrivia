/* ====== BANC « TOUTES LES ICÔNES DANS LA MÊME DA » (v395) ======
   « Applique cette DA à toutes les icônes du jeu qui en ont besoin, pour
   avoir une vraie cohérence partout, tout clean. » (Taylor, 30/11/2026.)
   Ce banc passe chaque icône de la table ICONS, une à une. Chacune est
   rangée dans l'une de trois familles, et toute icône ajoutée plus tard
   l'est d'office dans la première :
     — LES PICTOGRAMMES (tout, par défaut) : au trait, aucune forme pleine,
       un trait de 2 sur la grille de 24 (compensé dans un dessin agrandi
       ou réduit), et le même carré : de 14,5 à 20 sur 24, centré à 2 près ;
     — LES SIGNES D'INTERFACE (chevrons, ×, +, coche, envoi, poignée) :
       au trait, sans forme pleine, mais un trait de 2 à 2,6 — ils
       s'affichent en petit, un peu plus épais pour garder le même poids ;
     — LES ILLUSTRATIONS (la flamme du compteur, la flamme gelée, la gemme,
       la cible de « À revoir », la couronne dorée du podium) : des dessins
       de fête, en couleurs ou pleins, qui ne sont pas des pictogrammes.
   Et hors de la table : l'icône « tourne ton téléphone », au trait de 2.
   Usage : node banc-essai/icones-da.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 640) + ')' : '')); };
const errs = [];
const ILLUSTRATIONS = ['flame', 'flammeGelee', 'diamant', 'diamantUni', 'target', 'crown'];   // (v432) diamantUni : le saphir, dessiné pour les petites tailles
const SIGNES = ['chevronLeft', 'chevronRight', 'close', 'plus', 'coche', 'envoyer', 'poignee'];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const p = await (await nav.newContext({ viewport: { width: 400, height: 400 }, serviceWorkers: 'block' })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    const r = await p.evaluate(() => {
      const echelle = (el, svg) => { let k = 1; for (let e = el; e && e !== svg; e = e.parentNode) { const t = e.transform && e.transform.baseVal; if (t && t.numberOfItems) { const m = t.consolidate().matrix; k *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); } } return k; };
      const lire = (html) => {
        const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;color:#000'; d.innerHTML = html; document.body.appendChild(d);
        const s = d.querySelector('svg'); s.style.width = '24px'; s.style.height = '24px';
        const formes = [...s.querySelectorAll('path, circle, ellipse, rect, polyline, polygon, line')];
        const bb = s.getBBox();
        const o = { pleines: formes.filter(f => { const c = getComputedStyle(f); return c.fill !== 'none' && c.fillOpacity !== '0'; }).length,
          traits: [...new Set(formes.map(f => +(parseFloat(getComputedStyle(f).strokeWidth) * echelle(f, s)).toFixed(2)))],
          bb: [bb.x, bb.y, bb.width, bb.height] };
        d.remove(); return o;
      };
      const icones = Object.entries(ICONS).filter(([k, v]) => typeof v === 'string' && v.includes('<svg')).map(([k, v]) => Object.assign({ k }, lire(v)));
      const rl = document.querySelector('#rotate-lock .rl-ico svg');
      return { icones, tourne: rl ? lire(rl.outerHTML) : null };
    });
    const famille = (k) => ILLUSTRATIONS.includes(k) ? 'illustration' : SIGNES.includes(k) ? 'signe' : 'pictogramme';
    const picto = r.icones.filter(x => famille(x.k) === 'pictogramme'), signes = r.icones.filter(x => famille(x.k) === 'signe');

    /* 1 */
    const absentes = [...ILLUSTRATIONS, ...SIGNES].filter(k => !r.icones.some(x => x.k === k));
    dit('1. chaque icône a sa famille : ' + picto.length + ' pictogrammes, ' + signes.length + ' signes, ' + ILLUSTRATIONS.length + ' illustrations', r.icones.length > 50 && !absentes.length,
      r.icones.length + ' icônes' + (absentes.length ? ' · déclarées mais absentes : ' + absentes.join(', ') : ''));
    /* 2 */
    const pleins = [...picto, ...signes].filter(x => x.pleines).map(x => x.k + ' (' + x.pleines + ')');
    dit('2. aucun pictogramme ni signe n\'a de forme pleine', !pleins.length, pleins.join(', '));
    /* 3 */
    const traitsP = picto.filter(x => x.traits.some(w => Math.abs(w - 2) > 0.05)).map(x => x.k + ' ' + x.traits.join('/'));
    dit('3. les pictogrammes au trait de 2 sur 24 (compensé dans un dessin agrandi ou réduit)', !traitsP.length, traitsP.join(' · ') || 'tous à 2');
    /* 4 */
    const traitsS = signes.filter(x => x.traits.some(w => w < 1.95 || w > 2.65)).map(x => x.k + ' ' + x.traits.join('/'));
    dit('4. les signes d\'interface au trait de 2 à 2,6 (plus épais parce qu\'ils s\'affichent en petit)', !traitsS.length, traitsS.join(' · ') || signes.map(x => x.k + ' ' + x.traits.join('/')).join(' · '));
    /* 5 */
    const hors = picto.map(x => { const [bx, by, w, h] = x.bb; return { k: x.k, g: Math.max(w, h), dx: bx + w / 2 - 12, dy: by + h / 2 - 12 }; }).filter(t => t.g < 14.5 || t.g > 20 || Math.abs(t.dx) > 2 || Math.abs(t.dy) > 2);
    dit('5. les pictogrammes au même carré : de 14,5 à 20 sur 24, centrés à 2 près', !hors.length, hors.map(t => t.k + ' ' + t.g.toFixed(1) + ' (' + t.dx.toFixed(1) + ', ' + t.dy.toFixed(1) + ')').join(' · '));
    /* 6 */
    dit('6. hors de la table : l\'icône « tourne ton téléphone » au trait de 2, sans forme pleine', r.tourne && !r.tourne.pleines && r.tourne.traits.every(w => Math.abs(w - 2) <= 0.05), r.tourne ? r.tourne.traits.join('/') : 'absente');
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — toutes les icônes sont d\'une seule main');
  process.exit(ko ? 1 : 0);
})();
