/* ====== BANC « OUVRIR UNE PARTIE NE FAIT PAS SAUTER LA DISCUSSION » (v435) ======
   « Lorsque je suis dans une discussion et que j'ouvre le truc pour jouer à
     plusieurs, l'écran se sépare en deux, le chat et le truc pour régler la
     partie. Je ne veux pas que ça saute dans la partie du bas, que ça
     apparaisse d'un coup. » (Taylor)
   Un VRAI PostgreSQL, une discussion de dix-huit messages, lue au bas.
     1. la manette : la carte s'ouvre depuis zéro (elle posait 23 px d'un
        coup), et aucun message ne saute — moins de 24 px d'une image à
        l'autre, quand l'invitation en faisait 107 ;
     2. l'invitation entre par le bas, en fondu, et finit entière au-dessus
        du bord ; le fil est au bas, sans voile ni pastille ;
     3. un message de Benoît : pareil, ce qu'on lit monte en glissant ;
     4. le mien : pareil, et confirmé par le serveur il ne repart pas ;
     5. un doigt posé pendant la glisse : le fil ne bouge plus ;
     6. plus haut dans la discussion, un message ne déplace rien ;
     7. la carte se referme jusqu'à zéro, sans marche ;
     8. aucune erreur.
   Usage : node banc-essai/partie-ouvre-douce.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const A = 'aaaaaaaa-0000-4000-8000-0000000002c1', B = 'bbbbbbbb-0000-4000-8000-0000000002c2';
let ko = 0;
const dit = (q, b, d) => { console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '  (' + String(d).slice(0, 360) + ')' : '')); if (!b) ko++; };
(async () => {
  const m = await monter(8651, 5851);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, mail, nom] of [[A, 'taylor@essai', 'Taylor'], [B, 'benoit@essai', 'Benoît']]) { await m.compte(id, mail); await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: '#4C86E8' }); await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true }); }
    await m.ouvrir(true);
    const g = (await m.rpc(A, 'creer_groupe', { p_nom: 'Les amis', p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 2 })).data;
    await m.rpc(B, 'rejoindre_groupe', { p_groupe: g.id, p_code: await m.sql(`select code from public.groupes where id = '${g.id}'`) });
    await m.sql(`insert into public.messages (groupe, auteur, genre, texte) select '${g.id}', case when i % 3 = 0 then '${B}'::uuid else '${A}'::uuid end, 'texte', 'Message numéro ' || i || repeat(' bla', (i % 5) * 3) from generate_series(1, 18) i`);
    const ctx = await nav.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.message));
    await p.addInitScript((moi) => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
      localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1'); }, A);
    await p.goto(m.url);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !!(grp.etat && grp.etat.participe === 'ok'); } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.evaluate(() => allerOnglet('groupes')); await p.waitForTimeout(900);
    await p.evaluate(id => ouvrirGroupe(id), g.id);
    await p.waitForFunction(() => state.screen === 'groupe' && !!document.querySelector('#fil [data-m]'), null, { timeout: 9000 }); await p.waitForTimeout(1200);
    /* Le film : chaque image telle qu'elle est PEINTE (après les corrections
       que le fil fait dans l'image), la place de chaque message déjà là. */
    const filmer = (geste, ms) => p.evaluate(async ([geste, ms]) => {
      const z = document.getElementById('fil'), reperes = [...z.querySelectorAll('[data-m]')].slice(-4), o = [], t0 = performance.now();
      const fini = new Promise(fin => { const tic = () => { const ch = new MessageChannel(); ch.port1.onmessage = () => { const c = [...document.querySelectorAll('.grp-partie')].find(x => x.isConnected);
        o.push({ t: Math.round(performance.now() - t0), carte: c ? c.getBoundingClientRect().height : 0, y: reperes.map(r => { const k = r.getAttribute('data-m'), e = z.querySelector('[data-m="' + k + '"]'); return e ? e.getBoundingClientRect().bottom : null; }) }); }; ch.port2.postMessage(0);
        if (performance.now() - t0 < ms) requestAnimationFrame(tic); else setTimeout(fin, 50); }; requestAnimationFrame(tic); });
      await (0, eval)('(async () => { ' + geste + ' })()'); await fini;
      let pire = 0, quand = 0; for (let i = 1; i < o.length; i++) o[i].y.forEach((y, k) => { const a = o[i - 1].y[k]; if (y !== null && a !== null && Math.abs(y - a) > pire) { pire = Math.abs(y - a); quand = o[i].t; } });
      let marche = 0; for (let i = 1; i < o.length; i++) marche = Math.max(marche, Math.abs(o[i].carte - o[i - 1].carte));
      const ouvre = o.find(x => x.carte > 0), b = z.getBoundingClientRect(), d = [...z.querySelectorAll('[data-m]')].pop().getBoundingClientRect();
      return { pire: +pire.toFixed(1), quand, marche: +marche.toFixed(1), premiere: ouvre ? +ouvre.carte.toFixed(1) : 0, total: +Math.abs(o[o.length - 1].y[3] - o[0].y[3]).toFixed(1), images: o.length, fin: +o[o.length - 1].carte.toFixed(1),
        auBas: z.scrollHeight - z.clientHeight - z.scrollTop < 2, entier: d.bottom <= b.bottom + 1, voile: z.classList.contains('voile-b'), pastille: !!document.querySelector('#filBas.vu') };
    }, [geste, ms]);
    /* 1, 2 */
    const r1 = await filmer("document.querySelector('.compo-jeu').click();", 1500);
    dit('1. la carte s\'ouvre depuis zéro, aucun message ne saute', r1.premiere < 16 && r1.marche < 40 && r1.pire < 24 && r1.fin > 200 && r1.total > 60, JSON.stringify(r1));
    dit('2. l\'invitation est entière au bas du fil, sans voile ni pastille', r1.auBas && r1.entier && !r1.voile && !r1.pastille && await p.evaluate(() => !!document.querySelector('#fil .b-partie')));
    /* 3 */
    const envoi = m.rpc.bind(m);
    const f3 = filmer("window.__pret = 1; await new Promise(r => setTimeout(r, 100));", 1700);
    await p.waitForFunction(() => window.__pret === 1); await envoi(B, 'envoyer_message', { p_groupe: g.id, p_texte: 'Coucou, je viens jouer avec toi tout de suite, attends-moi un petit instant', p_genre: 'texte', p_donnees: {} });
    const r3 = await f3;
    dit('3. un message de Benoît : ce qu\'on lit monte en glissant', r3.total > 30 && r3.pire < 24 && r3.auBas && r3.entier && !r3.pastille, JSON.stringify(r3));
    /* 4 */
    const r4 = await filmer("const t = document.getElementById('compoTexte') || document.querySelector('#compo textarea, .compo textarea'); t.value = 'Parfait, on commence'; surSaisie(t); envoyerMessageGroupe();", 1500);
    dit('4. le mien : pareil, et sa confirmation ne fait rien bouger', r4.total > 30 && r4.pire < 24 && r4.auBas && r4.entier, JSON.stringify(r4));
    /* 5 */
    const r5 = await p.evaluate(async () => { const z = document.getElementById('fil'); z.scrollTop = z.scrollHeight - z.clientHeight - 120; gagnerLeBas(z); await new Promise(r => setTimeout(r, 90)); z.dispatchEvent(new Event('touchstart', { bubbles: true })); const y = z.scrollTop; await new Promise(r => setTimeout(r, 400)); const r = { y, apres: z.scrollTop, max: z.scrollHeight - z.clientHeight }; descendreFil(false); await new Promise(x => setTimeout(x, 300)); return r; });
    dit('5. un doigt posé : le fil ne bouge plus', r5.y === r5.apres && r5.y < r5.max - 5, JSON.stringify(r5));
    /* 6 */
    await p.evaluate(() => { const z = document.getElementById('fil'); z.dispatchEvent(new Event('touchstart', { bubbles: true })); z.scrollTop = 200; }); await p.waitForTimeout(400);
    const avant = await p.evaluate(() => document.getElementById('fil').scrollTop); await envoi(B, 'envoyer_message', { p_groupe: g.id, p_texte: 'Encore un', p_genre: 'texte', p_donnees: {} });
    await p.waitForFunction(() => /Encore un/.test(document.getElementById('fil').textContent), null, { timeout: 6000 }).catch(() => {}); await p.waitForTimeout(500);
    const r6 = await p.evaluate(() => ({ y: document.getElementById('fil').scrollTop, pastille: !!document.querySelector('#filBas.vu.nouveaux') }));
    dit('6. plus haut dans la discussion, rien ne bouge, la pastille le dit', Math.abs(r6.y - avant) < 1 && r6.pastille, JSON.stringify({ avant, r6 }));
    await p.evaluate(() => descendreFil(false)); await p.waitForTimeout(300);
    /* 7 */
    const r7 = await filmer("document.querySelector('.grp-partie .gp-quitter').click();", 1300);
    dit('7. la carte se referme jusqu\'à zéro, sans marche', r7.fin === 0 && r7.marche < 40 && r7.pire < 40, JSON.stringify(r7));
    dit('8. aucune erreur', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  } catch (e) { dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false); }
  finally { await nav.close().catch(() => {}); await m.arreter().catch(() => {}); }
  console.log(ko ? '\n  ECHEC — ' + ko + ' point(s)' : '\n  OK — la discussion glisse, rien ne saute');
  process.exit(ko ? 1 : 0);
})();
