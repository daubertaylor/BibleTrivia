/* ====== BANC « LA CROIX RETIRE LE JOUEUR AU PREMIER TOUCHER » (v444) ======
   « Les petits boutons là qui servent à fermer et à retirer le joueur, des fois lorsque je clique dessus, il
     se ferme pas. Faut que je m'y prenne à 2 reprises. » (Taylor)
   La croix fait 23 points, sa zone de toucher 44. En s'enfonçant, le bouton se découpait à sa taille visible,
   et la zone avec : un doigt posé à côté du rond n'était plus sur rien en se levant, le toucher se perdait.
   Le même défaut, plus discret, au bord haut de tout bouton épais : il descend de quelques points, et le
   doigt reste au-dessus de lui.
     1. vingt-cinq points de la zone de la croix, toucher bref puis toucher appuyé : un joueur de moins à
        chaque fois, jamais deux ;
     2. ce qui est sous le doigt au lâcher est toujours la croix (l'iPhone ne clique que dans ce cas) ;
     3. hors de sa zone, le doigt ouvre le joueur, il ne le retire pas ;
     4. le bord haut et le bord bas d'un bouton épais (« Ajouter », « Commencer ») : un toucher, une action ;
     5. un doigt qui glisse ou qui fait défiler n'agit pas ; deux touchers, deux actions ;
     6. la croix s'enfonce toujours, et garde sa taille et sa place ;
     7. aucune erreur.
   Usage : node banc-essai/croix-premier-coup.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.env.URL_ESSAI || process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p); p.on('pageerror', e => errs.push(e.message));
    await p.goto(URL); await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 40000 });
    await p.evaluate(() => { state.mode = 'group'; state.screen = 'setup'; render(); state.teams = [1, 2, 3, 4].map(k => ({ name: 'Joueur ' + k })); majPlaces(); }); await p.waitForTimeout(1000);
    const remplir = (n) => p.evaluate((n) => { try { finirPlaces(); } catch (e) {} while (state.teams.length < n) state.teams.push({ name: 'Joueur 1' }); majPlaces(); return document.querySelectorAll('.place .pl-x').length; }, n);
    const toucher = async (x, y, ms, dx, dy) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await p.waitForTimeout(ms); if (dx || dy) { for (let k = 1; k <= 4; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * k / 4, y: y + dy * k / 4 }] }); await p.waitForTimeout(12); } }
      const sous = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y), b = e && e.closest('button'); return b ? b.className.split(' ')[0] : '-'; }, [x + (dx || 0), y + (dy || 0)]); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); return sous; };
    const croix = () => p.evaluate(() => { const x = document.querySelectorAll('.place .pl-x')[1], f = x.querySelector('.face') || x, r = f.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, l: r.width, h: r.height }; });
    /* Un écran neuf et posé avant chaque toucher : la croix est bien là, sous ce point. */
    const neuf = async () => { await p.evaluate(() => { try { finirPlaces(); } catch (e) {} document.querySelectorAll('.modal-veil,.sheet-veil').forEach(v => v.remove()); state.teams = [1, 2, 3, 4].map(k => ({ name: 'Joueur ' + k })); state.screen = 'setup'; render(); majPlaces(); document.getAnimations().forEach(a => { try { if (isFinite(a.effect.getComputedTiming().endTime)) a.finish(); } catch (e) {} }); }); await p.waitForTimeout(60); };
    await neuf(); const c = await croix(), rates = [], dessous = [], doubles = [];
    const pts = []; for (const dx of [-17, -9, 0, 9, 17]) for (const dy of [-17, -9, 0, 9, 17]) if (Math.hypot(dx, dy) <= 21) pts.push([dx, dy]);
    for (const ms of [30, 110]) for (const [dx, dy] of pts) { await neuf(); const s = await toucher(c.x + dx, c.y + dy, ms); await p.waitForTimeout(ms > 60 ? 290 : 350); const n = await p.evaluate(() => state.teams.length); if (n === 4) rates.push([ms, dx, dy].join(',')); if (n < 3) doubles.push([ms, dx, dy].join(',')); if (s !== 'pl-x') dessous.push([ms, dx, dy].join(',')); }
    dit('1. ' + pts.length * 2 + ' touchers dans la zone de la croix : un joueur de moins à chaque fois', !rates.length && !doubles.length, rates.length + ' perdus : ' + rates.join(' ') + (doubles.length ? ' · doublés ' + doubles.join(' ') : ''));
    dit('2. au lâcher, le doigt est toujours sur la croix', !dessous.length, dessous.length + ' hors : ' + dessous.slice(0, 20).join(' '));
    await remplir(4); await p.waitForTimeout(300); await toucher(c.x - 52, c.y + 34, 60); await p.waitForTimeout(700);
    const o = await p.evaluate(() => [state.teams.length, !!document.getElementById('joueurNom')]); dit('3. à côté de la croix, le doigt ouvre le joueur et ne le retire pas', o[0] === 4 && o[1], JSON.stringify(o));
    await p.evaluate(() => { const v = document.getElementById('joueurNom').closest('.sheet-veil, .modal-veil'); if (v) v.remove(); document.documentElement.className = document.documentElement.className.replace(/\bsheet-open\b/g, ''); }); await p.waitForTimeout(500);
    /* 4 : les bords d'un bouton épais */
    const bords = [];
    for (const [quoi, dy] of [['haut', 1.5], ['bas', -1.5]]) for (const ms of [30, 110]) {
      await p.evaluate(() => { finirPlaces(); state.teams.length = 3; majPlaces(); }); await p.waitForTimeout(500);
      const r = await p.evaluate(() => { const b = document.querySelector('.pl-ajout').getBoundingClientRect(); return { x: b.left + b.width / 2, haut: b.top, bas: b.bottom }; }); await toucher(r.x, r[quoi] + dy, ms); await p.waitForTimeout(450); const n = await p.evaluate(() => state.teams.length); if (n !== 4) bords.push(quoi + ' ' + ms + ' ms → ' + n); }
    dit('4. le bord haut et le bord bas de « Ajouter » : un toucher, un joueur', !bords.length, bords.join(' | '));
    /* 5 */
    await remplir(5); await p.waitForTimeout(400); await toucher(c.x, c.y, 60, 0, 40); await p.waitForTimeout(400); const g1 = await p.evaluate(() => state.teams.length); await p.evaluate(() => { document.getElementById('app').scrollTop = 0; }); await p.waitForTimeout(500);
    await toucher(c.x, c.y, 50); await p.waitForTimeout(600); await toucher(c.x, c.y, 50); await p.waitForTimeout(600); const g2 = await p.evaluate(() => state.teams.length);
    dit('5. un doigt qui glisse n\'agit pas ; deux touchers, deux joueurs de moins', g1 === 5 && g2 === 3, g1 + ' → ' + g2);
    /* 6 */
    await remplir(4); await p.waitForTimeout(400); const d0 = await croix(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: d0.x, y: d0.y }] }); await p.waitForTimeout(160); const d1 = await croix(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] }); await p.waitForTimeout(400); const d2 = await croix();
    dit('6. la croix s\'enfonce, garde sa taille et revient', d1.y - d0.y > 0.8 && d1.y - d0.y < 3.5 && Math.abs(d2.y - d0.y) < 0.3 && Math.abs(d0.l - c.l) < 0.3 && d0.l > 20 && d0.l < 26, JSON.stringify([d0, d1, d2].map(x => [+x.x.toFixed(1), +x.y.toFixed(1), +x.l.toFixed(1)])));
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('7. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — un toucher, un geste'); process.exit(ko ? 1 : 0);
})();
