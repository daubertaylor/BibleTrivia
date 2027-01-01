/* ====== BANC « AIDE ET SUPPORT » (v435) ======
   « Que les gens, lorsqu'ils ont un problème sur leur compte, me contactent
     directement, pour qu'on puisse leur régler le problème… je voudrais
     récupérer mes flammes, ma partie que j'ai perdue, il y a eu un bug. »
   Un VRAI PostgreSQL, le vrai groupes/table.sql. Deux téléphones : Chloé, qui
   a perdu sa série, et Taylor, qui modère.
     1. la porte : dans les Réglages, dans Mon compte, au bas de Ta flamme ;
     2. « Aide et support » : six sujets, chacun avec sa page ;
     3. « J'ai perdu mes flammes » : « Envoyer » attend un nombre ou quelques
        mots ; 83, envoyé ; le serveur reçoit le sujet, le nombre et l'état
        de l'appareil, rien d'autre ;
     4. chez Taylor : la carte dit ce qui est annoncé, ce que montre son
        appareil, et la plus longue série que la sauvegarde prouve ;
     5. « Rendre ses flammes » : 83 est déjà écrit ; rendu, la carte s'en va ;
     6. chez Chloé : « Ta flamme est revenue : 83 jours d'affilée », la flamme
        est vivante DANS LE JEU, ses autres chiffres n'ont pas bougé ;
     7. sa demande, dans « Aide et support », dit ce qui a été fait ;
     8. sans compte : se connecter, ou un e-mail déjà préparé ; rien ne part ;
     9. un souci de groupe n'envoie rien de l'appareil ;
    10. aucune erreur.
   Usage : node banc-essai/support.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const T_ = 'aaaaaaaa-0000-4000-8000-0000000001e1', C = 'cccccccc-0000-4000-8000-0000000001e3';
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + String(detail).slice(0, 420) + ')' : '')); if (!bon) ko++; };
(async () => {
  const m = await monter(8641, 5841);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, mail, nom, couleur] of [[T_, 'taylor@essai', 'Taylor', '#4C86E8'], [C, 'chloe@essai', 'Chloé', '#7BC86B']]) {
      await m.compte(id, mail); await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: couleur }); await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true });
    }
    await m.moderateur(T_); await m.ouvrir(true);
    const attendre = (p, f, arg, ms) => p.waitForFunction(f, arg, { timeout: ms || 8000, polling: 50 }).then(() => true).catch(() => false);
    const telephone = async (moi, nom) => {
      const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
      const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
      await p.addInitScript(([moi, nom]) => { localStorage.setItem('bt_profile', JSON.stringify({ name: nom, color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
        localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1'); }, [moi, nom]);
      await p.goto(m.url);
      await p.waitForFunction(() => { try { return state.screen === 'mode' && !!(grp.etat && grp.etat.participe === 'ok'); } catch (e) { return false; } }, null, { timeout: 30000 });
      await p.waitForTimeout(500); return p;
    };
    const [ta, ch] = await Promise.all([telephone(T_, 'Taylor'), telephone(C, 'Chloé')]);
    /* La partie de Chloé : 83 jours jusqu'à il y a vingt jours, puis trois. */
    const avant = await ch.evaluate(async () => {
      const jours = []; for (let i = 102; i >= 20; i--) jours.push(dayKey(-i)); for (let i = 2; i >= 0; i--) jours.push(dayKey(-i));
      saveDaily({ last: dayKey(0), streak: 3, jours, geles: [], gels: 1, palier: 0, parties: 41 });
      saveProgress({ books: { 'Genèse': 12 }, totalCorrect: 140, bestStreak: 9, flawless: 1, ach: {} });
      for (let i = 0; i < 10 && compte.occupe; i++) await new Promise(r => setTimeout(r, 200));
      await synchroniser(); return { serie: loadDaily().streak, gels: loadDaily().gels };
    });
    const montee = await m.sql(`select donnees->'flamme'->>'streak' from public.sauvegardes where id = '${C}'`);

    /* 1 */
    const e1 = await ch.evaluate(async () => {
      const pause = ms => new Promise(r => setTimeout(r, ms)), r = {};
      openSettings(); await pause(500); r.reglages = !!document.querySelector('#settingsVeil #aideGo'); closeSettings(); await pause(600);
      ouvrirMonCompte(); await pause(500); r.compte = [...document.querySelectorAll('#compteVeil .grp-act-l')].some(b => b.textContent.trim() === 'Aide et support'); fermerFeuilleGroupe('compteVeil'); await pause(600);
      ouvrirFlamme(); await pause(600); const b = document.querySelector('#flammeVeil .flam-aide button'); r.flamme = !!b; if (b) b.click(); await pause(600); r.mene = !!document.getElementById('aideAvait'); fermerFeuilleGroupe('contactModoVeil'); await pause(500); closeFlamme(); await pause(600); return r;
    });
    dit('1. la porte : Réglages, Mon compte, Ta flamme (qui mène droit à la question)', e1.reglages && e1.compte && e1.flamme && e1.mene, JSON.stringify(e1));
    /* 2 */
    const e2 = await ch.evaluate(async () => {
      const pause = ms => new Promise(r => setTimeout(r, ms)); ouvrirAide(); await pause(700); const r = [];
      for (const b of [...document.querySelectorAll('#aideVeil .aide-sujets button')]) { b.click(); await pause(450); const v = document.getElementById('contactModoVeil');
        r.push([b.dataset.sujet, !!(v && v.querySelector('#contactModoTexte') && v.querySelector('.grp-aide').textContent.length > 20)]); fermerFeuilleGroupe('contactModoVeil'); await pause(450); }
      return r;
    });
    dit('2. six sujets, chacun avec sa page', e2.length === 6 && e2.every(x => x[1]), JSON.stringify(e2));
    /* 3 */
    const e3 = await ch.evaluate(async () => {
      const pause = ms => new Promise(r => setTimeout(r, ms)); ouvrirDemandeAide('flammes'); await pause(450);
      const b = document.getElementById('contactModoEnvoi'), a = document.getElementById('aideAvait'), r = { vide: b.disabled };
      const taper = (t) => { a.value = t; a.dispatchEvent(new Event('input', { bubbles: true })); };
      taper('abc'); r.lettres = b.disabled; taper('0'); r.zero = b.disabled; taper('83'); r.bon = !b.disabled; b.click(); return r;
    });
    const merci = await attendre(ch, () => /Message envoyé/.test((document.querySelector('#contactModoVeil .grp-merci') || {}).textContent || ''));
    const l3 = await m.sql(`select sujet || '|' || texte || '|' || (etat->>'avait') || '|' || (etat->>'serie') || '|' || (select string_agg(k, ',' order by k) from jsonb_object_keys(etat) k) from public.contacts_moderation where compte = '${C}'`);
    dit('3. « Envoyer » attend un nombre ; 83 : le sujet, le nombre et l\'état partent, rien d\'autre', avant.serie === 3 && montee === '3' && e3.vide && e3.lettres && e3.zero && e3.bon && merci && l3 === "flammes|J'avais 83 jours d'affilée.|83|3|appareil,avait,dec,jours,langue,sauve,serie,version", JSON.stringify({ avant, montee, e3, merci, l3 }));
    /* 4 */
    await ta.evaluate(() => { state.screen = 'groupes'; render(); }); await ta.waitForTimeout(400);
    await ta.evaluate(async () => { await chargerContacts(); ouvrirModeration(); });
    const carte = await attendre(ta, () => state.screen === 'moderation' && !!document.querySelector('#modContacts .mod-contact[data-sujet="flammes"]'));
    await ta.waitForTimeout(600);
    const e4 = await ta.evaluate(() => { const c = document.querySelector('#modContacts .mod-contact'), o = {}; c.querySelectorAll('.mod-etat dt').forEach(d => { o[d.textContent] = d.nextElementSibling.textContent; }); return { o, nom: c.querySelector('.mod-de b').textContent, b: [...c.querySelectorAll('.mod-act button')].map(x => x.textContent.trim()) }; });
    dit('4. chez Taylor : annoncée 83, appareil 3, sauvegarde 3, prouvée 83', carte && e4.nom === 'Chloé' && e4.o['Série annoncée'] === '83' && e4.o['Sur son appareil'] === '3' && e4.o['Dans sa sauvegarde'] === '3' && e4.o['Plus longue série prouvée'] === '83' && e4.b.join() === 'Rendre ses flammes,Répondre,Ranger', JSON.stringify(e4));
    /* 5 */
    await ta.evaluate(() => [...document.querySelectorAll('#modContacts .mod-act button')].find(b => b.textContent.trim() === 'Rendre ses flammes').click());
    await ta.waitForTimeout(500);
    const nb = await ta.evaluate(() => { const v = document.getElementById('modFlammesNb').value; document.getElementById('modFlammesEnvoi').click(); return v; });
    const partie = await attendre(ta, () => !document.querySelector('#modContacts .mod-contact'));
    const srv5 = await m.sql(`select (donnees->'flamme'->>'streak') || ' ' || (donnees->'progres'->'books'->>'Genèse') || ' ' || (donnees->'flamme'->>'parties') from public.sauvegardes where id = '${C}'`);
    dit('5. « Rendre ses flammes » : 83 est déjà écrit ; rendu, la carte s\'en va, le reste n\'a pas bougé', nb === '83' && partie && srv5 === '103 12 41', JSON.stringify({ nb, partie, srv5 }));
    /* 6 : la série rendue rejoint les 83 jours d'avant (83 + 17 rendus + 3) */
    await ch.evaluate(() => { try { fermerFeuillesOuvertes(); } catch (e) {} }); await ch.waitForTimeout(700);
    await ch.evaluate(() => verifierAvis());
    const vu6 = await attendre(ch, () => { const v = document.getElementById('modalVeil'); return !!v && /Ta flamme est revenue/.test(v.textContent); }, null, 9000);
    const e6 = await ch.evaluate(() => ({ titre: document.querySelector('#modalVeil .modal-title').textContent, mot: document.querySelector('#modalVeil .avis-l').textContent, serie: loadDaily().streak, vivante: flammeVivante(), gels: loadDaily().gels, genese: loadProgress().books['Genèse'], parties: loadDaily().parties }));
    dit('6. chez Chloé : « Ta flamme est revenue », vivante dans le jeu, rien d\'autre n\'a bougé', vu6 && e6.titre === 'Yada te répond' && /103 jours/.test(e6.mot) && e6.serie === 103 && e6.vivante && e6.gels === avant.gels && e6.genese === 12 && e6.parties === 41, JSON.stringify(e6));
    await ch.evaluate(() => document.getElementById('modalOk').click()); await ch.waitForTimeout(600);
    /* 7 */
    const e7 = await ch.evaluate(async () => { await chargerMesDemandes(); ouvrirAide(); await new Promise(r => setTimeout(r, 700)); const t = (document.getElementById('aideDemandes') || {}).textContent || ''; fermerFeuilleGroupe('aideVeil'); await new Promise(r => setTimeout(r, 500)); return t.replace(/\s+/g, ' ').trim(); });
    dit('7. sa demande dit ce qui a été fait', /J'avais 83 jours d'affilée\./.test(e7) && /Ta flamme est revenue : 103 jours/.test(e7), e7);
    /* 9 */
    await ch.evaluate(async () => { ouvrirDemandeAide('groupe'); await new Promise(r => setTimeout(r, 400)); const t = document.getElementById('contactModoTexte'); t.value = 'Un souci dans mon groupe'; t.dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('contactModoEnvoi').click(); });
    await attendre(ch, () => /Message envoyé/.test((document.querySelector('#contactModoVeil .grp-merci') || {}).textContent || ''));
    const l9 = await m.sql(`select sujet || ' ' || etat::text from public.contacts_moderation where compte = '${C}' order by id desc limit 1`);
    /* 8 */
    const e8 = await ch.evaluate(async () => { const pause = ms => new Promise(r => setTimeout(r, ms)); fermerFeuilleGroupe('contactModoVeil'); await pause(500); const s = compte.session; compte.session = null; ouvrirDemandeAide('partie'); await pause(500); const v = document.getElementById('contactModoVeil');
      const r = { boutons: [...v.querySelectorAll('.aide-carte button')].map(b => b.textContent.trim()), champ: !!v.querySelector('textarea'), lien: decodeURIComponent(lienCourrielAide('partie')) }; fermerFeuilleGroupe('contactModoVeil'); compte.session = s; return r; });
    dit('8. sans compte : se connecter, ou un e-mail déjà préparé', e8.boutons.join() === 'Se connecter,Écrire un e-mail' && !e8.champ && /^mailto:yadaquiz\.app@gmail\.com\?subject=Yada · Ma progression a disparu&body=/.test(e8.lien) && /Yada v\d+ · iPhone web · fr · série/.test(e8.lien), JSON.stringify(e8));
    dit('9. un souci de groupe n\'envoie rien de l\'appareil', l9 === 'groupe {}', l9);
    dit('10. aucune erreur', !erreurs.length, erreurs.join(' | '));
  } catch (e) { dit('le banc s\'est arrêté : ' + String(e && e.message).split('\n')[0], false); }
  finally { await nav.close().catch(() => {}); await m.arreter().catch(() => {}); }
  console.log(ko ? '\n  ECHEC — ' + ko + ' point(s)' : '\n  OK — un joueur demande de l\'aide, le support voit, règle et répond, la flamme revient dans le jeu');
  process.exit(ko ? 1 : 0);
})();
