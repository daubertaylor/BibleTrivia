/* ====== BANC « UN TOUCHER, UN SEUL SON » (v436) ======
   « Les sons de toucher, avoir un effet vraiment cohérent avec ce qui se passe visuellement. » Le banc
   touche le vrai jeu et note chaque geste sonore, à son heure.
     1. tous les gestes sont prêts d'avance, peu de mémoire, aucun muet, aucun qui sature ;
     2. un bouton épais : « enfonce » au contact, « remonte » au lâcher, rien d'autre au clic ;
     3. une case à choisir s'enfonce : elle sonne comme tout ce qui s'enfonce (v445, « une incohérence au
        niveau du son et de l'animation du bouton ») ; une ligne : un seul bout de doigt ;
     4. l'interrupteur : le petit son de la mascotte (v451), un seul à chaque fois ; éteindre les effets s'entend
        encore, puis tout se tait ;
     5. la barre du bas : un seul souffle, du bon côté, d'autant plus fort qu'il va loin ; les traits
        d'air suivent le rouge et s'en vont ; retoucher l'onglet où l'on est n'appelle pas le vent ;
     6. le souffle suit la vitesse du rouge : plus fort quand il va plus vite, éteint quand il se pose ;
     7. une bonne, une mauvaise réponse : leur son, et lui seul ;
     8. les effets éteints, plus rien ;
     9. « Velours » : 24 mesures de trois secondes, et la boucle revient au même accord ;
        demander une mesure ne tient pas la page (9 bis) ;
    10. aucune erreur.
   Usage : node banc-essai/sons.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Mobile Safari/537.36' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: true, music: false, volume: 0.4 })); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    const prets = await p.waitForFunction(() => { try { return gestesPrets.size === Object.keys(GESTES_SON).length && ventsPrets.length === 3; } catch (e) { return false; } }, null, { timeout: 45000 }).then(() => true).catch(() => false);
    const g1 = await p.evaluate(() => { let oct = 0; const l = {}; gestesPrets.forEach((b, n) => { const d = b.getChannelData(0); let pic = 0; for (let i = 0; i < d.length; i++) pic = Math.max(pic, Math.abs(d[i])); l[n] = +(pic * SONS_NIVEAU).toFixed(3); oct += b.length * b.numberOfChannels * 4; }); return { l, Mo: +(oct / 1e6).toFixed(1), fin: [...gestesPrets.values()].every(b => Math.abs(b.getChannelData(0)[b.length - 1]) < 1e-4) }; });
    dit('1. tous les gestes prêts d\'avance : aucun muet, aucun qui sature, aucun coupé net', prets && Object.values(g1.l).every(v => v > 0.004 && v < 0.5) && g1.Mo < 9 && g1.fin, JSON.stringify(g1));
    await p.evaluate(() => { window.__s = []; const a = sonGeste, v = sonVent; window.sonGeste = function (n) { if (settings.sfx) __s.push([n, Math.round(performance.now())]); return a.apply(this, arguments); }; window.sonVent = function (d, f) { if (settings.sfx && d !== f) __s.push(['vent', Math.round(performance.now()), d, f]); return v.apply(this, arguments); }; });
    const cdp = await ctx.newCDPSession(p);
    const centre = (sel) => p.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => { const q = x.getBoundingClientRect(); return q.width > 0 && !x.closest('.screen-exit'); }); if (!e) return null; const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, sel);
    const toucher = async (sel, ms, apres) => { const c = await centre(sel); if (!c) throw new Error('introuvable : ' + sel); await p.evaluate(() => { __s.length = 0; }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [c] }); await p.waitForTimeout(ms || 110); const bas = await p.evaluate(() => __s.map(x => x[0])); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(apres || 700); return { bas, tout: await p.evaluate(() => __s.map(x => x.slice())) }; };
    const noms = (r) => r.tout.map(x => x[0]).join(' ');
    /* Le tout premier toucher ouvre le son (sur le verset, rien d'autre). */
    await toucher('#homeVerse', 60); await p.waitForFunction(() => actx && actx.state === 'running', null, { timeout: 8000 });
    /* 5 : la barre */
    const v1 = await toucher('.bb-onglet[data-o="jeux"]', 60, 30), air = await p.evaluate(async () => { const r = []; for (let i = 0; i < 8; i++) { await new Promise(f => setTimeout(f, 30)); const v = document.querySelector('.bb-vent'), c = document.querySelector('.bb-curseur'); if (v) r.push([Math.round(v.getBoundingClientRect().left), Math.round(c.getBoundingClientRect().left)]); } return r; });
    await p.waitForTimeout(900); const reste = await p.evaluate(() => document.querySelectorAll('.bb-vent').length);
    const v2 = await toucher('.bb-onglet[data-o="jeux"]', 60), v3 = await toucher('.bb-onglet[data-o="accueil"]', 60, 1100);
    dit('5. la barre du bas : un seul souffle, du bon côté ; l\'air suit le rouge et s\'en va ; sur place, pas de vent', noms(v1) === 'vent' && v1.tout[0][2] === 0 && v1.tout[0][3] === 2 && air.length >= 3 && air.every(([a, c]) => Math.abs(a - c) <= 14) && reste === 0 && noms(v2) === 'ligne' && noms(v3) === 'vent' && v3.tout[0][2] === 2 && v3.tout[0][3] === 0, JSON.stringify({ v1: v1.tout, air, reste, v2: noms(v2), v3: v3.tout }));
    /* 2, 3 : le Mode Solo */
    const b = await toucher('.mode-card', 130, 900);
    dit('2. un bouton épais : « enfonce » au contact, « remonte » au lâcher, rien de plus', b.bas.join() === 'enfonce' && noms(b) === 'enfonce remonte', JSON.stringify(b));
    await p.evaluate(() => { state.mode = 'solo'; state.screen = 'players'; try { render(); } catch (e) {} }).catch(() => {}); await p.evaluate(() => { state.screen = 'mode'; render(); }); await p.waitForTimeout(700);
    await p.evaluate(() => { const c = [...document.querySelectorAll('.mode-card')].find(x => /Solo/.test(x.textContent)); c.id = 'solo'; }); await toucher('#solo', 90, 1100);
    const puce = await toucher('.chip[data-group="len"]:not(.active)', 90);
    const lancer = await p.evaluate(() => !!document.querySelector('.btn-primary, .btn-next'));
    /* 7 : une bonne et une mauvaise réponse */
    await p.evaluate(() => startGame()); await p.waitForTimeout(900); const rep = {};
for (const juste of [true, false]) { await p.evaluate(j => { const q = currentQ(), k = q.shuffledOptions.findIndex(o => (o === q.correct) === j); document.querySelectorAll('.cible-banc').forEach(x => x.classList.remove('cible-banc')); [...document.querySelectorAll('.option-btn')].filter(x => !x.closest('.screen-exit'))[k].classList.add('cible-banc'); }, juste); const r = await toucher('.cible-banc', 80, 800); rep[await p.evaluate(() => state.soloSelected === currentQ().correct)] = noms(r); await p.evaluate(() => nextQuestion()); await p.waitForTimeout(700); }
    dit('7. une bonne, une mauvaise réponse : leur son, et lui seul', rep[true] === 'bonne' && rep[false] === 'mauvaise', JSON.stringify(rep));
    /* 3 et 4 : les Réglages */
    await p.evaluate(() => { stopQTimer(); state.screen = 'mode'; render(); }); await p.waitForTimeout(700); await p.evaluate(() => openSettings()); await p.waitForTimeout(900);
    const inter = await toucher('#swMusic', 70, 700), inter2 = await toucher('#swMusic', 70, 700);
    const ligne = await toucher('#settingsVeil .set-groupe > .set-row.set-lien:not(:only-child)', 70, 900); await p.evaluate(() => { document.querySelectorAll('.sheet-veil').forEach(v => { if (v.id !== 'settingsVeil') v.remove(); }); });
    dit('3. une case à choisir : le son de ce qui s\'enfonce, comme un bouton ; une ligne : un seul bout de doigt', noms(puce) === 'enfonce remonte' && noms(ligne) === 'ligne', JSON.stringify({ puce, ligne: noms(ligne) }));
    const coupe = await toucher('#swSfx', 70, 700), silence = await p.evaluate(() => { __s.length = 0; playCorrect(); return __s.length; }), rallume = await toucher('#swSfx', 70, 700);
    dit('4. l\'interrupteur : le son de la mascotte, un à la fois ; effets coupés, plus rien', noms(inter) === 'ligne' && noms(inter2) === 'ligne' && silence === 0 && noms(rallume) === 'ligne', JSON.stringify([noms(inter), noms(inter2), noms(coupe), noms(rallume)]));
    dit('8. les effets éteints, plus rien', silence === 0);
    /* 3 bis : (v445) le salon en ligne. « Un livre » et ses voisins descendaient pareil et sonnaient différemment. */
    await p.evaluate(() => { document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); net.isHost = true; net.code = 'AB12'; net.oppPresent = false; net.opp = null; state.screen = 'online-room'; render(); }); await p.waitForTimeout(900);
    const salon = []; for (const s of ['.salon-opts [data-rgroup="len"]:not(.sel)', '.salon-opts [data-rgroup="tmr"]:not(.sel)', '.salon-opts .len-chip.sel', '.btn-invite']) salon.push(s + ' → ' + noms(await toucher(s, 90, 500)));
    await p.evaluate(() => { net.code = null; net.isHost = false; state.screen = 'mode'; render(); }); await p.waitForTimeout(700);
    dit('3 bis. le salon en ligne : tout ce qui s\'enfonce fait le même bruit', salon.every(x => / → enfonce remonte$/.test(x)), salon.join(' · '));
    /* Le son dort au contact (retour dans le jeu) : le clic sonne, et du son d'un bouton, pas d'une ligne. */
    await p.evaluate(() => { const v = actx; window.__vrai = Object.getOwnPropertyDescriptor(AudioContext.prototype, 'state') || Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'state'); Object.defineProperty(v, 'state', { configurable: true, get() { return 'suspended'; } }); });
    const dort = await toucher('.mode-card', 90, 600); await p.evaluate(() => { delete actx.state; }); await p.evaluate(() => { state.screen = 'mode'; render(); }); await p.waitForTimeout(700);
    dit('3 ter. le son dormait au contact : le clic fait le bruit d\'un bouton, pas celui d\'une ligne', /^enfonce/.test(noms(dort)) && !/ligne/.test(noms(dort)), JSON.stringify(dort));
    /* 6 : le souffle et la vitesse */
    const c6 = await p.evaluate(() => { const b = ventsPrets[0], d = b.getChannelData(0), sr = b.sampleRate, ms = horlogeGlisse().ms, c = courbePastille(), N = 20, e = [], v = []; for (let k = 0; k < N; k++) { const i0 = Math.floor(k / N * d.length), i1 = Math.floor((k + 1) / N * d.length); let s = 0; for (let i = i0; i < i1; i++) s += d[i] * d[i]; e.push(Math.sqrt(s / (i1 - i0))); v.push(surCourbe((k + 0.5) / N, c).vite); } const ie = e.indexOf(Math.max(...e)), iv = v.indexOf(Math.max(...v)), moy = (a) => a.reduce((x, y) => x + y, 0) / a.length, me = moy(e), mv = moy(v); let a = 0, x = 0, y = 0; for (let k = 0; k < N; k++) { a += (e[k] - me) * (v[k] - mv); x += (e[k] - me) ** 2; y += (v[k] - mv) ** 2; } return { duree: Math.round(d.length / sr * 1000), ms, sommetSon: Math.round((ie + 0.5) / N * ms), sommetRouge: Math.round((iv + 0.5) / N * ms), accord: +(a / Math.sqrt(x * y)).toFixed(3), fin: +(e[N - 1] / Math.max(...e)).toFixed(4) }; });
    dit('6. le souffle suit la vitesse du rouge, et s\'éteint quand il se pose', Math.abs(c6.sommetSon - c6.sommetRouge) <= 70 && c6.accord > 0.85 && c6.fin < 0.03 && Math.abs(c6.duree - c6.ms) < 30, JSON.stringify(c6));
    /* 9 : « Velours » */
    const m = await p.evaluate(async () => { const rms = async (s) => { const b = await rendreMesure(s), d = b.getChannelData(0); let q = 0, pic = 0; for (let i = 0; i < d.length; i++) { q += d[i] * d[i]; pic = Math.max(pic, Math.abs(d[i])); } return [+Math.sqrt(q / d.length).toFixed(4), +pic.toFixed(3)]; }; return { mes: MF_MESURES, bar: MUSIC_BAR, accords: VELOURS_ACCORDS.length, chant: VELOURS_CHANT.length, un: await rms(1), onze: await rms(11), vingt: await rms(20), deuxTours: await rms(25) }; });
    dit('9. « Velours » : 24 mesures de trois secondes, qui sonnent sans saturer et reviennent au même accord', m.mes === 24 && m.bar === 3 && m.accords === 8 && m.chant === 8 && [m.un, m.onze, m.vingt, m.deuxTours].every(x => x[0] > 0.008 && x[1] < 0.5) && Math.abs(m.un[0] / m.deuxTours[0] - 1) < 0.15, JSON.stringify(m));
    /* La première mesure se demande DANS le toucher qui ouvre le son : elle ne doit rien y coûter (une
       mesure écrite d'un trait tenait la page 50 ms, et le premier bouton marquait un arrêt). */
    const trait = await p.evaluate(async () => { const l = []; for (const s of [3, 11, 20]) { const t = performance.now(), q = rendreMesure(s); l.push(+(performance.now() - t).toFixed(2)); await q; } return l; });
    dit('9 bis. demander une mesure ne tient pas la page : elle s\'écrit ensuite, par petits bouts', Math.min(...trait) < 3 && Math.max(...trait) < 12, trait.join(' · ') + ' ms');
  } catch (e) { dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false); }
  dit('10. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close().catch(() => {}); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — chaque geste a son son, et un seul'); process.exit(ko ? 1 : 0);
})();
