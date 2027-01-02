/* ====== MAUVAIS RÉSEAU : ÇA CHARGE, OU ÇA ÉCHOUE, ET LE JEU LE DIT (v448) ======
   « Lorsque la connexion est mauvaise, fais en sorte que l'envoi, soit il échoue, soit il charge. Et pour les
     autres actions, que les gens comprennent que le réseau est mauvais ou inexistant. » (Taylor)
   Le vrai jeu, le vrai SQL (faux-serveur-groupes.js), et un réseau qu'on dérègle :
     1. lent : le bouton garde sa couleur, un anneau y tourne, il ne se touche plus ; le sondage part, une fois ;
     2. pendu : l'anneau tourne, sans un mot, puis l'échec est dit, le bouton revient, rien de ce qu'on a écrit ne
        se perd ; (2 bis) un message qui ne se supprime pas : « Un instant… », puis « Ça n'a pas marché » ;
     3. arrivé, mais la réponse s'est perdue : on renvoie, et il n'y en a toujours qu'un (sondage et message) ;
     4. coupé : « Ton message n'est pas parti. Pas de connexion Internet. », une seule fois ; le message revient dans
        la barre ; l'en-tête du groupe ne parle pas du réseau ;
     5. (v450) le réseau revient, ou on entre dans un groupe : le jeu n'annonce rien (« Évite de dire que la
        connexion était établie quand je rentre dans le groupe », Taylor) ;
     6. les listes et une discussion jamais lues, sans réseau : pas de rond sans fin, « Réessayer », le rond du
        réseau en haut ; au retour, elles se relisent seules ;
     7. En ligne sans réseau : la recherche d'un adversaire dit qu'elle attend le réseau ;
     8. au plus près du réseau : une demande pendue s'arrête à sa limite, pas le renouvellement de la session ;
     9. aucune erreur.
   Usage : node banc-essai/reseau-envoi.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.4 Mobile/15E148 Safari/604.1';
const B = 'b0000000-0000-4000-8000-000000000011', D = 'd0000000-0000-4000-8000-000000000011';
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 460) + ')' : '')); };
(async () => {
  const m = await monter(8671, 5871), nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [], CAP = process.env.CAPTURES;
  try {
    for (const [id, mail, nom, c] of [[B, 'benoit9@essai', 'Benoît', '#E8734C'], [D, 'dora9@essai', 'Dora', '#8E5BD8']]) { await m.compte(id, mail); await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: c }); await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true }); }
    await m.ouvrir(true);
    const ids = []; for (const nom of ['Le club de Benoît', 'Les matinaux']) { const g = (await m.rpc(B, 'creer_groupe', { p_nom: nom, p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 5 })).data; const code = await m.sql(`select code from public.groupes where id = '${g.id}'`); await m.rpc(D, 'rejoindre_groupe', { p_groupe: g.id, p_code: code }); await m.rpc(B, 'envoyer_message', { p_groupe: g.id, p_texte: 'Bonjour à tous', p_genre: 'texte', p_donnees: null }); await m.sql("update public.messages set cree_le = cree_le - interval '10 minutes'"); ids.push(g.id); }
    const G = ids[0], vieillir = () => m.sql("update public.messages set cree_le = cree_le - interval '8 seconds'"), combien = (genre, t) => m.sql(`select count(*) from public.messages where genre = '${genre}' and texte = '${t}'`).then(x => +x);
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: CAP ? 2 : 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(([moi]) => {
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Dora', color: '#8E5BD8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
      /* le réseau qu'on dérègle : bon, lent, pendu (jamais de réponse), coupe (refus), perdu (arrivé au serveur, réponse perdue) */
      window.__res = 'bon'; const vrai = window.fetch.bind(window);
      window.fetch = (u, o) => { const a = String((u && u.url) || u), M = window.__res; if (M === 'bon' || !/faux\/(rpc|select)|sonde=/.test(a)) return vrai(u, o);
        const arret = new Promise((_, n) => { const s = o && o.signal; if (s) s.addEventListener('abort', () => n(new DOMException('abandon', 'AbortError'))); });
        if (M === 'coupe') return new Promise((_, n) => setTimeout(() => n(new TypeError('Failed to fetch')), 40));
        if (M === 'pendu') return Promise.race([new Promise(() => {}), arret]);
        if (M === 'perdu') { if (/envoyer_message/.test(String(o && o.body))) vrai(u, o); return new Promise((_, n) => setTimeout(() => n(new TypeError('Load failed')), 500)); }
        return new Promise(ok => setTimeout(() => ok(vrai(u, o)), 1800)); };
    }, [D]);
    await p.goto(m.url); await p.waitForFunction(() => { try { return state.screen === 'mode' && grp.etat && grp.etat.participe === 'ok' && grp.liste && grp.liste.length === 2; } catch (e) { return false; } }, null, { timeout: 25000 });
    const mode = (x) => p.evaluate(x => { window.__res = x; }, x), photo = (n) => CAP ? p.screenshot({ path: CAP + '/' + n + '.png' }) : null;
    await p.evaluate(() => { window.limiteReseau = () => 5200; clearInterval(window.__x); });
    await p.evaluate(g => ouvrirGroupe(g), G); await p.waitForFunction(() => document.querySelectorAll('#fil [data-m]').length >= 1, null, { timeout: 9000 }); await p.waitForTimeout(800);
    const feuille = async (q) => { await vieillir(); await p.evaluate(() => { document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); ouvrirSondage(); }); await p.waitForTimeout(700); await p.fill('#sdQ', q); await p.fill('#sdR0', 'Jean'); await p.fill('#sdR1', 'Ruth'); };
    const bouton = () => p.evaluate(() => { const b = document.querySelector('#sondageVeil .btn-primary'); if (!b || b.closest('.closing')) return null; const s = getComputedStyle(b), r = b.querySelector('.btn-roue'), t = document.querySelector('.mini-toast.show'), mot = document.querySelector('#sondageVeil .grp-mot'); return { eteint: b.disabled, op: s.opacity, fond: s.backgroundImage.slice(0, 40), touche: s.pointerEvents, texte: s.color, roue: r ? Math.round(r.getBoundingClientRect().width) : 0, toast: t ? t.textContent : '', mot: mot && mot.classList.contains('vu') ? mot.textContent.trim() : '' }; });
    const envoyer = () => p.click('#sondageVeil .btn-primary', { force: true });
    /* 1 */
    await feuille('Lent ou pas ?'); const repos = await bouton(); await mode('lent'); await envoyer(); await p.waitForTimeout(120); const a1 = await bouton(); await p.waitForTimeout(600); const a2 = await bouton(); await photo('sondage-attend'); await envoyer().catch(() => {});
    await p.waitForFunction(() => !document.querySelector('#sondageVeil:not(.closing)'), null, { timeout: 9000 }).catch(() => {}); await mode('bon'); const n1 = await combien('sondage', 'Lent ou pas ?');
    dit('1. lent : il garde sa couleur, l\'anneau tourne, il ne se touche plus, et le sondage part une fois', a1 && !a1.eteint && a1.op === '1' && a1.fond === repos.fond && a1.touche === 'none' && a1.roue === 0 && a2 && a2.roue >= 18 && a2.texte === 'rgba(0, 0, 0, 0)' && n1 === 1 && !(await bouton()), JSON.stringify({ a1, a2, n1 }));
    /* 2 */
    await feuille('Jamais parti ?'); await p.evaluate(() => { window.limiteReseau = () => 6500; }); await mode('pendu'); await envoyer(); await p.waitForTimeout(5400); const b1 = await bouton(); await photo('sondage-continue');
    await p.waitForFunction(() => { const z = document.querySelector('#sondageVeil .grp-mot'); return z && z.classList.contains('vu'); }, null, { timeout: 12000 }).catch(() => {}); await p.waitForTimeout(450); const b2 = await bouton(), garde = await p.evaluate(() => document.getElementById('sdQ').value + '|' + document.getElementById('sdR1').value); await photo('sondage-echec');
    dit('2. pendu : l\'anneau tourne sans un mot, puis l\'échec est dit, le bouton revient, rien ne se perd', !b1.toast && b1.roue >= 18 && /^Le sondage n'est pas parti\. La connexion est trop faible\.$/.test(b2.mot) && !b2.roue && !b2.eteint && b2.touche !== 'none' && !b2.toast && garde === 'Jamais parti ?|Ruth', JSON.stringify({ b1, b2, garde }));
    await p.evaluate(() => { window.limiteReseau = () => 4000; document.querySelectorAll('.sheet-veil').forEach(v => v.remove()); });
    await mode('bon'); await p.evaluate(() => sonderReseau()); await p.waitForTimeout(300); const idm = await p.evaluate(() => document.querySelector('#fil [data-m]').dataset.m); await mode('pendu'); await p.evaluate(id => supprimerMessageGroupe(+id), idm); await p.waitForTimeout(500); await p.click('.modal-veil .modal-btn.ok'); await p.waitForTimeout(2300);
    const mini = () => p.evaluate(() => ((document.querySelector('.mini-toast.show') || {}).textContent || '') + '|' + ((document.querySelector('.grp-mot.vu') || {}).textContent || '')), e1 = await mini(), t1 = Date.now(); await p.waitForFunction(() => document.querySelector('.grp-mot.vu') || (document.querySelector('.mini-toast.show') || { textContent: 'Un instant…' }).textContent !== 'Un instant…', null, { timeout: 14000 }).catch(() => {}); const e2 = await mini() + ' ' + (Date.now() - t1) + ' ms';
    dit('2 bis. un message qui ne se supprime pas : « Un instant… », puis « Ça n\'a pas marché »', /^Un instant…\|/.test(e1) && /Ça n'a pas marché\. La connexion est trop faible\./.test(e2) && !/Un instant/.test(e2), JSON.stringify([e1, e2]));
    /* 3 */
    await mode('bon'); await p.evaluate(() => sonderReseau()); await feuille('Arrivé quand même ?'); await mode('perdu'); await envoyer(); await p.waitForFunction(() => { const z = document.querySelector('#sondageVeil .grp-mot'); return z && z.classList.contains('vu'); }, null, { timeout: 9000 }).catch(() => {}); const c0 = await bouton(), n30 = await combien('sondage', 'Arrivé quand même ?');
    await vieillir(); await mode('bon'); await envoyer(); await p.waitForFunction(() => !document.querySelector('#sondageVeil:not(.closing)'), null, { timeout: 9000 }).catch(() => {}); const n31 = await combien('sondage', 'Arrivé quand même ?');
    await mode('perdu'); await vieillir(); await p.evaluate(() => { const t = document.getElementById('compoTexte'); t.value = 'Un seul message'; surSaisie(t); return envoyerMessageGroupe(); }); await p.waitForTimeout(300); const revenu = await p.evaluate(() => document.getElementById('compoTexte').value);
    await mode('bon'); await vieillir(); await p.evaluate(() => envoyerMessageGroupe()); await p.waitForTimeout(700); const n32 = await combien('texte', 'Un seul message'), vu = await p.evaluate(() => [...document.querySelectorAll('#fil .b-bulle')].filter(x => x.textContent === 'Un seul message').length);
    dit('3. arrivé, mais la réponse perdue : renvoyé, il n\'y en a qu\'un', c0 && c0.mot && n30 === 1 && n31 === 1 && !(await bouton()) && revenu === 'Un seul message' && n32 === 1 && vu === 1, JSON.stringify({ mot: c0 && c0.mot, n30, n31, revenu, n32, vu }));
    /* 4, 5 */
    await p.evaluate(() => sonderReseau()); await p.waitForTimeout(300); await mode('coupe'); await vieillir(); await p.evaluate(() => { const t = document.getElementById('compoTexte'); t.value = 'Sans réseau'; surSaisie(t); return envoyerMessageGroupe(); }); await p.waitForTimeout(700);
    const d = await p.evaluate(() => ({ sous: document.querySelector('#grpTete small').textContent, champ: document.getElementById('compoTexte').value, dit: ((document.querySelector('.compo-alerte') || {}).textContent || '').trim(), toast: ((document.querySelector('.mini-toast.show') || {}).textContent || '') === 'Pas de connexion', bulle: [...document.querySelectorAll('#fil .b-bulle')].filter(x => x.textContent === 'Sans réseau').length })); await photo('message-coupe');
    dit('4. coupé : le message n\'est pas parti, et pourquoi, une seule fois ; l\'en-tête n\'en parle pas ; le texte revient dans la barre', !d.toast && /membres/.test(d.sous) && d.champ === 'Sans réseau' && d.dit === "Ton message n'est pas parti. Pas de connexion Internet."  && d.bulle === 0 && await combien('texte', 'Sans réseau') === 0, JSON.stringify(d));
    await mode('bon'); await p.evaluate(() => sonderReseau()); await p.waitForTimeout(350); const f = await p.evaluate(() => ({ sous: document.querySelector('#grpTete small').textContent, toast: (document.querySelector('.mini-toast.show') || {}).textContent }));
    dit('5. le réseau revient : rien ne s\'annonce', /2 membres/.test(f.sous) && !f.toast, JSON.stringify(f));
    /* 6 */
    await mode('coupe'); await p.evaluate(() => sonderReseau()); await p.evaluate(() => { document.getElementById('compoTexte').value = ''; grp.liste = null; grp.publics = null; state.screen = 'groupes'; render(); return ouvrirGroupes(); }); await p.waitForTimeout(1500);
    const h = await p.evaluate(() => ({ mes: document.getElementById('grpMes').textContent.trim(), pub: document.getElementById('grpPublics').textContent.trim(), ronds: document.querySelectorAll('#app > .screen:not(.screen-exit) .spinner').length, reseau: document.querySelectorAll('.groupes-ecran > .app-header > .hero-reseau').length })); await photo('groupes-coupe');
    await mode('bon'); await p.evaluate(() => sonderReseau()); await p.waitForTimeout(1900); const h2 = await p.evaluate(() => ({ mes: document.querySelectorAll('#grpMes .grp-ligne').length, reseau: document.querySelectorAll('.groupes-ecran > .app-header > .hero-reseau').length }));
    await mode('coupe'); await p.evaluate(g => { delete grp.fils[g]; ouvrirGroupe(g); }, ids[1]); await p.waitForTimeout(1800); const k = await p.evaluate(() => ({ fil: document.getElementById('fil').textContent.trim(), ronds: document.querySelectorAll('#fil .spinner').length })); await photo('discussion-coupe');
    await mode('bon'); await p.click('#fil .grp-echec button'); await p.waitForTimeout(900); const k2 = await p.evaluate(() => document.querySelectorAll('#fil [data-m]').length);
    dit('6. listes et discussion jamais lues, sans réseau : dit, « Réessayer », le rond en haut ; au retour, relues', /Pas de connexion Internet.*Réessayer/.test(h.mes) && h.pub && h.ronds === 0 && h.reseau === 1 && h2.mes === 2 && h2.reseau === 0 && /Réessayer/.test(k.fil) && k.ronds === 0 && k2 >= 1, JSON.stringify({ h, h2, k, k2 }));
    /* 7 */
    await p.evaluate(() => sonderReseau()); await p.evaluate(() => { joinLobby = () => {}; startSearchHeartbeat = () => {}; state.screen = 'online'; net.error = ''; render(); }); await p.waitForTimeout(700); await mode('coupe'); await p.evaluate(() => sonderReseau()); await p.evaluate(() => setSearching(true)); await p.waitForTimeout(500);
    const l = await p.evaluate(() => ({ dit: (document.querySelector('#app > .screen:not(.screen-exit) .searching-card .opp-progress') || {}).textContent, toast: (document.querySelector('.mini-toast.show') || {}).textContent, rond: document.querySelectorAll('#app > .screen:not(.screen-exit) > .app-header > .hero-reseau').length })); await photo('en-ligne-coupe'); await mode('bon'); await p.evaluate(() => sonderReseau()); await p.waitForTimeout(400); const l2 = await p.evaluate(() => { const t = document.querySelector('#app > .screen:not(.screen-exit) .searching-card .opp-progress').textContent; setSearching(false); return t; });
    dit('7. En ligne sans réseau : la recherche dit qu\'elle attend le réseau, puis reprend', /En attente du réseau/.test(l.dit) && !l.toast && l.rond === 1 && /Dès qu/.test(l2), JSON.stringify({ l, l2 }));
    /* 8 */
    const z = await p.evaluate(async () => { window.limiteReseau = () => 900; const vrai = window.fetch; window.fetch = (u, o) => /essai-pendu/.test(String(u)) ? new Promise((ok, n) => { if (o && o.signal) o.signal.addEventListener('abort', () => n(new DOMException('abandon', 'AbortError'))); setTimeout(() => ok('enfin'), 2200); }) : vrai(u, o);
      const t0 = performance.now(), f = (u) => fetchSuivi(u, { method: 'POST', body: '{}' }).then(x => x, e => e.name + ' à ' + Math.round((performance.now() - t0) / 100) / 10 + ' s'); const r = await Promise.all([f('https://essai-pendu.supabase.co/rest/v1/rpc/x'), f('https://essai-pendu.supabase.co/auth/v1/token?grant_type=refresh_token')]); window.fetch = vrai; return r; });
    dit('8. une demande pendue s\'arrête à sa limite ; le renouvellement de la session va au bout', /^AbortError à (0\.9|1)/.test(z[0]) && z[1] === 'enfin', JSON.stringify(z));
    await ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 500)); }
  dit('9. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); try { await m.arreter(); } catch (e) {} console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — ça charge, ou ça échoue, et le jeu le dit'); process.exit(ko ? 1 : 0);
})();
