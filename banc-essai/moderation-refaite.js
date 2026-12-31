/* ====== BANC « LA MODÉRATION REFAITE » (v425) ======
   « Revoir totalement le mode modération… beaucoup plus beau, beaucoup mieux
     agencé… sur certaines choses importantes, comme supprimer un groupe,
     retirer une photo de profil… il faut une demande de confirmation… si on
     décide de retirer une photo de profil, il faut que la personne en
     question ait l'info comme quoi la modération a retiré sa photo de
     profil. Et aussi il faut avoir un onglet pour contacter la modération,
     pour pouvoir résoudre les problèmes et autres. »
   Un VRAI PostgreSQL, le vrai groupes/table.sql. Taylor modère ; Benoît
   signale la photo de Chloé. Deux téléphones :
     1. Taylor ouvre la Modération : en tête, « 1 à décider », et la carte de
        la photo, avec « Rien de mal » neutre et « Retirer la photo » ;
     2. « Retirer la photo » demande d'abord : la fenêtre le dit, et que la
        personne recevra un avis ; « Annuler » ne fait rien (le signalement
        attend toujours, la photo est là) ;
     3. confirmé : la carte s'en va, la photo est retirée sur le serveur ;
     4. chez Chloé : à l'ouverture, « Message de la modération » dit que sa
        photo a été retirée ; « Compris » le marque lu sur le serveur, et il
        ne revient pas à la lecture suivante ;
     5. Chloé, depuis les Groupes, « Contacter la modération » : elle écrit,
        envoie, et la page dit « Message envoyé » ;
     6. chez Taylor : « Messages reçus » montre son message, le résumé le
        compte, la pastille du bouclier aussi ;
     7. « Répondre » : la réponse part, la carte s'en va ;
     8. chez Chloé : la réponse arrive, dans un avis ;
     9. « Rien de mal » ne demande rien ;
    10. aucune erreur.
   Usage : node banc-essai/moderation-refaite.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const T_ = 'aaaaaaaa-0000-4000-8000-0000000000e1', B = 'bbbbbbbb-0000-4000-8000-0000000000e2', C = 'cccccccc-0000-4000-8000-0000000000e3';
const jpeg = (n) => 'data:image/jpeg;base64,' + '/9j/'.padEnd(n, 'A');
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + String(detail).slice(0, 360) + ')' : '')); if (!bon) ko++; };

(async () => {
  const m = await monter(8627, 5827);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, mail, nom, couleur] of [[T_, 'taylor@essai', 'Taylor', '#4C86E8'], [B, 'benoit@essai', 'Benoît', '#E8734C'], [C, 'chloe@essai', 'Chloé', '#7BC86B']]) {
      await m.compte(id, mail);
      await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: couleur });
      await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true });
    }
    await m.moderateur(T_); await m.ouvrir(true);
    const g = (await m.rpc(B, 'creer_groupe', { p_nom: 'Le club de Benoît', p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 5 })).data;
    const code = await m.sql(`select code from public.groupes where id = '${g.id}'`);
    await m.rpc(C, 'rejoindre_groupe', { p_groupe: g.id, p_code: code });
    await m.rpc(C, 'poser_photo', { p_photo: jpeg(4000) });
    await m.rpc(B, 'signaler', { p_message: null, p_cible: C, p_groupe: g.id, p_raison: 'inapproprie', p_details: 'photo choquante' });

    const attendre = (p, f, arg, ms) => p.waitForFunction(f, arg, { timeout: ms || 8000, polling: 50 }).then(() => true).catch(() => false);
    const telephone = async (moi, nom) => {
      const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
      await p.addInitScript(([moi, nom]) => {
        localStorage.setItem('bt_profile', JSON.stringify({ name: nom, color: '#4C86E8' }));
        localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1');
      }, [moi, nom]);
      await p.goto(m.url);
      await p.waitForFunction(() => { try { return state.screen === 'mode' && !!(grp.etat && grp.etat.participe === 'ok'); } catch (e) { return false; } }, null, { timeout: 25000 });
      return p;
    };
    const fenetre = (p) => p.evaluate(() => { const v = document.getElementById('modalVeil'); return v ? { titre: (v.querySelector('.modal-title') || {}).textContent || '', texte: v.textContent.replace(/\s+/g, ' ').trim() } : null; });

    /* 1 */
    const ta = await telephone(T_, 'Taylor');
    await ta.waitForTimeout(800);
    await ta.evaluate(() => { state.screen = 'groupes'; render(); });
    await ta.waitForTimeout(500);
    await ta.evaluate(() => ouvrirModeration());
    const carte = await attendre(ta, () => state.screen === 'moderation' && !!document.querySelector('#modListe .mod-carte'), null, 9000);
    await ta.waitForTimeout(700);
    const e1 = await ta.evaluate(() => {
      const t = [...document.querySelectorAll('#modResume .mod-tuile')].map(x => x.textContent.replace(/\s+/g, ' ').trim());
      const c = document.querySelector('#modListe .mod-carte');
      const b = c ? [...c.querySelectorAll('.mod-act button')].map(x => ({ t: x.textContent.trim(), calme: x.classList.contains('calme') })) : [];
      return { tuiles: t, boutons: b };
    });
    dit('1. la Modération : en tête « 1 À décider », la carte de la photo, « Rien de mal » neutre, « Retirer la photo »',
      carte && /^1\s*À décider$/.test(e1.tuiles[0] || '') && e1.boutons.some(x => x.t === 'Rien de mal' && x.calme) && e1.boutons.some(x => x.t === 'Retirer la photo'), JSON.stringify(e1));

    /* 2 */
    const toucher = (p, mot) => p.evaluate((mot) => { const b = [...document.querySelectorAll('#modListe .mod-carte .mod-act button')].find(x => x.textContent.trim() === mot); if (b) b.click(); return !!b; }, mot);
    await toucher(ta, 'Retirer la photo');
    await ta.waitForTimeout(400);
    const f2 = await fenetre(ta);
    await ta.evaluate(() => { const c = document.getElementById('modalCancel'); if (c) c.click(); });
    await ta.waitForTimeout(600);
    const attend2 = await m.sql(`select count(*) from public.signalements where traite_le is null`);
    const photo2 = await m.sql(`select (photo is not null)::text from public.profils where id = '${C}'`);
    dit('2. « Retirer la photo » demande d\'abord, dit l\'avis ; « Annuler » ne fait rien',
      !!f2 && /Retirer la photo de Chloé/.test(f2.titre) && /recevra un avis/.test(f2.texte) && attend2 === '1' && photo2 === 'true', JSON.stringify({ f2, attend2, photo2 }));

    /* 3 */
    await toucher(ta, 'Retirer la photo');
    await ta.waitForTimeout(400);
    await ta.evaluate(() => document.getElementById('modalOk').click());
    const parti3 = await attendre(ta, () => !document.querySelector('#modListe .mod-carte'), null, 6000);
    await ta.waitForTimeout(500);
    const photo3 = await m.sql(`select (photo is null)::text from public.profils where id = '${C}'`);
    const avis3 = await m.sql(`select string_agg(genre, ',') from public.avis_moderation where compte = '${C}'`);
    dit('3. confirmé : la carte s\'en va, la photo est retirée, Chloé a un avis « photo »', parti3 && photo3 === 'true' && avis3 === 'photo', JSON.stringify({ parti3, photo3, avis3 }));

    /* 4 */
    const ch = await telephone(C, 'Chloé');
    const vu4 = await attendre(ch, () => { const v = document.getElementById('modalVeil'); return !!v && /Message de la modération/.test(v.textContent); }, null, 9000);
    const f4 = await fenetre(ch);
    await ch.evaluate(() => { const b = document.getElementById('modalOk'); if (b) b.click(); });
    await ch.waitForTimeout(900);
    const lu4 = await m.sql(`select count(*) from public.avis_moderation where compte = '${C}' and lu_le is null`);
    await ch.evaluate(() => chargerEtatGroupes());
    await ch.waitForTimeout(1500);
    const revient4 = await ch.evaluate(() => !!document.getElementById('modalVeil'));
    dit('4. chez Chloé : « Message de la modération » dit la photo retirée ; « Compris » le marque lu, il ne revient pas',
      vu4 && /retiré ta photo de profil/.test((f4 || {}).texte || '') && lu4 === '0' && !revient4, JSON.stringify({ vu4, f4: f4 && f4.texte.slice(0, 160), lu4, revient4 }));

    /* 5 */
    await ch.evaluate(() => { state.screen = 'groupes'; render(); });
    await attendre(ch, () => !!document.getElementById('grpMes'), null, 6000);
    const lien5 = await ch.evaluate(() => { const b = [...document.querySelectorAll('.grp-lien')].find(x => x.textContent.trim() === 'Contacter la modération'); if (b) b.click(); return !!b; });
    await attendre(ch, () => !!document.getElementById('contactModoTexte'), null, 4000);
    await ch.waitForTimeout(500);
    await ch.evaluate(() => { const t = document.getElementById('contactModoTexte'); t.value = 'Pourquoi ma photo a-t-elle été retirée ?'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    await ch.evaluate(() => document.getElementById('contactModoEnvoi').click());
    const merci5 = await attendre(ch, () => /Message envoyé/.test((document.querySelector('#contactModoVeil .grp-merci') || {}).textContent || ''), null, 6000);
    const srv5 = await m.sql(`select count(*) from public.contacts_moderation where compte = '${C}' and traite_le is null`);
    dit('5. Chloé, depuis les Groupes, « Contacter la modération » : écrit, envoie, « Message envoyé »', lien5 && merci5 && srv5 === '1', JSON.stringify({ lien5, merci5, srv5 }));

    /* 6 */
    await ta.evaluate(() => chargerContacts());
    const recu6 = await attendre(ta, () => [...document.querySelectorAll('#modContacts .mod-contact')].some(c => /Pourquoi ma photo/.test(c.textContent) && /Chloé/.test(c.textContent)), null, 8000);
    await ta.waitForTimeout(500);
    const e6 = await ta.evaluate(() => ({ tuile: ([...document.querySelectorAll('#modResume .mod-tuile')][1] || {}).textContent.replace(/\s+/g, ' ').trim(), compte: aTraiter() }));
    dit('6. chez Taylor : « Messages reçus » montre le message, le résumé et la pastille le comptent', recu6 && /^1\s*Messages reçus$/.test(e6.tuile) && e6.compte === 1, JSON.stringify(e6));

    /* 7 */
    await ta.evaluate(() => { const b = [...document.querySelectorAll('#modContacts .mod-contact button')].find(x => x.textContent.trim() === 'Répondre'); if (b) b.click(); });
    await attendre(ta, () => !!document.getElementById('modReponseTexte'), null, 4000);
    await ta.waitForTimeout(500);
    await ta.evaluate(() => { const t = document.getElementById('modReponseTexte'); t.value = 'Elle ne respectait pas les règles de la communauté.'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    await ta.evaluate(() => document.getElementById('modReponseEnvoi').click());
    const parti7 = await attendre(ta, () => !document.querySelector('#modContacts .mod-contact'), null, 6000);
    const srv7 = await m.sql(`select count(*) from public.contacts_moderation where traite_le is null`);
    dit('7. « Répondre » : la réponse part, la carte s\'en va', parti7 && srv7 === '0', JSON.stringify({ parti7, srv7 }));

    /* 8 */
    await ch.evaluate(() => { try { fermerFeuilleGroupe('contactModoVeil'); } catch (e) {} });
    await ch.waitForTimeout(700);
    await ch.evaluate(() => chargerEtatGroupes());
    const vu8 = await attendre(ch, () => { const v = document.getElementById('modalVeil'); return !!v && /ne respectait pas les règles de la communauté/.test(v.textContent); }, null, 9000);
    dit('8. chez Chloé : la réponse arrive, dans un avis de la modération', vu8, JSON.stringify(await fenetre(ch)));

    /* 9 */
    await m.rpc(C, 'signaler', { p_message: null, p_cible: B, p_groupe: g.id, p_raison: 'spam', p_details: '' });
    await ta.evaluate(() => chargerModeration());
    await attendre(ta, () => !!document.querySelector('#modListe .mod-carte'), null, 8000);
    await ta.waitForTimeout(400);
    await toucher(ta, 'Rien de mal');
    await ta.waitForTimeout(500);
    const f9 = await fenetre(ta);
    const parti9 = await attendre(ta, () => !document.querySelector('#modListe .mod-carte'), null, 6000);
    dit('9. « Rien de mal » ne demande rien', !f9 && parti9, JSON.stringify({ f9, parti9 }));

    dit('10. aucune erreur dans les pages', !erreurs.length, erreurs.join(' | '));
  } catch (e) {
    dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false);
  } finally {
    await nav.close().catch(() => {});
    await m.arreter().catch(() => {});
  }
  console.log(ko ? '\n  ECHEC — ' + ko + ' point(s)' : '\n  OK — la modération décide après confirmation, la personne est prévenue, et l\'on peut écrire à la modération');
  process.exit(ko ? 1 : 0);
})();
