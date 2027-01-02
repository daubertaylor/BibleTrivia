/* ====== BANC « CHAQUE ICÔNE AU MILIEU » (v451) ======
   « Je veux que tu vérifies toutes les icônes du jeu pour voir si elles sont parfaitement centrées. »
     1. chaque dessin du jeu est au milieu de son carré : en hauteur, le dessin entier (ou le milieu entre son
        contour et son poids) ; en largeur, le milieu entre son contour et son poids ;
     2. aucun ne sort de son carré (il serait coupé) ;
     3. dans les vrais écrans (Réglages, accueil, Jeux, Aide, Mon compte), le carré est posé pile au centre de
        la face de sa pastille, rebord ôté ;
     4. un même réglage a la même icône partout : Aide et support, Joueurs bloqués, le compte ;
     5. aucune erreur.
   Usage : node banc-essai/icones-centrees.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 700) + ')' : '')); };
/* Jamais montrés tels quels : l'ancienne cible (remplacée par sa version pleine), et des traits qui n'existent que pleins à l'écran. */
const ABSENTS = /^ICONS\.(target|jeuLivres|bogue|book|etoile)$/;
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 40000 });
    const mes = await p.evaluate(async () => {
      const N = 240, M = 30, c = document.createElement('canvas'); c.width = c.height = N + 2 * M; const g = c.getContext('2d', { willReadFrequently: true }), out = [];
      const D = { ICONS, PLEINES: ICONES_PLEINES, ACH: ACH_ICONS };
      for (const d in D) for (const k of Object.keys(D[d])) {
        const v = D[d][k]; if (typeof v !== 'string' || !/<svg/.test(v)) continue;
        const e = new DOMParser().parseFromString(v, 'text/html').querySelector('svg'), b = (e.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number), u = b[2] / N, m = M * u;
        e.setAttribute('viewBox', [b[0] - m, b[1] - m, b[2] + 2 * m, b[3] + 2 * m].join(' ')); e.setAttribute('width', c.width); e.setAttribute('height', c.width); e.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); e.setAttribute('color', '#000');
        const i = new Image(); i.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(new XMLSerializer().serializeToString(e)); try { await i.decode(); } catch (x) { out.push([d + '.' + k, 'illisible']); continue; }
        g.clearRect(0, 0, c.width, c.width); g.drawImage(i, 0, 0); const a = g.getImageData(0, 0, c.width, c.width).data; let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, s = 0, sx = 0, sy = 0;
        for (let y = 0; y < c.width; y++) for (let x = 0; x < c.width; x++) { const o = a[(y * c.width + x) * 4 + 3]; if (o < 10) continue; s += o; sx += o * (x + .5); sy += o * (y + .5); if (o > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        const z = c.width / 2, r = (n) => Math.round(n * u * 100) / 100; out.push([d + '.' + k, r((x0 + x1 + 1) / 2 - z), r((y0 + y1 + 1) / 2 - z), r(sx / s - z), r(sy / s - z), x0 < M - 2 || y0 < M - 2 || x1 > N + M + 1 || y1 > N + M + 1]);
      } return out; });
    const vus = mes.filter(m => !ABSENTS.test(m[0])), deca = vus.filter(([n, bx, by, mx, my]) => typeof bx !== 'number' || Math.min(Math.abs(bx), Math.abs((bx + mx) / 2)) > 0.45 || Math.min(Math.abs(by), Math.abs((by + my) / 2)) > 0.36);
    dit('1. ' + vus.length + ' dessins, chacun au milieu de son carré', vus.length > 120 && !deca.length, deca.map(m => m.slice(0, 5).join(' ')).join(' · '));
    dit('2. aucun ne sort de son carré', !vus.some(m => m[5]), vus.filter(m => m[5]).map(m => m[0]).join(', '));
    const ecrans = { reglages: () => openSettings(), accueil: () => { state.screen = 'mode'; render(); }, jeux: () => { state.screen = 'jeux'; render(); }, aide: () => ouvrirAide(), compte: () => ouvrirMonCompte() }, mal = []; let n = 0; const ico = {};
    for (const nom in ecrans) {
      await p.evaluate(() => { document.querySelectorAll('.sheet-veil, .modal-veil').forEach(v => v.remove()); compte.dispo = true; compte.session = { user: { id: 'mmmmmmmm-1111', email: 'a@b.c' } }; compte.etape = 'connecte'; grp.installe = true; grp.ouverts = true; grp.etat = { participe: 'ok' }; }); await p.evaluate('(' + ecrans[nom] + ')()'); await p.waitForTimeout(1300);
      const l = await p.evaluate(() => [...document.querySelectorAll('.set-ico, .mode-icon, .dc-ico, .pc-ico, .jx-ico, .icon-btn')].filter(e => !e.closest('.screen-exit')).map(e => { const s = e.querySelector('svg'), r = e.getBoundingClientRect(); if (!s || r.width < 10) return null; const q = s.getBoundingClientRect(), b = /0px -([\d.]+)px 0px 0px inset/.exec(getComputedStyle(e).boxShadow), t = e.parentElement && e.parentElement.textContent.replace(/\s+/g, ' ').trim().slice(0, 26);
        return { c: String(e.className), t, d: s.innerHTML, x: q.left + q.width / 2 - r.left - r.width / 2, y: q.top + q.height / 2 - r.top - (r.height - (b ? +b[1] : 0)) / 2 }; }).filter(Boolean));
      for (const e of l) { n++; if (Math.abs(e.x) > 0.3 || Math.abs(e.y) > 0.3) mal.push(nom + ' ' + e.c + ' ' + e.x.toFixed(2) + ' ' + e.y.toFixed(2)); (ico[e.t] = ico[e.t] || new Set()).add(e.d); }
    }
    dit('3. ' + n + ' pastilles sur cinq écrans : l\'icône pile au centre de la face', n > 25 && !mal.length, mal.join(' · '));
    const memes = ['Aide et support', 'Joueurs bloqués'].filter(k => !ico[k] || ico[k].size !== 1), cpt = await p.evaluate(() => { const a = document.querySelector('#compteVeil .sheet-t svg, #compteVeil svg'); return !!document.querySelector('#compteVeil') && document.querySelector('#compteVeil').innerHTML.includes(new DOMParser().parseFromString(plein('user'), 'text/html').querySelector('svg').innerHTML); });
    dit('4. un même réglage, la même icône partout', !memes.length && cpt, memes.join(', '));
    dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  } catch (e) { dit('le banc va au bout', false, e.message); }
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  tout est bon'); process.exit(ko ? 1 : 0);
})();
