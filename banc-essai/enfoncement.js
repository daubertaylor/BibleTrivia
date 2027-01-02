/* ====== BANC « UN BOUTON S'ENFONCE DANS SON ÉPAISSEUR » (v433) ======
   « Un effet d'enfoncement : lorsque j'appuie sur un bouton, il s'enfonce.
     Vraiment proprement, comme si le bouton s'enfonçait bien. »
   « Règles de la communauté et modération, lorsque j'appuie dessus, ils
     deviennent totalement transparents : c'est bizarre. »
   « Lorsque je clique sur une réponse, sa version finale doit être affichée
     instantanément dès qu'il apparaît. »
   « Une petite animation quand la bulle se met sur on ou off. » (Taylor)
     1. chaque bouton à rebord descend de son rebord moins un pixel, sans
        changer de largeur, le bas posé, et revient exactement à sa place ;
     2. ceux qui n'ont pas de rebord ne bougent pas ; personne ne pâlit ;
     3. faire défiler le doigt sur une carte n'enfonce rien ;
     4. l'interrupteur : la bulle part d'un bord et finit à l'autre, le vert
        couvre ou quitte le rail, l'icône fait son geste, rien n'en reste ;
     5. après une réponse : dès la première image, le bouton « suivante », la
        carte et les réponses ont leur teinte finale et leur pleine opacité ;
     6. (v435) « Le fait qu'il devienne gris foncé, on devrait le retirer, et
        juste l'animation que le bouton s'enfonce uniquement » : un bouton qui
        descend garde sa couleur, aucun voile ne s'y pose ; la flèche du
        Parcours s'enfonce comme les autres ;
     7. aucune erreur.
     (v445) Une ligne seule dans sa carte est un bouton : elle s'enfonce, sans
     se griser. Une ligne parmi d'autres ne bouge pas.
   Usage : node banc-essai/enfoncement.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 380) + ')' : '')); };
const GROUPES = "compte.dispo=true; compte.session={ user:{ id:'moi-0', email:'j@e.net' } }; compte.etape='connecte'; grp.installe=true; grp.ouverts=true; grp.message=''; grp.etat={ participe:'ok', moderateur:false, ouverts:true }; grp.liste=[{ id:'g-1', nom:'Famille', teinte:2, ouvert:false, code:'ABC23456', nb_membres:2, non_lus:0, dernier_message:new Date().toISOString(), apercu:null }]; grp.publics=[]; state.screen='groupes'; render();";
const PANNEAU = [
  ['une carte de l\'accueil', "state.screen='mode'; render();", '.home-cartes .mode-card'],
  ['la roue de l\'accueil', null, '.hero-settings'],
  ['le gros bouton', "state.mode='solo'; state.revision=false; state.screen='setup'; render();", '.btn-primary'],
  ['une réponse', "state.mode='solo'; startGame();", '.option-btn'],
  ['les règles de la communauté', GROUPES, '.grp-lien'],
  ['la flèche du Parcours', "allerOnglet('parcours'); await new Promise(r => setTimeout(r, 1500)); document.getElementById('app').scrollTop = 2400;", '#retourLecon.vu'],
  /* (v444) « Quand j'appuie, elle s'enfonce pas » (la pièce de puzzle, IMG_5495) : le jeu qui vient de s'ouvrir après une leçon, puis le même une fois fait, sa coche posée au coin. */
  ['le jeu du Parcours qui vient de s\'ouvrir', "const pr = loadParcours(); let q = positionParcours(pr, 0), d = null, n = 0; while (!q.jeu && n++ < 12) { d = { u: q.u, l: q.l }; pr.faites[cleLecon(q.u, q.l)] = dayKey(0); q = positionParcours(pr, 0); } saveParcours(pr); state.screen = 'mode'; render(); await new Promise(r => setTimeout(r, 700)); cheminVient = d; etapeVue = null; state.screen = 'chemin'; render(); await new Promise(r => setTimeout(r, 2600));", '.ch-jeu.courante .ch-tuile'],
  ['un jeu du Parcours déjà fait', "const pr = loadParcours(), q = positionParcours(pr, 0); pr.faites[cleJeuDuChemin(q.u, q.g)] = dayKey(0); saveParcours(pr); cheminVient = null; state.screen = 'mode'; render(); await new Promise(r => setTimeout(r, 700)); state.screen = 'chemin'; render(); await new Promise(r => setTimeout(r, 900));", '.ch-jeu.faite .ch-tuile'],
  /* (v445) « Signaler le groupe, il s'enfonce pas ; mais quand j'appuie dessus, il devient gris » (IMG_5498) : seule dans sa carte, une ligne est un bouton ; à plusieurs, elle reste une ligne. */
  ['« Signaler le groupe », seul dans sa carte', "grp.publics=[{ id:'g-9', nom:'Chrétiens', description:'', nb_membres:5, teinte:1, membre:true, dernier_message:'2026-11-21T10:00:00Z' }]; apercuPublic('g-9');", '.sheet-veil .grp-liste-act > .grp-act-l'],
  ['« Un souci avec ta flamme », seul dans sa carte', "closeModal(); document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); ouvrirFlamme(); await new Promise(r => setTimeout(r, 900)); document.querySelector('.flam-aide').scrollIntoView({ block:'center' });", '.sheet-veil .flam-aide > .set-lien'],
  ['une ligne parmi d\'autres (sans rebord)', "document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); ouvrirAide();", '.sheet-veil .aide-sujets > .set-lien'],
  ['un onglet de la barre (sans rebord)', "document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); state.screen='mode'; render();", '.bb-onglet:not(.actif):not(.on)'],
];
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
  await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: true })); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  await p.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(p);
  const doigt = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }] });
  const ecran = '#app > .screen:not(.screen-exit) ';
  const lire = (sel) => p.evaluate((sel) => { const e = window.__b || [...document.querySelectorAll(sel)].find(x => x.getClientRects().length); if (!e) return null; window.__b = e; const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) op *= +getComputedStyle(x).opacity;
    const lip = parseFloat((/0px -([\d.]+)px 0px 0px inset/.exec(cs.boxShadow) || [0, 0])[1]) || 0, coupe = (() => { const m = /path\(evenodd, "([^"]+)"/.exec(cs.clipPath); if (!m) return 0; const face = 'M' + m[1].split('M').pop(), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), t = document.createElementNS(NS, 'path'); t.setAttribute('d', face); svg.style.cssText = 'position:absolute;visibility:hidden'; svg.appendChild(t); document.body.appendChild(svg); const g = t.getBBox(); svg.remove(); return e.offsetHeight - (g.y + g.height); })();   // (v444) le tracé 3 de la découpe : la face ; (v455) mesurée par le navigateur, l'arc du bas d'un rond compris (v451)
    const v = getComputedStyle(e, '::before');
    return { x: r.x, y: r.y, w: r.width, h: r.height, bas: r.bottom - coupe, op: +op.toFixed(2), lip, voile: e.classList.contains('onde') ? v.backgroundColor : '', fond: cs.backgroundColor + cs.backgroundImage + cs.filter }; }, sel);
  for (const [nom, prepare, sel] of PANNEAU) {
    if (prepare) { await p.evaluate('(async () => { ' + prepare + ' })()'); await p.waitForTimeout(900); }
    await p.evaluate(() => { window.__b = null; });
    await p.evaluate(() => document.getAnimations().forEach(x => { if (/^chPouls/.test(x.animationName || '')) { x.pause(); x.currentTime = 0; } }));
    const a = await lire(/^[.#](bb|retour|sheet)/.test(sel) ? sel : ecran + sel);
    if (!a) { dit(nom + ' : introuvable', false, sel); continue; }
    await doigt('touchStart', a.x + a.w / 2, a.y + a.h / 2); await p.waitForTimeout(200);
    const b = await lire(sel);
    await doigt('touchCancel'); await p.waitForTimeout(480);
    const c = await lire(sel);
    const attendu = a.lip >= 2 ? a.lip - 1 : 0;
    if (a.lip >= 2) dit('6. ' + nom + ' : sa couleur ne change pas, aucun voile', a.fond === b.fond && /^(|transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(b.voile), JSON.stringify({ voile: b.voile, change: a.fond !== b.fond }));
    dit((a.lip >= 2 ? '1. ' : '2. ') + nom + ' : descend de ' + attendu + ' px, même largeur, bas posé, jamais pâle, revient en place',
      Math.abs(b.y - a.y - attendu) < 0.3 && Math.abs(b.w - a.w) < 0.3 && Math.abs(b.bas - a.bas) < 0.6 && b.op === a.op && a.op > 0.95 && Math.abs(c.y - a.y) < 0.1 && Math.abs(c.bas - a.bas) < 0.1,
      JSON.stringify({ rebord: a.lip, descend: +(b.y - a.y).toFixed(2), bas: +(b.bas - a.bas).toFixed(2), opacite: [a.op, b.op], retour: +(c.y - a.y).toFixed(2) }));
  }
  /* 3. le doigt qui fait défiler */
  await p.evaluate("allerOnglet('parcours')"); await p.waitForTimeout(1600); await p.evaluate(() => { window.__b = null; });
  const pi = await lire('.ch-tete, .ch-pierre:not(:disabled)');
  if (pi && pi.y > 0 && pi.y < 800) { await doigt('touchStart', pi.x + pi.w / 2, pi.y + pi.h / 2); await p.waitForTimeout(16); await doigt('touchMove', pi.x + pi.w / 2, pi.y + pi.h / 2 - 26); await p.waitForTimeout(120);
    const n = await p.evaluate(() => window.__b.getAnimations().filter(a => a.effect.getKeyframes().some(k => 'translate' in k)).length); await doigt('touchCancel');
    dit('3. un doigt qui fait défiler n\'enfonce rien', n === 0, n + ' enfoncement'); }
  /* 3 bis. l'anneau blanc de la leçon à faire reste là sous le doigt */
  const lireAnneau = () => p.evaluate(() => { const e = document.querySelector('.ch-noeud.courante .ch-pierre'); if (!e) return null; const r = e.getBoundingClientRect(), a = getComputedStyle(e.parentElement, '::before');
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, coupe: getComputedStyle(e).clipPath, surPierre: /0px 0px 0px [1-9]/.test(getComputedStyle(e).boxShadow.replace(/[^,]*inset/g, '')), anneau: a.content !== 'none' && parseFloat(a.width) >= e.offsetWidth + 12 && a.clipPath === 'none' }; });
  const an0 = await lireAnneau();
  if (an0) { await doigt('touchStart', an0.x, an0.y); await p.waitForTimeout(220); const an1 = await lireAnneau(); await doigt('touchCancel'); await p.waitForTimeout(480);
    dit('3 bis. la leçon à faire s\'enfonce, son anneau blanc reste entier', an1.coupe !== 'none' && an1.anneau && !an1.surPierre, JSON.stringify(an1)); }
  else dit('3 bis. la leçon à faire : introuvable', false);
  /* 4. l'interrupteur */
  await p.evaluate("state.screen='mode'; render(); openSettings();"); await p.waitForTimeout(1000);
  for (const id of ['swSfx', 'swMusic']) {
    const r = await p.evaluate(async (id) => {
      const s = document.getElementById(id), lis = () => { const t = new DOMMatrix(getComputedStyle(s, '::after').transform).e; return { x: t, l: parseFloat(getComputedStyle(s, '::after').width) }; };
      const de = lis(), on0 = s.classList.contains('on'), im = []; s.click();
      await new Promise(f => { const t0 = performance.now(); const pas = () => { const q = s.getAnimations({ subtree: true }); im.push(Object.assign(lis(), { n: q.length, vert: (getComputedStyle(s).backgroundSize.split(',')[1] || '').trim() })); performance.now() - t0 < 900 ? requestAnimationFrame(pas) : f(); }; requestAnimationFrame(pas); });
      const ico = s.closest('.set-row').querySelector('.set-ico svg');
      return { de, on0, on1: s.classList.contains('on'), im, reste: s.getAnimations({ subtree: true }).length, icone: getComputedStyle(ico).transform, fond: getComputedStyle(s).backgroundImage };
    }, id);
    const fin = r.im[r.im.length - 1], sens = r.on1 ? 1 : -1; let recul = 0; for (let k = 1; k < r.im.length; k++) recul = Math.max(recul, -sens * (r.im[k].x - r.im[k - 1].x));
    const large = Math.max(...r.im.map(i => i.l));
    dit('4. ' + id + ' ' + (r.on1 ? 'allumé' : 'éteint') + ' : la bulle traverse sans revenir, s\'étire puis se ramasse, rien ne reste', r.on0 !== r.on1 && Math.abs(fin.x - r.de.x) > 12 && recul < 0.3 && large > fin.l + 3 && large < fin.l + 14 && Math.abs(fin.l - r.de.l) < 0.2 && r.reste === 0 && r.icone === 'none' && r.fond === 'none',
      JSON.stringify({ course: +(fin.x - r.de.x).toFixed(1), recul: +recul.toFixed(2), etiree: +(large - fin.l).toFixed(1), reste: r.reste }));
  }
  /* 5. la réponse, en Solo puis en Groupe */
  for (const mode of ['solo', 'group']) {
    await p.evaluate((m) => { document.querySelectorAll('.sheet-veil').forEach(e => e.remove()); state.mode = m; state.teams = [{ name: 'A' }, { name: 'B' }]; startGame(); }, mode); await p.waitForTimeout(1500);
    const r = await p.evaluate(async (mode) => {
      const q = currentQ(), l = [...document.querySelectorAll('#app > .screen:not(.screen-exit) .option-btn')]; if (!l.length) return { rien: true };
      const im = []; const sel = ['.btn-next', '.fact-card', '.award-grid', '.option-btn.correct', '.option-btn.incorrect'];
      if (mode === 'solo') l[q.shuffledOptions.findIndex(o => o !== q.correct)].click(); else { const rev = document.querySelector('.btn-reveal'); rev ? rev.click() : l[0].click(); }
      await new Promise(f => { const t0 = performance.now(); const pas = () => { const o = {}; sel.forEach(s => { const e = document.querySelector('#app > .screen:not(.screen-exit) ' + s); if (!e) return; const c = getComputedStyle(e); let op = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) op *= +getComputedStyle(x).opacity; o[s] = [op.toFixed(2), c.backgroundColor, c.backgroundImage, c.color, c.boxShadow, e.offsetWidth, e.offsetHeight, c.scale].join('|'); }); im.push(o); performance.now() - t0 < 1100 ? requestAnimationFrame(pas) : f(); }; requestAnimationFrame(pas); });
      return { im, sel };
    }, mode);
    if (r.rien) { dit('5. ' + mode + ' : pas de réponses à l\'écran', false); continue; }
    const vus = r.sel.filter(s => r.im[r.im.length - 1][s]);
    const fautes = vus.filter(s => r.im.some(i => i[s] !== r.im[r.im.length - 1][s]));
    dit('5. ' + (mode === 'solo' ? 'Solo' : 'Groupe') + ' : dès la première image, tout a sa version finale', vus.length >= 2 && !fautes.length, vus.join(', ') + (fautes.length ? ' — changent encore : ' + fautes.map(s => s + ' ' + r.im[0][s] + ' → ' + r.im[r.im.length - 1][s]).join(' ; ') : ''));
  }
  dit('7. aucune erreur', errs.length === 0, errs.slice(0, 2).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  Tout est bon.');
  process.exit(ko ? 1 : 0);
})();
