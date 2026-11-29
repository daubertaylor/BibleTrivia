/* ====== (v386) LES JOUEURS BLOQUÉS : LES VOIR, LES DÉBLOQUER ======
   « Les joueurs qui bloquent quelqu'un doivent pouvoir avoir la possibilité
     de le débloquer en allant sur son profil, mais aussi de vérifier les
     joueurs bloqués de manière générale sur leur compte à eux. »
   Sur un VRAI PostgreSQL (faux-serveur-groupes.js : groupes/table.sql tel
   qu'il part chez Supabase, ses règles d'accès comprises). Trois joueurs :
   Taylor, Benoît (le téléphone), Chloé. Au doigt, chez Benoît :

     1. les Réglages ont la rangée « Joueurs bloqués » (« Personne ») ; la
        page dit qu'il n'a bloqué personne ;
     2. le profil de Taylor propose « Bloquer » ; bloqué, ses bulles partent,
        le serveur a la ligne, et son profil propose « Débloquer » ;
     3. Benoît bloque aussi Chloé, qui quitte ensuite le groupe : le serveur
        ne montre plus son profil à Benoît ;
     4. le jeu relancé, la rangée compte « 2 joueurs » dès son premier
        dessin, et la page s'ouvre PLEINE (pas de rond qui tourne) : Taylor
        et Chloé — le nom de Chloé vient de la mémoire du compte ;
     5. « Débloquer » Taylor depuis la liste : la fenêtre le demande, le
        serveur n'a plus la ligne, la liste et la rangée suivent ;
     6. dans la discussion, les messages de Taylor sont revenus ;
     7. depuis le profil : bloquer puis débloquer Taylor — le profil se
        redessine avec « Bloquer » ;
     8. « Mon compte » mène aussi à la liste ;
     9. en anglais et en espagnol, aucun mot français ;
    10. déconnecté, plus de rangée, et la mémoire des blocages est effacée ;
    11. aucune bordure de couleur, aucune erreur dans la page.

   Usage : node banc-essai/bloques.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1', B = 'bbbbbbbb-0000-4000-8000-0000000000b2', C = 'cccccccc-0000-4000-8000-0000000000c3';

let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + detail + ')' : '')); if (!bon) ko++; };

(async () => {
  const m = await monter(8591, 5791);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, nom, couleur] of [[A, 'Taylor', '#4C86E8'], [B, 'Benoît', '#E8714C'], [C, 'Chloé', '#2FA37A']]) {
      await m.compte(id, nom.toLowerCase() + '@essai');
      await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: couleur });
      await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true });
    }
    await m.ouvrir(true);
    const g = await m.rpc(A, 'creer_groupe', { p_nom: 'Les amis du jeudi', p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 2 });
    const gid = g.data && g.data.id;
    dit('le groupe existe sur le serveur', !!gid, JSON.stringify(g).slice(0, 120));
    await m.rpc(B, 'rejoindre_groupe', { p_groupe: gid, p_code: g.data.code });
    await m.rpc(C, 'rejoindre_groupe', { p_groupe: gid, p_code: g.data.code });
    await m.rpc(A, 'envoyer_message', { p_groupe: gid, p_texte: 'Bonjour de Taylor', p_genre: 'texte', p_donnees: {} });
    await m.rpc(C, 'envoyer_message', { p_groupe: gid, p_texte: 'Bonjour de Chloé', p_genre: 'texte', p_donnees: {} });
    const lignes = async () => (await m.sql("select bloque from public.blocages where par = '" + B + "' order by bloque")).split('\n').filter(Boolean);

    const attendre = (p, f, arg, ms) => p.waitForFunction(f, arg, { timeout: ms || 6000 }).then(() => true).catch(() => false);
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => erreurs.push(e.message));
    await p.addInitScript(([moi, nom]) => {
      if (!localStorage.getItem('bt_profile')) localStorage.setItem('bt_profile', JSON.stringify({ name: nom, color: '#E8714C' }));
      localStorage.setItem('bt_fs_hint', '1');
      if (!sessionStorage.getItem('essai_sorti')) { localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1'); }
    }, [B, 'Benoît']);
    const demarrer = async () => {
      await p.goto(m.url);
      await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 20000 });
      await p.evaluate(() => sonderGroupes(true));
      return attendre(p, () => participeGroupes() && !!grp.bloquesListe, null, 12000);
    };
    dit('Benoît participe, et la liste de ses blocages est lue', await demarrer());

    /* ---- 1. les Réglages : la rangée, et la page vide ---- */
    await p.evaluate(() => openSettings());
    await p.waitForTimeout(700);
    dit('les Réglages ont la rangée « Joueurs bloqués » (« Personne »)', await p.evaluate(() => {
      const r = document.getElementById('bloquesGo'); return !!r && /Joueurs bloqués/.test(r.textContent) && /Personne/.test(r.textContent); }));
    await p.evaluate(() => document.getElementById('bloquesGo').click());
    dit('… la page dit qu\'il n\'a bloqué personne', await attendre(p, () => /bloqué personne/.test((document.getElementById('grpBloques') || {}).textContent || '')));
    await p.evaluate(() => fermerFeuilleGroupe('bloquesVeil'));
    await p.waitForTimeout(500);
    await p.evaluate(() => closeSettings());
    await p.waitForTimeout(600);

    /* ---- 2. bloquer Taylor depuis son profil ---- */
    await p.evaluate(() => allerOnglet('groupes'));
    await attendre(p, () => !!document.getElementById('grpMes'), null, 8000);
    await p.evaluate((gid) => ouvrirGroupe(gid), gid);
    dit('la discussion montre Taylor et Chloé', await attendre(p, () => {
      const t = [...document.querySelectorAll('.b-eux .b-bulle')].map(b => b.textContent).join('|');
      return /Bonjour de Taylor/.test(t) && /Bonjour de Chloé/.test(t); }, null, 9000));
    await p.waitForTimeout(500);
    const actions = () => p.evaluate(() => [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].map(l => l.textContent.trim()));
    await p.evaluate((A) => ouvrirMembre(A), A);
    await p.waitForTimeout(600);
    let l = await actions();
    dit('le profil de Taylor propose « Bloquer », pas « Débloquer »', l.includes('Bloquer') && !l.includes('Débloquer'), l.join(', '));
    await p.evaluate(() => { [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].find(x => x.textContent.trim() === 'Bloquer').click(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('modalOk').click());
    dit('bloqué : plus aucune bulle de Taylor', await attendre(p, () => ![...document.querySelectorAll('.b-eux .b-bulle')].some(b => /Taylor/.test(b.textContent))));
    dit('… et le serveur a la ligne', JSON.stringify(await lignes()) === JSON.stringify([A]));
    await p.waitForTimeout(500);
    await p.evaluate((A) => ouvrirMembre(A), A);
    await p.waitForTimeout(600);
    l = await actions();
    dit('son profil propose maintenant « Débloquer »', l.includes('Débloquer') && !l.includes('Bloquer'), l.join(', '));
    await p.evaluate(() => fermerFeuilleGroupe('grpMembreVeil'));
    await p.waitForTimeout(500);

    /* ---- 3. Chloé, bloquée puis partie ---- */
    await p.evaluate((C) => ouvrirMembre(C), C);
    await p.waitForTimeout(600);
    await p.evaluate(() => { [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].find(x => x.textContent.trim() === 'Bloquer').click(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('modalOk').click());
    await attendre(p, () => grp.bloques.size === 2);
    dit('Chloé bloquée aussi : deux lignes sur le serveur', (await lignes()).length === 2);
    await m.rpc(C, 'quitter_groupe', { p_groupe: gid });
    const vuParB = await m.sql("begin; set local role authenticated; set local essai.moi = '" + B + "'; select count(*) from public.profils where id = '" + C + "'; commit;");
    dit('Chloé partie, le serveur ne montre plus son profil à Benoît', /^0$/m.test(vuParB), vuParB.replace(/\n/g, ' '));
    await p.waitForTimeout(900);   // la mémoire s'écrit (IndexedDB)

    /* ---- 4. relancé : la rangée compte juste, la page s'ouvre pleine ---- */
    dit('relancé, le jeu relit ses blocages', await demarrer());
    /* Le serveur ne la montre plus ; ce téléphone peut encore l'avoir dans la
       mémoire des groupes (il l'a croisée). On l'en retire : son nom doit
       alors venir de ce que le compte a retenu en la bloquant. */
    dit('… sans son profil, son nom reste celui retenu en la bloquant', await p.evaluate((C) => {
      delete grp.profils[C]; return nomBloque(C) === 'Chloé' && (grp.nomsBloques[C] || {}).nom === 'Chloé'; }, C));
    await p.evaluate(() => openSettings());
    dit('la rangée dit « 2 joueurs » dès son premier dessin', await p.evaluate(() => /2 joueurs/.test((document.getElementById('bloquesGo') || {}).textContent || '')));
    await p.waitForTimeout(600);
    const plein = await p.evaluate(() => { document.getElementById('bloquesGo').click();
      const z = document.getElementById('grpBloques');
      return { lignes: z ? z.querySelectorAll('.blq-ligne').length : -1, rond: !!(z && z.querySelector('.spinner')),
               noms: z ? [...z.querySelectorAll('.blq-ligne b')].map(b => b.textContent) : [] }; });
    dit('la page s\'ouvre pleine : deux joueurs, pas de rond qui tourne', plein.lignes === 2 && !plein.rond, JSON.stringify(plein));
    dit('… Taylor et Chloé, le nom de Chloé gardé par le compte', plein.noms.includes('Taylor') && plein.noms.includes('Chloé'), plein.noms.join(', '));
    dit('… chacun avec « Depuis le … » et « Débloquer »', await p.evaluate(() => [...document.querySelectorAll('#grpBloques .blq-ligne')].every(x =>
      /Depuis le/.test(x.textContent) && /Débloquer/.test((x.querySelector('.grp-pill') || {}).textContent || ''))));
    await p.waitForTimeout(700);

    /* ---- 5. débloquer Taylor depuis la liste ---- */
    await p.evaluate((A) => document.querySelector('#grpBloques .blq-ligne[data-qui="' + A + '"] .grp-pill').click(), A);
    dit('la fenêtre demande « Débloquer Taylor ? »', await attendre(p, () => /Débloquer Taylor/.test((document.querySelector('.modal') || document.body).textContent)));
    await p.evaluate(() => document.getElementById('modalOk').click());
    dit('le serveur n\'a plus que Chloé', await (async () => { for (let i = 0; i < 30; i++) { if (JSON.stringify(await lignes()) === JSON.stringify([C])) return true; await p.waitForTimeout(150); } return false; })());
    dit('la liste ne montre plus que Chloé', await attendre(p, () => { const n = [...document.querySelectorAll('#grpBloques .blq-ligne b')].map(b => b.textContent); return n.length === 1 && n[0] === 'Chloé'; }));
    dit('la rangée des Réglages dit « 1 joueur »', await attendre(p, () => /1 joueur\b/.test((document.getElementById('bloquesGo') || {}).textContent || '')));
    await p.evaluate(() => fermerFeuilleGroupe('bloquesVeil'));
    await p.waitForTimeout(500);
    await p.evaluate(() => closeSettings());
    await p.waitForTimeout(600);

    /* ---- 6. ses messages reviennent ---- */
    await p.evaluate(() => allerOnglet('groupes'));
    await attendre(p, () => !!document.getElementById('grpMes'), null, 8000);
    await p.evaluate((gid) => ouvrirGroupe(gid), gid);
    dit('dans la discussion, le message de Taylor est revenu', await attendre(p, () => [...document.querySelectorAll('.b-eux .b-bulle')].some(b => /Bonjour de Taylor/.test(b.textContent)), null, 9000));
    dit('… et pas celui de Chloé, toujours bloquée', await p.evaluate(() => ![...document.querySelectorAll('.b-eux .b-bulle')].some(b => /Chloé/.test(b.textContent))));
    await p.waitForTimeout(500);

    /* ---- 7. depuis le profil : bloquer, puis débloquer ---- */
    await p.evaluate((A) => ouvrirMembre(A), A);
    await p.waitForTimeout(600);
    await p.evaluate(() => { [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].find(x => x.textContent.trim() === 'Bloquer').click(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('modalOk').click());
    await attendre(p, () => grp.bloques.size === 2);
    await p.waitForTimeout(600);
    await p.evaluate((A) => ouvrirMembre(A), A);
    await p.waitForTimeout(600);
    await p.evaluate(() => { [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].find(x => x.textContent.trim() === 'Débloquer').click(); });
    await p.waitForTimeout(400);
    await p.evaluate(() => document.getElementById('modalOk').click());
    dit('débloqué depuis son profil : le serveur n\'a plus la ligne', await (async () => { for (let i = 0; i < 30; i++) { if (JSON.stringify(await lignes()) === JSON.stringify([C])) return true; await p.waitForTimeout(150); } return false; })());
    dit('… et le profil, resté ouvert, propose de nouveau « Bloquer »', await attendre(p, () => {
      const l = [...document.querySelectorAll('#grpMembreVeil .grp-act-l')].map(x => x.textContent.trim()); return l.includes('Bloquer') && !l.includes('Débloquer'); }));
    dit('… et ses messages sont là', await attendre(p, () => [...document.querySelectorAll('.b-eux .b-bulle')].some(b => /Bonjour de Taylor/.test(b.textContent)), null, 9000));
    await p.evaluate(() => fermerFeuilleGroupe('grpMembreVeil'));
    await p.waitForTimeout(500);

    /* ---- 8. « Mon compte » y mène aussi ---- */
    await p.evaluate(() => { retourGroupes(); });
    await p.waitForTimeout(600);
    await p.evaluate(() => { allerOnglet('accueil'); });
    await p.waitForTimeout(700);
    await p.evaluate(() => ouvrirMonCompte());
    await p.waitForTimeout(600);
    dit('« Mon compte » a la ligne « Joueurs bloqués »', await p.evaluate(() => [...document.querySelectorAll('#compteVeil .grp-act-l')].some(x => /Joueurs bloqués/.test(x.textContent))));
    await p.evaluate(() => [...document.querySelectorAll('#compteVeil .grp-act-l')].find(x => /Joueurs bloqués/.test(x.textContent)).click());
    dit('… qui ouvre la liste (Chloé)', await attendre(p, () => /Chloé/.test((document.getElementById('grpBloques') || {}).textContent || '')));
    /* ---- 11 (ici, la page ouverte). aucune bordure de couleur ----
       Le critère de couleurs.js : un trait compte s'il a une COULEUR
       (saturation × opacité au-delà de 8) ; le liseré blanc presque
       transparent des avatars (--bord-plein), commun à tout le jeu, n'en est
       pas une. */
    const bords = await p.evaluate(() => {
      const mal = [];
      const lire = (c) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || ''); if (!m) return null;
        const v = [+m[1], +m[2], +m[3]], a = m[4] === undefined ? 1 : +m[4]; return { sat: Math.max(...v) - Math.min(...v), a }; };
      document.querySelectorAll('#bloquesVeil *').forEach(el => {
        const cs = getComputedStyle(el);
        for (const c of ['Top', 'Right', 'Bottom', 'Left']) {
          const w = parseFloat(cs['border' + c + 'Width']), col = cs['border' + c + 'Color'], k = lire(col);
          if (w > 0 && cs['border' + c + 'Style'] !== 'none' && k && k.a >= 0.06 && k.sat * k.a > 8) mal.push(el.className + ' ' + c + ' ' + col);
        }
        if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) { const k = lire(cs.outlineColor); if (k && k.a >= 0.06 && k.sat * k.a > 8) mal.push(el.className + ' outline ' + cs.outlineColor); }
      });
      return mal;
    });
    dit('la page n\'a aucune bordure de couleur', !bords.length, bords.slice(0, 3).join(' | '));
    await p.evaluate(() => { fermerFeuilleGroupe('bloquesVeil'); });
    await p.waitForTimeout(500);
    await p.evaluate(() => { fermerFeuilleGroupe('compteVeil'); });
    await p.waitForTimeout(500);

    /* ---- 9. en anglais, en espagnol ---- */
    for (const [lg, mots] of [['en', /Blocked players.*1 player/], ['es', /Jugadores bloqueados.*1 jugador/]]) {
      await p.evaluate((lg) => { LANGUE = lg; openSettings(); }, lg);
      await p.waitForTimeout(600);
      dit(lg + ' : la rangée parle sa langue', await p.evaluate((src) => new RegExp(src).test((document.getElementById('bloquesGo') || {}).textContent || ''), mots.source));
      await p.evaluate(() => document.getElementById('bloquesGo').click());
      await p.waitForTimeout(600);
      const txt = await p.evaluate(() => (document.getElementById('bloquesVeil') || {}).innerText || '');
      dit(lg + ' : la page, sans un mot de français', !/Débloquer|Joueurs bloqués|Depuis le|Tu ne vois|personnes/.test(txt) && txt.length > 20, txt.replace(/\s+/g, ' ').slice(0, 140));
      await p.evaluate(() => fermerFeuilleGroupe('bloquesVeil'));
      await p.waitForTimeout(450);
      await p.evaluate(() => closeSettings());
      await p.waitForTimeout(550);
    }
    await p.evaluate(() => { LANGUE = 'fr'; });

    /* ---- 10. déconnecté ---- */
    await p.evaluate(() => { sessionStorage.setItem('essai_sorti', '1'); deconnexion(); });
    await attendre(p, () => !compteConnecte(), null, 8000);
    await p.waitForTimeout(600);
    await p.evaluate(() => openSettings());
    await p.waitForTimeout(600);
    dit('déconnecté : plus de rangée « Joueurs bloqués »', await p.evaluate(() => !document.getElementById('bloquesGo')));
    await p.evaluate(() => closeSettings());
    await p.waitForTimeout(500);
    const memoire = await p.evaluate(() => new Promise(res => {
      try {
        baseGroupes().then(db => { if (!db) return res('pas de base');
          const rq = db.transaction('meta', 'readonly').objectStore('meta').get('bloques');
          rq.onsuccess = () => res(rq.result === undefined ? 'vide' : JSON.stringify(rq.result)); rq.onerror = () => res('erreur'); });
      } catch (e) { res('exception ' + e.message); }
    }));
    dit('… et la mémoire des blocages est effacée', memoire === 'vide' || memoire === 'pas de base', memoire.slice(0, 120));

    dit('aucune erreur dans la page', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  } catch (e) {
    console.log('  KO  le banc s\'est arrêté : ' + (e.stack || e));
    ko++;
  } finally {
    await nav.close();
    await m.arreter();
  }
  console.log(ko ? '\n' + ko + ' défaut(s)' : '\nTout est bon.');
  process.exit(ko ? 1 : 0);
})();
