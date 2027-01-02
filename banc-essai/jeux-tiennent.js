/* ====== LES CINQ JEUX TIENNENT DANS L'ÉCRAN, À CHAQUE MANCHE (v450) ======
   « Tu peux voir ici le bouton descendre trop bas. » (Taylor, IMG_5502, Verset en morceaux.) La carte du verset
   grandissait à chaque morceau posé et poussait « Valider » hors de l'écran : jusqu'à 250 points de trop.
   Avec les vraies zones sûres, sur l'iPhone de Taylor, un 13 mini, un SE et un petit Android, en trois langues :
     1. chaque manche des cinq jeux tient, avant et après la correction ;
     2. Verset en morceaux : quel que soit l'ordre des touchers, rien ne dépasse, et « Valider » ne bouge pas ;
     3. la réserve n'est jamais déjà dans l'ordre du verset, et porte tous les morceaux, une fois chacun ;
     4. aucune erreur.
   Usage : node banc-essai/jeux-tiennent.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const TELS = [['iPhone 17 Pro', 402, 874, 62, 34, true, 'fr'], ['iPhone 13 mini', 375, 812, 50, 34, true, 'es'], ['iPhone SE', 375, 667, 20, 0, false, 'fr'], ['petit Android', 360, 740, 0, 0, true, 'en']];
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all(TELS.map(async ([nom, W, H, ht, bs, st, langue]) => {
    const ctx = await nav.newContext({ viewport: { width: W, height: H }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p), errs = []; p.on('pageerror', e => errs.push(e.message));
    try {
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: ht, bottom: bs, left: 0, right: 0 } });
      await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await p.route(/supabase\.co|googlesyndication/, r => r.abort());
      await p.addInitScript((l) => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_langue', l); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); }, langue);
      await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 60000 });
      if (st) await p.evaluate(() => document.documentElement.classList.add('is-standalone')); await p.evaluate(() => document.fonts.load('italic 16px Fraunces')); await p.waitForTimeout(400);
      const r = await p.evaluate(async () => {
        const att = () => new Promise(k => { const c = new MessageChannel(); c.port1.onmessage = () => k(); c.port2.postMessage(0); }), o = { manches: 0, mauvais: [], bouge: 0, reserve: [] };
        const ecran = () => [...document.getElementById('app').children].find(c => c.classList.contains('screen') && !c.classList.contains('screen-exit'));
        const mes = () => { const a = document.getElementById('app'), c = getComputedStyle(a); return Math.round((ecran().offsetHeight - (a.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom))) * 10) / 10; };
        for (const id of ['morceaux', 'morceaux', 'morceaux', 'livres', 'quiou', 'combien', 'erreur']) { lancerJeu(id);
          for (let i = 0; i < jeu.manches.length; i++) { jeu.i = i; jeu.revele = false; state.screen = 'jeu'; render(); await att(); o.manches++; const m = mancheCourante(); let v = mes();
            if (id === 'morceaux') { const e = ecran(), y = () => document.getElementById('jxValider').getBoundingClientRect().top - e.getBoundingClientRect().top, y0 = y(), n = [...m.parts.keys()], vus = [...document.querySelectorAll('.jx-bout')].map(b => +b.dataset.k);
              if (vus.slice().sort((a, b) => a - b).join() !== n.join() || vus.every((k, j) => m.parts[k] === m.parts[j]) || vus.join() !== m.melange.join()) o.reserve.push(m.r);
              for (const ordre of [n, n.slice().reverse(), m.melange.slice(), n.slice().sort((a, b) => m.parts[a].length - m.parts[b].length)]) for (let q = 1; q <= ordre.length; q++) { m.pose = ordre.slice(0, q); majMorceaux(m); v = Math.max(v, mes()); o.bouge = Math.max(o.bouge, Math.abs(y() - y0)); } }
            if (v > 0.5) o.mauvais.push([id, m.r, v]);
            if (id === 'quiou') m.paires.forEach((_, j) => { m.liens[j] = m.paires.length - 1 - j; }); if (id === 'combien') m.choix = m.options.find(x => x !== m.f[1]); if (id === 'erreur') m.choix = (m.faux + 1) % m.mots.length;
            jeu.revele = true; jeu.juste = false; render(); await att(); if (mes() > 0.5) o.mauvais.push([id + ' corrigé', m.r, mes()]); } }
        return o; });
      dit('1. ' + nom + ' (' + langue + ') : ' + r.manches + ' manches, aucune ne dépasse', r.manches > 40 && !r.mauvais.length, JSON.stringify(r.mauvais.slice(0, 5)));
      dit('2. ' + nom + ' : « Valider » ne bouge pas pendant qu\'on pose les morceaux', r.bouge <= 1, r.bouge.toFixed(1) + ' point');
      dit('3. ' + nom + ' : la réserve, complète et jamais dans l\'ordre', !r.reserve.length, r.reserve.join());
    } catch (e) { ko++; console.log('  KO  ' + nom + ' : le banc a échoué : ' + e.message.slice(0, 300)); }
    dit('4. ' + nom + ' : aucune erreur', !errs.length, errs.slice(0, 3).join(' | ')); await ctx.close();
  }));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — les jeux tiennent, du premier au dernier geste'); process.exit(ko ? 1 : 0);
})();
