/* ====== LES GROUPES, DE BOUT EN BOUT, À DEUX TÉLÉPHONES ======
   Pas un faux serveur qui imiterait les règles : un VRAI PostgreSQL, avec
   comptes/table.sql et groupes/table.sql tels qu'ils partiront chez Supabase
   (voir faux-serveur-groupes.js). Deux joueurs, deux téléphones, et tout ce
   qu'un joueur fait vraiment, au doigt :

     1. la barre est là pour tout le monde (v314) ; tant que les groupes
        sont fermés, l'écran des groupes dit qu'ils arrivent bientôt — sauf
        au modérateur ; ouverts, la barre est là dès le premier dessin ;
     2. l'onglet glisse de côté (vers la droite, puis retour à gauche) ;
     3. un nouveau venu passe les règles et les 13 ans, puis entre ;
     4. Taylor crée un groupe privé, le code d'invitation s'affiche ;
     5. Benoît entre avec ce code, écrit — et Taylor le reçoit EN DIRECT ;
     6. sur l'accueil, la pastille des non-lus compte le message ;
     7. un mot interdit est refusé, le message ne part pas, le texte revient ;
     8. Taylor lance une partie ; Benoît la rejoint depuis la discussion ;
        et chaque sortie — en pleine partie, par la flèche du salon, quand
        le salon ferme, sur une bulle périmée — ramène à la discussion ;
     9. Benoît signale un message ; le bouclier de Taylor porte une pastille,
        et l'onglet Groupes la compte ; Taylor masque le message depuis la
        modération, la pastille s'éteint, Benoît voit « Message masqué » ;
    10. Benoît bloque Taylor : ses messages disparaissent ;
    11. Benoît supprime son compte : il n'existe plus sur le serveur, et sa
        progression locale n'a pas bougé d'un octet ;
    12. aucune erreur dans la page, aucun texte français en anglais.

   Usage : node banc-essai/groupes.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1', B = 'bbbbbbbb-0000-4000-8000-0000000000b2';

let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + detail + ')' : '')); if (!bon) ko++; };

(async () => {
  const m = await monter(8252, 5438);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    await m.compte(A, 'taylor@essai'); await m.compte(B, 'benoit@essai');
    await m.rpc(A, 'poser_profil', { p_nom: 'Taylor', p_couleur: '#4C86E8' });
    await m.rpc(A, 'accepter_regles', { p_version: 1, p_age_ok: true });
    await m.moderateur(A);
    const attendre = (p, f, arg, ms) => p.waitForFunction(f, arg, { timeout: ms || 6000 }).then(() => true).catch(() => false);

    /* Un téléphone : un contexte à lui, son joueur, sa session rangée. */
    const telephone = async (moi, nom) => {
      const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
      const p = await ctx.newPage();
      p.on('pageerror', e => erreurs.push(nom + ' : ' + e.message));
      await p.addInitScript(([moi, nom]) => {
        if (!localStorage.getItem('bt_profile')) localStorage.setItem('bt_profile', JSON.stringify({ name: nom, color: '#4C86E8' }));
        localStorage.setItem('bt_fs_hint', '1');
        if (!sessionStorage.getItem('essai_sorti')) { localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1'); }
      }, [moi, nom]);
      await p.goto(m.url);
      await accueil(p);
      return p;
    };
    const accueil = (p) => p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 20000 });
    const barreVisible = (p) => p.evaluate(() => { const b = document.getElementById('barreBas'); return !!b && !b.classList.contains('cachee'); });

    /* ---- 1. la barre pour tout le monde ; fermés, l'écran le dit ---- */
    const pb = await telephone(B, 'Benoît');
    await pb.waitForTimeout(4200);
    dit('fermés : la barre est là chez Benoît aussi (pour tout le monde)', await barreVisible(pb));
    await pb.evaluate(() => allerOnglet('groupes'));
    dit('… et l\'écran des groupes lui dit qu\'ils arrivent bientôt', await attendre(pb, () => /bientôt/.test((document.querySelector('.groupes-ecran .grp-intro') || {}).textContent || ''), null, 8000));
    await pb.evaluate(() => allerOnglet('accueil'));
    await pb.waitForTimeout(700);
    const pa = await telephone(A, 'Taylor');
    dit('fermés : la barre chez Taylor, modérateur', await attendre(pa, () => { const b = document.getElementById('barreBas'); return !!b && !b.classList.contains('cachee'); }, null, 9000));
    await m.ouvrir(true);
    await pb.evaluate(() => sonderGroupes(true));
    await pb.reload(); await accueil(pb);
    dit('ouverts : chez Benoît, la barre est là dès le premier dessin', await barreVisible(pb));

    /* ---- 2. l'onglet glisse de côté ---- */
    await pb.evaluate(() => allerOnglet('groupes'));
    /* (v345) Une seule animation de changement d'écran (celle des pages) :
       les Groupes arrivent par la droite PAR-DESSUS l'accueil, qui reste
       posé dessous ; au retour, ils repartent vers la droite et découvrent
       l'accueil, déjà là. */
    dit('l\'onglet Groupes arrive par la droite, par-dessus l\'accueil', await pb.evaluate(() => !!document.querySelector('#app > .screen.groupes-ecran.pousse:not(.screen-exit)')
      && !!document.querySelector('#app > .screen.accueil.screen-exit.reste') && typeof passage !== 'undefined' && !!passage && passage.genre === 'pousse'));
    await pb.waitForTimeout(700);
    await pb.evaluate(() => allerOnglet('accueil'));
    dit('… et les Groupes repartent vers la droite, découvrant l\'accueil', await pb.evaluate(() => !!document.querySelector('#app > .screen.groupes-ecran.screen-exit.retire')
      && !!document.querySelector('#app > .screen.accueil:not(.screen-exit)') && typeof passage !== 'undefined' && !!passage && passage.genre === 'retour'));
    dit('avec la barre, les sept jours ont quitté l\'accueil', await pb.evaluate(() => !document.querySelector('.accueil .semaine') && !!document.querySelector('.parcours-card .pc-feu')));
    await pb.waitForTimeout(700);

    /* ---- 3. la première fois : le nom, les règles, les 13 ans ---- */
    await pb.evaluate(() => allerOnglet('groupes'));
    dit('Benoît voit les règles et les 13 ans', await attendre(pb, () => !!document.querySelector('.grp-bienvenue'), null, 8000));
    await pb.evaluate(() => document.querySelector('.grp-bienvenue .btn-primary').click());
    dit('… entrer sans confirmer est refusé', await attendre(pb, () => /confirmer/.test((document.getElementById('gbMot') || {}).textContent || '')));
    await pb.evaluate(() => document.querySelectorAll('.grp-bienvenue .switch').forEach(s => s.click()));
    await pb.evaluate(() => document.querySelector('.grp-bienvenue .btn-primary').click());
    dit('… puis il entre', await attendre(pb, () => !!document.getElementById('grpMes'), null, 8000));
    dit('… sous son nom, sur le serveur', (await m.sql("select nom from public.profils where id = '" + B + "'")) === 'Benoît');

    /* ---- 4. Taylor crée un groupe privé ---- */
    await pa.evaluate(() => allerOnglet('groupes'));
    await attendre(pa, () => !!document.getElementById('grpMes'), null, 8000);
    await pa.evaluate(() => ouvrirCreation());
    await pa.waitForTimeout(600);
    await pa.fill('#grpNom', 'Les amis du jeudi');
    await pa.evaluate(() => document.querySelector('#grpCreerVeil .btn-primary').click());
    dit('Taylor crée un groupe privé : le code d\'invitation s\'affiche', await attendre(pa, () => {
      const c = document.querySelector('#grpInfosVeil .gc-code'); return !!c && /^[A-Z0-9]{6}$/.test(c.textContent); }, null, 9000));
    const code = await pa.evaluate(() => document.querySelector('#grpInfosVeil .gc-code').textContent);
    const gid = await m.sql("select id from public.groupes where nom = 'Les amis du jeudi'");
    await pa.evaluate(() => fermerFeuilleGroupe('grpInfosVeil'));
    await pa.waitForTimeout(500);

    /* ---- 5. Benoît entre avec le code, écrit — Taylor le reçoit en direct ---- */
    await pb.evaluate(() => ouvrirCode());
    await pb.waitForTimeout(500);
    await pb.fill('#grpCode', code);
    dit('Benoît voit l\'aperçu du groupe avant d\'entrer', await attendre(pb, () => /jeudi/.test((document.getElementById('grpApercu') || {}).textContent || '')));
    await pb.evaluate(() => document.getElementById('grpCodeGo').click());
    dit('… entre, et la discussion s\'ouvre', await attendre(pb, () => state.screen === 'groupe' && !!document.getElementById('compoTexte'), null, 9000));
    await pb.fill('#compoTexte', 'Bonjour à tous !');
    await pb.evaluate(() => envoyerMessageGroupe());
    dit('Taylor reçoit le message EN DIRECT', await attendre(pa, () => [...document.querySelectorAll('.b-eux .b-bulle')].some(b => /Bonjour à tous/.test(b.textContent)), null, 8000));
    dit('… avec le nom de Benoît au-dessus', await pa.evaluate(() => [...document.querySelectorAll('.b-eux .b-nom')].some(n => /Benoît/.test(n.textContent))));

    /* ---- 6. sur l'accueil, la pastille compte les non-lus ---- */
    await pa.evaluate(() => retourGroupes());
    await pa.waitForTimeout(500);
    await pa.evaluate(() => allerOnglet('accueil'));
    await pb.waitForTimeout(1100);
    await pb.fill('#compoTexte', 'Tu es là ?');
    await pb.evaluate(() => envoyerMessageGroupe());
    dit('sur l\'accueil de Taylor, la pastille compte le message', await attendre(pa, () => {
      const p = document.querySelector('#barreBas .bb-pastille'); return !!p && !p.hidden && +p.textContent >= 1; }, null, 8000));
    /* Et au lancement suivant, sans rien ouvrir : la liste se lit dès qu'on
       participe, c'est elle qui donne les non-lus. */
    await pa.reload(); await accueil(pa);
    dit('… et la retrouve au lancement suivant', await attendre(pa, () => {
      const p = document.querySelector('#barreBas .bb-pastille'); return !!p && !p.hidden && +p.textContent >= 1; }, null, 9000));

    /* ---- 7. un mot interdit ne part pas, et le texte revient ---- */
    await pb.waitForTimeout(1100);
    await pb.fill('#compoTexte', 'espèce de connard');
    await pb.evaluate(() => envoyerMessageGroupe());
    dit('un mot interdit est refusé : le texte revient dans le champ', await attendre(pb, () => document.getElementById('compoTexte').value === 'espèce de connard'));
    dit('… et rien n\'est arrivé sur le serveur', (await m.sql("select count(*) from public.messages where texte like '%connard%'")) === '0');
    await pb.evaluate(() => { const t = document.getElementById('compoTexte'); t.value = ''; surSaisie(t); });

    /* ---- 8. jouer ensemble : Taylor lance, Benoît rejoint depuis la discussion ---- */
    await pa.evaluate((id) => ouvrirGroupe(id), gid);
    await attendre(pa, () => state.screen === 'groupe' && !!document.querySelector('.compo-jeu'), null, 8000);
    await pa.waitForTimeout(1100);
    await pa.evaluate(() => document.querySelector('.compo-jeu').click());
    /* (v365) Le salon s'ouvre DANS la discussion : sa carte, entre l'en-tête et le fil. */
    dit('Taylor lance une partie : son salon s\'ouvre dans la discussion', await attendre(pa, () => state.screen === 'groupe' && !!document.querySelector('.grp-partie[data-phase="room"]'), null, 10000));
    const salon = await pa.evaluate(() => net.code);
    dit('Benoît voit l\'invitation dans la discussion', await attendre(pb, () => !!document.querySelector('.b-partie .grp-pill'), null, 8000));
    await pb.evaluate(() => document.querySelector('.b-partie .grp-pill').click());
    dit('… la touche, et entre dans le salon de Taylor, sans quitter la discussion', await attendre(pb, (c) => state.screen === 'groupe' && !!document.querySelector('.grp-partie[data-phase="room"]') && net.code === c, salon, 10000));
    dit('… où Taylor le voit arriver', await attendre(pa, () => net.oppPresent === true, null, 10000));

    /* ---- 8b. quitter ramène au groupe, jamais à l'accueil ----
       « Lorsque je quitte, ça me renvoie directement au menu, au lieu de me
       renvoyer dans les messages de groupe. » Chaque sortie, au doigt : en
       pleine partie, depuis le salon, quand celui qui a ouvert le salon s'en
       va, et sur une bulle dont la partie est finie. */
    const auGroupe = (p) => attendre(p, (g) => state.screen === 'groupe' && grp.courant === g && !!document.getElementById('fil'), gid, 7000);
    const toast = (p, re) => attendre(p, (src) => { const t = document.querySelector('.mini-toast.show'); return !!t && new RegExp(src).test(t.textContent); }, re.source, 7000);
    const fleche = (p, quoi) => p.evaluate((q) => document.querySelector('.app-header [onclick*="' + q + '"]').click(), quoi);
    await pa.waitForTimeout(400);
    await pa.evaluate(() => hostStart());
    dit('Taylor lance la partie : les deux téléphones jouent', (await attendre(pa, () => state.screen === 'online-play', null, 6000))
      && (await attendre(pb, () => state.screen === 'online-play', null, 8000)));
    await pa.waitForTimeout(800);
    await fleche(pa, 'quitDuel');
    await pa.waitForTimeout(450);
    await pa.evaluate(() => document.getElementById('modalOk').click());
    dit('Taylor quitte en pleine partie : retour dans la discussion du groupe', await auGroupe(pa));
    dit('… pas sur l\'accueil, ni sur l\'écran En ligne', await pa.evaluate(() => !document.querySelector('#app > .screen.accueil:not(.screen-exit), #app > .screen.online-ecran:not(.screen-exit)')));
    await attendre(pb, () => net.oppGone === true, null, 8000);
    await pb.waitForTimeout(500);
    await fleche(pb, 'quitDuel');
    dit('Benoît, resté seul, quitte à son tour : retour dans la discussion', await auGroupe(pb));

    /* La partie précédente est fermée (Taylor a quitté) : une autre peut
       partir — une fois passées les cinq secondes entre deux lancements. */
    dit('la partie quittée est close : sa bulle dit « Partie terminée », sans bouton', await attendre(pb, (c) => {
      const b = [...document.querySelectorAll('.b-partie')].find(x => /Partie terminée/.test(x.textContent));
      return !!b && !b.querySelector('.grp-pill'); }, null, 8000));
    await m.sql("update public.messages set cree_le = cree_le - interval '10 seconds' where genre = 'partie'");
    await pa.evaluate(() => { net.partieLancee = 0; });
    await pa.waitForTimeout(1200);
    await pa.evaluate(() => document.querySelector('.compo-jeu').click());
    await attendre(pa, () => state.screen === 'groupe' && !!document.querySelector('.grp-partie[data-phase="room"]'), null, 10000);
    const salon2 = await pa.evaluate(() => net.code);
    await attendre(pb, (c) => [...document.querySelectorAll('.b-partie .grp-pill')].some(b => b.getAttribute('onclick').indexOf(c) >= 0), salon2, 8000);
    await pb.evaluate((c) => [...document.querySelectorAll('.b-partie .grp-pill')].find(b => b.getAttribute('onclick').indexOf(c) >= 0).click(), salon2);
    await attendre(pa, () => net.oppPresent === true, null, 10000);
    await pa.waitForTimeout(600);
    await pa.evaluate(() => document.querySelector('.grp-partie .gp-quitter').click());   // (v365) la croix du salon
    /* (v379) Benoît l'a rejoint : la croix demande d'abord « Fermer la
       partie ? » (voir FERMER UNE PARTIE QUI N'A PAS COMMENCÉ). */
    await attendre(pa, () => !!document.getElementById('modalOk'), null, 3000);
    await pa.waitForTimeout(450);
    await pa.evaluate(() => document.getElementById('modalOk').click());
    dit('Taylor quitte son salon par la croix de sa carte : il reste dans la discussion', await auGroupe(pa));
    dit('Benoît, dans le salon fermé : retour dans la discussion', await auGroupe(pb));
    dit('… avec le mot qui l\'explique — (v379) qui l\'a fermée', await toast(pb, /Taylor a fermé la partie/));

    /* (v424) « Pas de "partie annulée" si la partie n'a jamais été lancée » :
       l'invitation d'une partie qui n'a pas commencé part du fil. */
    dit('… et son invitation part du fil (jamais commencée : pas de « Partie annulée », v424)', await attendre(pb, (c) => {
      return ![...document.querySelectorAll('.b-partie')].some(b => /annulée/.test(b.textContent) || [...b.querySelectorAll('.grp-pill')].some(x => (x.getAttribute('onclick') || '').indexOf(c) >= 0)); }, salon2, 8000));
    /* Un salon fermé SANS que la bulle le sache (le téléphone de l'hôte s'est
       éteint en pleine partie) : la bulle propose encore de rejoindre, et le
       salon vide ramène à la discussion avec le mot qui l'explique. */
    /* (v425) Depuis la v424, l'invitation d'un salon fermé sans avoir commencé
       est supprimée (son code part avec) : on la remet telle que le
       téléphone de l'hôte l'aurait laissée en s'éteignant. */
    await m.sql(`update public.messages set supprime_le = null, donnees = jsonb_build_object('code', '${salon2}') where genre = 'partie' and supprime_le is not null`);
    await m.sql("update public.messages set donnees = donnees - 'fermee' where genre = 'partie'");
    await attendre(pb, (c) => [...document.querySelectorAll('.b-partie .grp-pill')].some(b => b.getAttribute('onclick').indexOf(c) >= 0), salon2, 8000);
    await pb.waitForTimeout(2400);
    await pb.evaluate((c) => [...document.querySelectorAll('.b-partie .grp-pill')].find(b => b.getAttribute('onclick').indexOf(c) >= 0).click(), salon2);
    dit('une bulle dont la partie est finie ouvre le salon dans la discussion…', await attendre(pb, () => state.screen === 'groupe' && typeof ecranEnLigne === 'function' && ecranEnLigne() === 'online-room', null, 4000));
    dit('… puis ramène à la discussion, sans laisser sur l\'écran En ligne', await attendre(pb, (g) => state.screen === 'groupe' && grp.courant === g, gid, 8000));
    dit('… avec « Cette partie n\'est plus ouverte. »', await toast(pb, /plus ouverte/));

    /* En ligne ouvert depuis l'accueil oublie le groupe : la flèche du salon
       ramène à l'écran En ligne, comme toujours. */
    await pa.evaluate((g) => { net.depuisGroupe = g; state.screen = 'mode'; render(); openOnline(); }, gid);
    await pa.waitForTimeout(700);
    await pa.evaluate(() => createRoomFlow());
    await attendre(pa, () => state.screen === 'online-room', null, 8000);
    await pa.waitForTimeout(600);
    await fleche(pa, 'leaveRoomToOnline');
    dit('depuis l\'accueil, le salon ramène à l\'écran En ligne, comme avant', await attendre(pa, () => state.screen === 'online', null, 5000));
    await pa.evaluate(() => leaveOnline());
    dit('… et En ligne ramène à l\'accueil', await attendre(pa, () => state.screen === 'mode', null, 5000));
    await pa.waitForTimeout(500);

    /* ---- 9. signaler, masquer depuis la modération ---- */
    await m.sql("update public.messages set cree_le = cree_le - interval '3 seconds'");
    await m.rpc(A, 'envoyer_message', { p_groupe: (await m.sql("select id from public.groupes where nom = 'Les amis du jeudi'")), p_texte: 'un message à signaler', p_genre: 'texte', p_donnees: null });
    await pb.evaluate((id) => ouvrirGroupe(id), await m.sql("select id from public.groupes where nom = 'Les amis du jeudi'"));
    dit('Benoît voit le message de Taylor', await attendre(pb, () => [...document.querySelectorAll('.b-eux .b-bulle')].some(b => /signaler/.test(b.textContent)), null, 8000));
    /* (v332) Le menu d'un message est à l'appui long (toucher prépare une réponse). */
    await pb.evaluate(() => { const b = [...document.querySelectorAll('.b-eux .b-bulle')].find(x => /signaler/.test(x.textContent)); actionsMessage(b.getAttribute('data-m')); });
    await pb.waitForTimeout(500);
    await pb.evaluate(() => { const l = [...document.querySelectorAll('#grpActionsVeil .grp-act-l')].find(x => /Signaler/.test(x.textContent)); l.click(); });
    await pb.waitForTimeout(700);
    /* ===== CHOISIR, PRÉCISER, ENVOYER (v319) =====
       « Il n'y a pas la possibilité de mettre quelque chose de spécifique et
       d'envoyer le signalement. » Une raison ne part plus seule : elle se
       coche ; le détail écrit part avec elle, par le bouton « Envoyer ». */
    const avant9 = await pb.evaluate(() => ({ envoi: !!document.getElementById('grpSignalerEnvoi'), off: !!(document.getElementById('grpSignalerEnvoi') || {}).disabled }));
    await pb.evaluate(() => document.querySelector('#grpSignalerVeil .grp-raison[data-k="harcelement"]').click());
    await pb.waitForTimeout(400);
    const coche9 = await pb.evaluate(() => ({ merci: !!document.querySelector('#grpSignalerVeil .grp-merci'), choisie: (document.querySelector('#grpSignalerVeil .grp-raison.choisie') || {}).dataset,
      on: !(document.getElementById('grpSignalerEnvoi') || { disabled: true }).disabled }));
    dit('Signaler : « Envoyer » attend une raison ; toucher une raison la coche sans rien envoyer', avant9.envoi && avant9.off && !coche9.merci && coche9.on && coche9.choisie && coche9.choisie.k === 'harcelement',
      JSON.stringify({ avant: avant9, apres: { merci: coche9.merci, choisie: coche9.choisie && coche9.choisie.k, actif: coche9.on } }));
    await pb.locator('#grpPrecision').fill('Il se moque de Chloé depuis hier.');
    await pb.evaluate(() => document.getElementById('grpSignalerEnvoi').click());
    dit('le signalement est remercié', await attendre(pb, () => !!document.querySelector('#grpSignalerVeil .grp-merci')));
    const detail9 = await m.sql("select raison || ' | ' || details from public.signalements order by id desc limit 1");
    dit('… et le serveur a reçu la raison ET le détail écrit', detail9 === 'harcelement | Il se moque de Chloé depuis hier.', detail9);
    /* Le signalement arrive jusqu'au modérateur : Taylor revient sur
       l'accueil, puis entre dans les groupes comme un joueur le ferait. */
    await pa.evaluate(() => { state.screen = 'mode'; render(); allerOnglet('groupes'); });
    dit('le bouclier de Taylor porte la pastille « 1 »', await attendre(pa, () => { const p = document.querySelector('.grp-modo .bb-pastille'); return !!p && !p.hidden && p.textContent === '1'; }));
    /* Entière : hors du rond de verre (qui découpe ce qu'il contient), et
       dans l'en-tête, qui découpe aussi. */
    dit('… entière, hors du rond de verre et dans l\'en-tête', await pa.evaluate(() => {
      const e = document.querySelector('.grp-modo .bb-pastille'), p = e.getBoundingClientRect();
      const h = document.querySelector('.grp-entete').getBoundingClientRect();
      return !document.querySelector('.grp-modo .icon-btn').contains(e)
        && p.top >= h.top && p.left >= h.left && p.right <= h.right && p.bottom <= h.bottom;
    }));
    dit('… et l\'onglet Groupes la compte', await pa.evaluate(() => { const p = document.querySelector('#barreBas .bb-pastille'); return !!p && !p.hidden && +p.textContent >= 1; }));
    await pa.evaluate(() => ouvrirModeration());
    dit('Taylor le voit dans la modération', await attendre(pa, () => !!document.querySelector('.mod-carte')));
    await pa.evaluate(() => { const b = [...document.querySelectorAll('.mod-carte .grp-pill')].find(x => /Masquer/.test(x.textContent)); b.click(); });
    /* (v425) « Il faut une demande de confirmation » : masquer demande
       d'abord, et la carte reste tant qu'on n'a pas confirmé. */
    dit('… « Masquer » demande d\'abord une confirmation', await attendre(pa, () => { const t = document.querySelector('#modalVeil .modal-card'); return !!t && /Masquer ce message/.test(t.textContent) && !!document.querySelector('.mod-carte'); }));
    await pa.evaluate(() => document.getElementById('modalOk').click());
    dit('… le masque, et la file se vide', await attendre(pa, () => !document.querySelector('.mod-carte')));
    await pa.evaluate(() => retourGroupes());
    dit('… et la pastille du bouclier s\'éteint', await attendre(pa, () => { const p = document.querySelector('.grp-modo .bb-pastille'); return !!p && p.hidden; }));
    dit('Benoît voit « Message masqué » en direct', await attendre(pb, () => [...document.querySelectorAll('.b-vide')].some(b => /masqué/.test(b.textContent)), null, 8000));

    /* ---- 10. bloquer ---- */
    await pb.evaluate(() => { const b = [...document.querySelectorAll('.b-eux .b-bulle')][0]; actionsMessage(b.getAttribute('data-m')); });
    await pb.waitForTimeout(500);
    await pb.evaluate(() => { const l = [...document.querySelectorAll('#grpActionsVeil .grp-act-l')].find(x => /Bloquer/.test(x.textContent)); l.click(); });
    await pb.waitForTimeout(500);
    await pb.evaluate(() => document.getElementById('modalOk').click());
    dit('Benoît bloque Taylor : plus aucune bulle de Taylor', await attendre(pb, () => !document.querySelector('.b-eux')));

    /* ---- 11. supprimer son compte ----
       La progression, c'est tout ce qui commence par bt_ — sauf ce que le jeu
       retient DU COMPTE : la sonde des groupes, la mémoire des discussions et ce qu'il sait des photos du
       serveur (bt_photos_srv…), qu'il oublie justement en sortant du compte. */
    const progression = () => pb.evaluate(() => JSON.stringify(Object.keys(localStorage)
      .filter(k => /^bt_/.test(k) && !/^bt_(groupes_sonde|groupes_memoire|photos_srv)/.test(k)).sort().map(k => [k, localStorage.getItem(k)])));
    const avant = await progression();
    await pb.evaluate(() => { state.screen = 'mode'; render(); openProfile(); });
    await pb.waitForTimeout(900);
    /* Connecté, la carte du compte est une ligne : « Mon compte » s'ouvre au
       doigt, et « Supprimer mon compte » y attend (v312). */
    await pb.evaluate(() => document.getElementById('compteCarte').click());
    dit('le profil propose « Supprimer mon compte »', await attendre(pb, () => !!document.querySelector('#compteVeil .compte-supprimer')));
    await pb.evaluate(() => document.querySelector('#compteVeil .compte-supprimer').click());
    await pb.waitForTimeout(400);
    await pb.evaluate(() => { sessionStorage.setItem('essai_sorti', '1'); document.getElementById('modalOk').click(); });
    dit('le compte n\'existe plus sur le serveur', await (async () => { for (let i = 0; i < 30; i++) { if ((await m.sql("select count(*) from auth.users where id = '" + B + "'")) === '0') return true; await pb.waitForTimeout(200); } return false; })());
    dit('… ses messages non plus', (await m.sql("select count(*) from public.messages where auteur = '" + B + "'")) === '0');
    const apres = await progression();
    dit('la progression sur le téléphone n\'a pas bougé', avant === apres);
    dit('le jeu le dit au joueur', await attendre(pb, () => /supprimé/.test((document.querySelector('.compte-mot') || {}).textContent || '')));

    /* ---- 12. en anglais, plus un mot de français ---- */
    await pa.evaluate(() => { LANGUE = 'en'; state.screen = 'groupes'; render(); ouvrirGroupes(); majBarre(); });
    await pa.waitForTimeout(1200);
    const francais = await pa.evaluate(() => {
      const t = document.body.innerText;
      return ['Groupes', 'Mes groupes', 'Découvrir', 'Créer un groupe', 'Rechercher', 'Accueil', 'membres'].filter(m => t.includes(m));
    });
    dit('en anglais, l\'écran des groupes ne garde aucun mot français', !francais.length, francais.join(', '));
  } catch (e) { console.log('  KO  le banc s\'est arrêté : ' + (e && e.message)); ko++; }
  dit('aucune erreur dans les pages', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  await nav.close();
  await m.arreter();
  console.log(ko ? '\n  ECHEC — ' + ko + ' point(s)' : '\n  OK — les groupes tiennent de bout en bout');
  process.exit(ko ? 1 : 0);
})();