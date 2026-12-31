/* ====== BANC « TENIR UN MESSAGE, PUIS RÉPONDRE » (v332, v343) ======
   (v343) « Pour pouvoir répondre à un message, je veux que je puisse rester
     appuyé dessus. Ensuite, la petite bulle qui s'affiche me propose de
     répondre directement. De cette façon, ça suit la norme. » (En v332, le
     simple toucher répondait.) Le décor de groupes.js — un VRAI PostgreSQL,
   le vrai groupes/table.sql. Taylor (iPhone) répond ; Benoît (Android) a la
   discussion ouverte ; Chloé écrit depuis le serveur.
     1. Taylor tient le message de Benoît : le menu s'ouvre, « Répondre » en
        tête ; elle touche « Répondre » : le message se cite au-dessus de la
        barre d'écriture (le nom, le texte), la barre prend le clavier, le
        menu se referme ;
     2. la citation est entière dans la barre, au-dessus de tout, sans trait ;
     3. « × » la retire ;
     4. la réponse part : le serveur garde la référence, la bulle de Taylor
        porte la citation en tête ;
     5. chez Benoît, la réponse arrive avec sa citation ;
     6. toucher la citation ramène au message d'origine, qui s'éclaire ;
     7. un simple toucher ne fait rien : ni menu, ni citation ;
     8. une réponse à un message trop ancien pour être chargé : il est cherché,
        et la citation se remplit ;
     9. le message d'origine supprimé ensuite : « Message supprimé » ;
    10. le serveur refuse de citer un message masqué (le message part sans
        la citation) ;
    11. une réponse refusée (une insulte) : le texte ET la citation reviennent ;
    12. en sourdine, le menu n'a pas « Répondre » (on ne peut pas écrire) ;
    13. un serveur d'avant (sans les réponses) : pas de « Répondre » ;
    14. en anglais, les mots de l'anglais (« Reply », « Cancel reply ») ;
    15. aucune erreur ;
    16. (v343) « il ne peut pas être supprimé par n'importe qui » : Taylor,
        propriétaire du groupe, ne se voit pas proposer de supprimer le
        message de Benoît, et le serveur le lui refuse ; le sien, oui.
   Usage : node banc-essai/reponse-message.js [dossier des captures] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
/* (v426) L'argument est un DOSSIER de captures, facultatif. Une adresse
   passée par erreur (comme aux bancs qui reçoivent le jeu) créait à la racine
   du dépôt un dossier « http:/127.0.0.1:…/ » (voir .gitignore) : on l'ignore. */
const CAPT = (process.argv[2] && !/^[a-z]+:\/\//i.test(process.argv[2])) ? process.argv[2] : null;
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';
const A = 'aaaaaaaa-0000-4000-8000-0000000000a5', B = 'bbbbbbbb-0000-4000-8000-0000000000b5', C = 'cccccccc-0000-4000-8000-0000000000c5';
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + String(detail).slice(0, 240) + ')' : '')); if (!bon) ko++; };

(async () => {
  const m = await monter(8485, 5687);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, mail, nom, couleur] of [[A, 'taylor@essai', 'Taylor', '#4C86E8'], [B, 'benoit@essai', 'Benoît', '#E8734C'], [C, 'chloe@essai', 'Chloé', '#7BC86B']]) {
      await m.compte(id, mail);
      await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: couleur });
      await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true });
    }
    await m.ouvrir(true);
    const g = (await m.rpc(A, 'creer_groupe', { p_nom: 'Les amis', p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 2 })).data;
    const code = await m.sql(`select code from public.groupes where id = '${g.id}'`);
    await m.rpc(B, 'rejoindre_groupe', { p_groupe: g.id, p_code: code });
    await m.rpc(C, 'rejoindre_groupe', { p_groupe: g.id, p_code: code });
    const recule = () => m.sql("update public.messages set cree_le = cree_le - interval '3 seconds'");
    const ecrit = async (qui, texte, donnees) => { await recule(); const r = await m.rpc(qui, 'envoyer_message', { p_groupe: g.id, p_texte: texte, p_genre: 'texte', p_donnees: donnees || {} }); return r.data; };
    /* Un message ancien (il sera hors de ce qui se charge : 50 derniers), puis du monde. */
    const ancien = (await ecrit(C, 'Le tout premier message du groupe')).id;
    await m.sql(`insert into public.messages (groupe, auteur, genre, texte, donnees, cree_le)
      select '${g.id}', '${C}', 'texte', 'Message ' || i, '{}'::jsonb, now() - interval '2 hours' + (i || ' seconds')::interval from generate_series(1, 55) i`);
    const original = (await ecrit(B, 'On se voit jeudi ?')).id;
    await m.sql("update public.messages set cree_le = cree_le - interval '1 minute'; update public.membres set rejoint_le = rejoint_le - interval '3 hours'");
    const attendre = (p, f, arg, ms) => p.waitForFunction(f, arg, { timeout: ms || 8000, polling: 50 }).then(() => true).catch(() => false);
    const telephone = async (id, nom, couleur, ua, langue) => {
      const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: ua, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
      await p.addInitScript(([moi, n, c, l]) => {
        localStorage.setItem('bt_profile', JSON.stringify({ name: n, color: c }));
        localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1');
        if (l) localStorage.setItem('bt_langue', l);
      }, [id, nom, couleur, langue || '']);
      await p.goto(m.url);
      await p.waitForFunction(() => { try { return state.screen === 'mode' && !!(grp.etat && grp.etat.participe === 'ok'); } catch (e) { return false; } }, null, { timeout: 25000 });
      await p.evaluate((gid) => ouvrirGroupe(gid), g.id);
      await attendre(p, () => state.screen === 'groupe' && !!document.getElementById('compoTexte') && document.querySelectorAll('#fil .b-bulle').length > 5, null, 9000);
      await p.waitForTimeout(800);
      return { ctx, p, cdp: await ctx.newCDPSession(p) };
    };
    /* (v343) Une bulle qui se REPLIE (l'envoi refusé du point 11, qui cite
       le même message) reste 0,6 s dans le fil, invisible et intouchable :
       on ne la prend pas pour cible. */
    const bulle = (p, re) => p.evaluate((re) => { const vivante = (x) => { for (let e = x; e && e.id !== 'fil'; e = e.parentElement) if (e._plie) return false; return x.getBoundingClientRect().height > 4; };
      const b = [...document.querySelectorAll('#fil .b-bulle')].reverse().find(x => vivante(x) && new RegExp(re).test(x.textContent)); if (!b) return null;
      b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect();
      /* Le TEXTE de la bulle : sa citation, en tête, ramène au message d'origine. */
      return { x: r.left + r.width / 2, y: r.bottom - 14, id: b.getAttribute('data-m') }; }, re);
    const touche = async (p, cdp, re, tenir) => { const b = await bulle(p, re); await p.waitForTimeout(150); const b2 = await bulle(p, re);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b2.x, y: b2.y }] }); await p.waitForTimeout(tenir || 70);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(450); return b2; };
    const cite = (p) => p.evaluate(() => { const q = document.querySelector('#compo .compo-cite'); if (!q) return null;
      const r = q.getBoundingClientRect(), c = document.getElementById('compo').getBoundingClientRect(), s = getComputedStyle(q);
      const x = r.left + r.width / 2, y = r.top + r.height / 2, e = document.elementFromPoint(x, y);
      return { nom: q.querySelector('b').textContent, texte: q.querySelector('.cc-t > span').textContent.replace(/\u00a0/g, ' '), dedans: r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && r.top >= c.top - 0.5 && r.bottom <= c.bottom + 0.5,
        dessus: !!e && q.contains(e), trait: s.borderTopWidth + ' ' + s.borderLeftWidth, focus: document.activeElement && document.activeElement.id, menu: !!document.querySelector('#grpActionsVeil:not(.closing)') }; });
    const menu = (p) => p.evaluate(() => !!document.querySelector('#grpActionsVeil:not(.closing)'));
    const lignes = (p) => p.evaluate(() => [...document.querySelectorAll('#grpActionsVeil:not(.closing) .grp-act-l .gal-t')].map(x => x.textContent.trim()));
    /* (v343) Tenir la bulle, puis toucher « Répondre » dans le menu — du
       doigt, comme Taylor : c'est ce toucher qui doit ouvrir le clavier. */
    const repondre = async (p, cdp, re, mot) => {
      await touche(p, cdp, re, 650);
      await p.waitForTimeout(500);
      const l = await lignes(p);
      const r = await p.evaluate((mot) => { const b = [...document.querySelectorAll('#grpActionsVeil:not(.closing) .grp-act-l')].find(x => x.textContent.trim() === mot);
        if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; }, mot || 'Répondre');
      if (!r) return { lignes: l, touche: false };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r.x, y: r.y }] }); await p.waitForTimeout(70);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(750);
      return { lignes: l, touche: true };
    };
    const fermerMenu = async (p) => { await p.evaluate(() => { try { fermerFeuilleGroupe('grpActionsVeil'); } catch (e) {} }); await p.waitForTimeout(600); };

    const { ctx: ca, p: pa, cdp: cdpa } = await telephone(A, 'Taylor', '#4C86E8', IOS);
    const { p: pb } = await telephone(B, 'Benoît', '#E8734C', AND);

    /* 1 */
    const r1 = await repondre(pa, cdpa, 'On se voit jeudi');
    const c1 = await cite(pa);
    dit('1. tenir le message de Benoît : le menu, « Répondre » en tête ; le toucher : la citation au-dessus de la barre, le clavier, le menu refermé',
      r1.touche && r1.lignes[0] === 'Répondre' && c1 && c1.nom === 'Benoît' && c1.texte === 'On se voit jeudi ?' && c1.focus === 'compoTexte' && !c1.menu, JSON.stringify({ r1, c1 }));
    /* 2 */
    dit('2. la citation est entière dans la barre, au-dessus de tout, sans trait', c1 && c1.dedans && c1.dessus && c1.trait === '0px 0px', JSON.stringify(c1));
    if (CAPT) await pa.screenshot({ path: CAPT + '/reponse-barre.png' });
    /* 3 */
    await pa.evaluate(() => document.querySelector('#compo .cc-x').click());
    await pa.waitForTimeout(300);
    dit('3. « × » la retire', !(await cite(pa)));

    /* 4 */
    await repondre(pa, cdpa, 'On se voit jeudi');
    await recule();
    await pa.locator('#compoTexte').fill('Oui, à 20 h !');
    await pa.evaluate(() => { const z = document.getElementById('compoTexte'); surSaisie(z); envoyerMessageGroupe(); });
    const parti = await attendre(pa, () => [...document.querySelectorAll('#fil .b-moi .b-bulle')].some(b => +b.getAttribute('data-m') > 0 && /20 h/.test(b.textContent) && !!b.querySelector('.b-cite')), null, 6000);
    const enBase = await m.sql("select donnees->>'reponse' from public.messages where texte like 'Oui, à 20 h%'");
    /* (v337) La citation ne disparaît plus d'un coup : elle se referme en
       0,24 s (.part) pendant que la bulle arrive. Une citation qui part compte
       donc comme partie ; reponse-tiroir.js vérifie qu'elle s'en va bien. */
    const b4 = await pa.evaluate(() => { const b = [...document.querySelectorAll('#fil .b-moi .b-bulle')].find(x => /20 h/.test(x.textContent)); const q = b && b.querySelector('.b-cite');
      return q ? { nom: q.querySelector('b').textContent, texte: q.querySelector('span').textContent, enTete: b.firstElementChild === q, barre: !!document.querySelector('#compo .compo-cite:not(.part)') } : null; });
    dit('4. la réponse part : le serveur garde la référence, la bulle porte la citation en tête', parti && enBase === String(original) && b4 && b4.nom === 'Benoît' && b4.enTete && !b4.barre, enBase + ' · ' + JSON.stringify(b4));
    if (CAPT) await pa.screenshot({ path: CAPT + '/reponse-bulle.png' });

    /* 5 */
    const chezB = await attendre(pb, () => { const b = [...document.querySelectorAll('#fil .b-eux .b-bulle')].find(x => /20 h/.test(x.textContent)); const q = b && b.querySelector('.b-cite');
      return !!q && /Toi/.test(q.textContent) && /jeudi/.test(q.textContent); }, null, 8000);
    dit('5. chez Benoît, la réponse arrive avec sa citation (« Toi » : c\'est son message)', chezB);

    /* 6 */
    await pa.evaluate(() => { const z = document.getElementById('fil'); z.scrollTop = z.scrollHeight; });
    await pa.waitForTimeout(400);
    await pa.evaluate(() => [...document.querySelectorAll('#fil .b-moi .b-cite')].pop().click());
    const eclat = await attendre(pa, (id) => { const b = document.querySelector('#fil [data-m="' + id + '"]'); return !!b && b.classList.contains('eclat'); }, String(original), 2000);
    await pa.waitForTimeout(700);
    const vue6 = await pa.evaluate((id) => { const b = document.querySelector('#fil [data-m="' + id + '"]'), z = document.getElementById('fil'); const rb = b.getBoundingClientRect(), rz = z.getBoundingClientRect();
      return rb.top >= rz.top - 1 && rb.bottom <= rz.bottom + 1; }, String(original));
    dit('6. toucher la citation ramène au message d\'origine, qui s\'éclaire', eclat && vue6, 'éclat ' + eclat + ' · visible ' + vue6);

    /* 7 */
    await pa.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (e) {} });
    await touche(pa, cdpa, 'On se voit jeudi');
    await pa.waitForTimeout(300);
    const m7 = await menu(pa), c7 = await cite(pa);
    dit('7. un simple toucher ne fait rien : ni menu, ni citation', !m7 && !c7, 'menu ' + m7 + ' · citation ' + JSON.stringify(c7));
    await fermerMenu(pa);

    /* 8 — (le décor renvoie tout le fil quand le banc vieillit les dates
       d'un coup : on retire l'ancien message de ce que Taylor a chargé, et
       la réponse de Chloé part sans rien vieillir.) */
    await pa.evaluate((id) => { const f = grp.fils[grp.courant]; f.messages = f.messages.filter(x => x.id !== id); delete citesConnus[id]; majFil(); }, ancien);
    await m.rpc(C, 'envoyer_message', { p_groupe: g.id, p_texte: 'Je réponds au tout début', p_genre: 'texte', p_donnees: { reponse: ancien } });
    const rempli = await attendre(pa, () => { const b = [...document.querySelectorAll('#fil .b-eux .b-bulle')].find(x => /tout début/.test(x.textContent)); const q = b && b.querySelector('.b-cite');
      return !!q && !q.classList.contains('attente') && /tout premier message/.test(q.textContent); }, null, 8000);
    const cherche = await pa.evaluate((id) => !!citesConnus[id] && !grp.fils[grp.courant].messages.some(x => x.id === id), ancien);
    dit('8. une réponse à un message trop ancien pour être chargé : il est cherché, la citation se remplit', rempli && cherche, 'rempli ' + rempli + ' · cherché au serveur ' + cherche);

    /* 9 */
    await m.rpc(B, 'supprimer_message', { p_message: original });
    await pa.waitForTimeout(400);
    const dit9 = await attendre(pa, () => { const b = [...document.querySelectorAll('#fil .b-moi .b-bulle')].find(x => /20 h/.test(x.textContent)); const q = b && b.querySelector('.b-cite');
      return !!q && /Message supprimé/.test(q.textContent); }, null, 12000);
    dit('9. le message d\'origine supprimé ensuite : « Message supprimé »', dit9);

    /* 10 */
    const aMasquer = (await ecrit(B, 'Un message qui sera masqué')).id;
    await m.sql(`update public.messages set masque = true where id = ${aMasquer}`);
    await ecrit(C, 'Je cite un masqué', { reponse: aMasquer });
    const sans = await m.sql("select coalesce(donnees->>'reponse', 'aucune') from public.messages where texte = 'Je cite un masqué'");
    dit('10. le serveur refuse de citer un message masqué (le message part sans la citation)', sans === 'aucune', sans);

    /* 11 */
    await pa.waitForTimeout(600);
    await repondre(pa, cdpa, 'Je réponds au tout début');
    await recule();
    await pa.locator('#compoTexte').fill('espèce de connard');
    await pa.evaluate(() => { const z = document.getElementById('compoTexte'); surSaisie(z); envoyerMessageGroupe(); });
    const revient = await attendre(pa, () => document.getElementById('compoTexte').value === 'espèce de connard' && !!document.querySelector('#compo .compo-cite'), null, 6000);
    const c11 = await cite(pa);
    dit('11. une réponse refusée (une insulte) : le texte ET la citation reviennent', revient && c11 && c11.nom === 'Chloé', JSON.stringify(c11));
    await pa.evaluate(() => { annulerReponse(); const z = document.getElementById('compoTexte'); z.value = ''; surSaisie(z); });
    await pa.waitForTimeout(300);

    /* 12 */
    await m.sql(`update public.membres set muet_jusqu = now() + interval '1 hour' where groupe = '${g.id}' and membre = '${A}'`);
    await pa.evaluate((gid) => chargerMembres(gid), g.id);
    await attendre(pa, () => !!document.querySelector('#compo .compo-muet'), null, 4000);
    await touche(pa, cdpa, 'Je réponds au tout début', 650);
    await pa.waitForTimeout(500);
    const m12 = await menu(pa), l12 = await lignes(pa), c12 = await cite(pa);
    dit('12. en sourdine, le menu s\'ouvre sans « Répondre » (on ne peut pas écrire)', m12 && !l12.includes('Répondre') && !c12, JSON.stringify(l12));
    await fermerMenu(pa);
    await m.sql(`update public.membres set muet_jusqu = null where groupe = '${g.id}' and membre = '${A}'`);
    await pa.evaluate((gid) => chargerMembres(gid), g.id);
    await attendre(pa, () => !!document.getElementById('compoTexte'), null, 4000);

    /* 13 */
    await pa.evaluate(() => { grp.etat.reponses = false; });
    await touche(pa, cdpa, 'Je réponds au tout début', 650);
    await pa.waitForTimeout(500);
    const m13 = await menu(pa), l13 = await lignes(pa), c13 = await cite(pa);
    dit('13. un serveur d\'avant (sans les réponses) : le menu, sans « Répondre »', m13 && !l13.includes('Répondre') && !c13, JSON.stringify(l13));
    await fermerMenu(pa);
    await pa.evaluate(() => { grp.etat.reponses = true; });

    /* 16 — Taylor a créé le groupe : elle en est la propriétaire. */
    await touche(pa, cdpa, 'Je réponds au tout début', 650);
    await pa.waitForTimeout(500);
    const l16a = await lignes(pa);
    await fermerMenu(pa);
    await touche(pa, cdpa, '20 h', 650);
    await pa.waitForTimeout(500);
    const l16b = await lignes(pa);
    const unAutre = +(await m.sql("select id from public.messages where texte = 'Je réponds au tout début'"));
    const refus = await m.rpc(A, 'supprimer_message', { p_message: unAutre });
    const reste = await m.sql(`select coalesce(supprime_le::text, 'là') from public.messages where id = ${unAutre}`);
    dit('16. la propriétaire du groupe : pas de « Supprimer » sur le message de Chloé, et le serveur refuse ; sur le sien, si',
      !l16a.includes('Supprimer le message') && l16b.includes('Supprimer le message') && refus && refus.data && refus.data.ok === false && reste === 'là',
      JSON.stringify({ l16a, l16b, refus: refus && refus.data, reste }));
    await fermerMenu(pa);
    await ca.close();

    /* 14 */
    const { ctx: ce, p: pe, cdp: cdpe } = await telephone(A, 'Taylor', '#4C86E8', IOS, 'en');
    const r14 = await repondre(pe, cdpe, 'Je réponds au tout début', 'Reply');
    const e14 = await pe.evaluate(() => { const x = document.querySelector('#compo .cc-x'); const b = [...document.querySelectorAll('#fil .b-moi .b-bulle')].find(y => /20 h/.test(y.textContent));
      return { x: x && x.getAttribute('aria-label'), sup: b && b.querySelector('.b-cite') ? b.querySelector('.b-cite').textContent : null }; });
    dit('14. en anglais : « ' + (r14.lignes[0] || '') + ' », « ' + e14.x + ' », « ' + (e14.sup || '').replace(/^Benoît/, '') + ' »',
      r14.touche && r14.lignes[0] === 'Reply' && e14.x === 'Cancel reply' && /Message deleted/.test(e14.sup || ''), JSON.stringify({ r14, e14 }));
    await ce.close();

    dit('15. aucune erreur', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  } catch (e) {
    console.error(e); ko++;
  } finally {
    await nav.close();
    await m.arreter();
  }
  console.log(ko === 0 ? '\n  OK — tenir un message ouvre le menu, « Répondre » en tête ; un toucher ne fait rien ; la citation suit le message partout' : '\n  ' + ko + ' défaut(s)');
  process.exit(ko === 0 ? 0 : 1);
})();
