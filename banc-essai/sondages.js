/* ====== BANC « SONDAGES, MESSAGES SUPPRIMÉS DITS, GROUPE QUI CHANGE, REVENIR EN BAS » (v424) ======
   « Des sondages dans les groupes (en créer, voter, s'en servir comme
     questions de quiz biblique) » ; « le message supprimé dit par qui » ;
   « les modifications du groupe écrites » ; « un bouton pour revenir en bas
   des messages ». Sur un VRAI PostgreSQL (groupes/table.sql tel qu'il part
   chez Supabase), puis dans le jeu, chez Dora :
     1. le bouton à côté de la manette ouvre « Nouveau sondage » ; la
        question et deux réponses partent : un message « sondage » au serveur ;
     2. la bulle : « Sondage », la question, les deux réponses ;
     3. Chloé vote (au serveur) : le direct apporte les comptes chez Dora ;
     4. Dora vote au doigt : sa réponse est cochée, les pourcentages suivent
        (50 % / 50 %), le serveur a les mêmes comptes ;
     5. une question de quiz (Benoît, bonne réponse : Noé) : rien de dévoilé
        avant le vote ; Dora répond faux : « Raté : c'était « Noé ». », la
        bonne réponse en vert, la sienne en rose, plus de revote ;
     6. Chloé supprime son message : « Chloé a supprimé un message » ; Dora
        supprime le sien : « Tu as supprimé un message » ;
     7. Benoît renomme le groupe : « Benoît a renommé le groupe « … » » ;
     8. remonté dans la discussion : la flèche « revenir en bas » paraît ; la
        toucher ramène en bas, et elle s'efface ;
     9. aucune erreur.
   Usage : node banc-essai/sondages.js */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { monter } = require('./faux-serveur-groupes.js');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const B = 'bbbbbbbb-0000-4000-8000-0000000004ba', C = 'cccccccc-0000-4000-8000-0000000004ca', D = 'dddddddd-0000-4000-8000-0000000004da';
let ko = 0;
const dit = (quoi, bon, detail) => { console.log('  ' + (bon ? 'OK  ' : 'KO  ') + quoi + (detail ? '  (' + String(detail).slice(0, 300) + ')' : '')); if (!bon) ko++; };

(async () => {
  const m = await monter(8611, 5811);
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  try {
    for (const [id, mail, nom, couleur] of [[B, 'benoit4@essai', 'Benoît', '#E8734C'], [C, 'chloe4@essai', 'Chloé', '#7BC86B'], [D, 'dora4@essai', 'Dora', '#8E5BD8']]) {
      await m.compte(id, mail);
      await m.rpc(id, 'poser_profil', { p_nom: nom, p_couleur: couleur });
      await m.rpc(id, 'accepter_regles', { p_version: 1, p_age_ok: true });
    }
    await m.ouvrir(true);
    const g = (await m.rpc(B, 'creer_groupe', { p_nom: 'Le club de Benoît', p_description: '', p_ouvert: false, p_langue: 'fr', p_teinte: 5 })).data;
    const code = await m.sql(`select code from public.groupes where id = '${g.id}'`);
    await m.rpc(C, 'rejoindre_groupe', { p_groupe: g.id, p_code: code });
    await m.rpc(D, 'rejoindre_groupe', { p_groupe: g.id, p_code: code });
    /* de quoi défiler : vingt-cinq messages anciens */
    for (let i = 0; i < 25; i++) {
      await m.sql("update public.messages set cree_le = cree_le - interval '3 seconds'");
      await m.rpc(i % 2 ? B : C, 'envoyer_message', { p_groupe: g.id, p_texte: 'Message ' + (i + 1), p_genre: 'texte', p_donnees: null });
    }
    await m.sql("update public.messages set cree_le = cree_le - interval '10 minutes'");
    const vieillir = () => m.sql("update public.messages set cree_le = cree_le - interval '6 seconds'");

    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => erreurs.push(e.message));
    await p.addInitScript(([moi]) => {
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Dora', color: '#8E5BD8' }));
      localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('essai_moi', moi); localStorage.setItem('sb-essai-auth-token', '1');
    }, [D]);
    await p.goto(m.url);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !!(grp.etat && grp.etat.participe === 'ok'); } catch (e) { return false; } }, null, { timeout: 25000 });
    await p.evaluate((gid) => ouvrirGroupe(gid), g.id);
    await p.waitForFunction(() => state.screen === 'groupe' && document.querySelectorAll('#fil [data-m]').length >= 20, null, { timeout: 9000 }).catch(() => {});
    await p.waitForTimeout(600);

    /* 1 */
    await p.evaluate(() => document.querySelector('#compo .compo-sondage').click());
    await p.waitForFunction(() => !!document.getElementById('sdQ'), null, { timeout: 4000 }).catch(() => {});
    /* 1b (v428) « Ajouter une réponse, je sais même pas s'il marche » ; « peu
       importe où je clique, ça ne doit pas sauter ». Deux réponses au départ,
       le bouton en montre une troisième puis une quatrième et s'efface ; une
       coche touchée laisse le foyer au champ (le clavier ne se ferme pas). */
    await p.waitForTimeout(450);
    const vis = () => p.evaluate(() => [...document.querySelectorAll('#sdReps .sd-rep')].filter(r => r.getBoundingClientRect().height > 0).length);
    const v0 = await vis();
    await p.focus('#sdR0');
    await p.click('#sondageVeil .sd-bonne >> nth=1');
    const garde = await p.evaluate(() => document.activeElement && document.activeElement.id);
    await p.click('#sondageVeil .sd-bonne >> nth=1');
    await p.click('#sdAjout');
    const v1 = await vis(); const foyer3 = await p.evaluate(() => document.activeElement && document.activeElement.id);
    await p.click('#sdAjout');
    const v2 = await vis(); const efface = await p.evaluate(() => { const x = document.getElementById('sdAjout'); return !x || x.getBoundingClientRect().height === 0; });
    dit('1b. deux réponses au départ ; « Ajouter une réponse » en montre une 3e puis une 4e et s\'efface ; une coche laisse le foyer au champ',
        v0 === 2 && v1 === 3 && foyer3 === 'sdR2' && v2 === 4 && efface && garde === 'sdR0', JSON.stringify({ v0, v1, foyer3, v2, efface, garde }));
    await p.fill('#sdQ', 'Quel livre lire ensemble ?');
    await p.fill('#sdR0', 'Jean');
    await p.fill('#sdR1', 'Ruth');
    if (process.env.CAPTURES) { await p.waitForTimeout(500); await p.screenshot({ path: process.env.CAPTURES + '/sondage-feuille.png' }); }
    await vieillir();
    await p.evaluate(() => document.querySelector('#sondageVeil .btn-primary').click());
    await p.waitForTimeout(1500);
    const sd = await m.sql(`select id || '|' || (donnees->>'q') || '|' || (donnees->>'o') || '|' || coalesce(donnees->>'b','-') from public.messages where groupe = '${g.id}' and genre = 'sondage' order by id desc limit 1`);
    const [sid] = sd.split('|');
    dit('1. « Nouveau sondage » : la question et deux réponses partent au serveur', /\|Quel livre lire ensemble \?\|\["Jean", "Ruth"\]\|-$/.test(sd), sd);
    /* 2 */
    await p.waitForFunction((id) => !!document.querySelector(`#fil .b-sondage[data-m="${id}"]`), sid, { timeout: 5000 }).catch(() => {});
    const bulle = (id) => p.evaluate((id) => {
      const b = document.querySelector(`#fil .b-sondage[data-m="${id}"]`);
      if (!b) return null;
      const t = (e) => (e ? e.textContent : '').replace(/[\u00a0\u202f]/g, ' ').trim();   // les espaces insécables de la typographie
      return { tete: t(b.querySelector('.bs-tete')), q: t(b.querySelector('.bs-q')),
        opts: [...b.querySelectorAll('.bs-opt')].map(o => ({ t: o.querySelector('.bs-txt').textContent.trim(), n: (o.querySelector('.bs-n') || {}).textContent || '',
          cls: o.className, off: o.disabled })), pied: t(b.querySelector('.bs-pied')) };
    }, id);
    let b1 = await bulle(sid);
    dit('2. la bulle : « Sondage », la question, les deux réponses', !!b1 && b1.tete === 'Sondage' && b1.q === 'Quel livre lire ensemble ?' && b1.opts.map(o => o.t).join(',') === 'Jean,Ruth', JSON.stringify(b1));
    /* 3 */
    await m.rpc(C, 'voter_sondage', { p_message: +sid, p_choix: 1 });
    await p.waitForFunction((id) => { const b = document.querySelector(`#fil .b-sondage[data-m="${id}"] .bs-opt:nth-child(2) .bs-n`); return b && /100/.test(b.textContent); }, sid, { timeout: 5000 }).catch(() => {});
    b1 = await bulle(sid);
    dit('3. Chloé vote : le direct apporte les comptes (Ruth 100 %)', !!b1 && /100/.test(b1.opts[1].n) && /^0/.test(b1.opts[0].n), JSON.stringify(b1 && b1.opts));
    /* 4 */
    await p.evaluate((id) => document.querySelector(`#fil .b-sondage[data-m="${id}"] .bs-opt`).click(), sid);
    await p.waitForTimeout(1200);
    b1 = await bulle(sid);
    const srv = await m.sql(`select donnees->>'n' from public.messages where id = ${sid}`);
    dit('4. Dora vote « Jean » au doigt : cochée, 50 % / 50 %, le serveur a les mêmes comptes',
      !!b1 && /choisi/.test(b1.opts[0].cls) && /50/.test(b1.opts[0].n) && /50/.test(b1.opts[1].n) && srv === '[1, 1]' && /2 votes/.test(b1.pied), JSON.stringify(b1) + ' · ' + srv);
    /* 5 */
    await vieillir();
    const q = (await m.rpc(B, 'envoyer_message', { p_groupe: g.id, p_texte: '', p_genre: 'sondage', p_donnees: { q: "Qui a construit l'arche ?", o: ['Moïse', 'Noé', 'Abraham'], b: 1 } })).data;
    await p.waitForFunction((id) => !!document.querySelector(`#fil .b-sondage[data-m="${id}"]`), String(q.id), { timeout: 5000 }).catch(() => {});
    let b2 = await bulle(String(q.id));
    const avant = !!b2 && b2.tete === 'Question de quiz' && b2.opts.every(o => !o.n && !/bonne|fausse/.test(o.cls)) && /Choisis ta réponse/.test(b2.pied);
    await p.evaluate((id) => document.querySelector(`#fil .b-sondage[data-m="${id}"] .bs-opt`).click(), String(q.id));
    await p.waitForTimeout(1200);
    b2 = await bulle(String(q.id));
    dit('5. question de quiz : rien de dévoilé avant ; après une réponse fausse, « Raté », la bonne en vert, la mienne en rose, plus de revote',
      avant && !!b2 && /Raté : c'était « Noé »/.test(b2.pied) && /bonne/.test(b2.opts[1].cls) && /fausse/.test(b2.opts[0].cls) && b2.opts.every(o => o.off),
      JSON.stringify(b2));
    if (process.env.CAPTURES) { await p.evaluate(() => descendreFil(false)); await p.waitForTimeout(400); await p.screenshot({ path: process.env.CAPTURES + '/sondage-bulles.png' }); }
    /* 6 */
    await vieillir();
    const mc = (await m.rpc(C, 'envoyer_message', { p_groupe: g.id, p_texte: 'Oups, pas ici', p_genre: 'texte', p_donnees: null })).data;
    await p.waitForTimeout(500);
    await m.rpc(C, 'supprimer_message', { p_message: mc.id });
    await vieillir();
    const md = (await m.rpc(D, 'envoyer_message', { p_groupe: g.id, p_texte: 'Moi aussi je me trompe', p_genre: 'texte', p_donnees: null })).data;
    await p.waitForTimeout(500);
    await p.evaluate((id) => appelGroupe('supprimer_message', { p_message: id }), md.id);
    await p.waitForTimeout(1500);
    const sys = () => p.evaluate(() => [...document.querySelectorAll('#fil .b-sys')].map(e => e.textContent.replace(/[\u00a0\u202f]/g, ' ').trim()));
    let lignes = await sys();
    dit('6. « Chloé a supprimé un message » et « Tu as supprimé un message », à leur place',
      lignes.includes('Chloé a supprimé un message') && lignes.includes('Tu as supprimé un message') && !(await p.evaluate(() => /Oups|me trompe/.test(document.getElementById('fil').textContent))),
      lignes.slice(-4).join(' | '));
    /* 7 */
    await m.rpc(B, 'modifier_groupe', { p_groupe: g.id, p_nom: 'Le club biblique', p_description: '', p_ouvert: false, p_teinte: 5, p_logo: null });
    await p.waitForTimeout(1500);
    lignes = await sys();
    dit('7. « Benoît a renommé le groupe « Le club biblique » »', lignes.includes('Benoît a renommé le groupe « Le club biblique »'), lignes.slice(-3).join(' | '));
    /* 8 */
    await p.evaluate(() => { const z = document.getElementById('fil'); z.scrollTop = 0; z.dispatchEvent(new Event('scroll')); });
    await p.waitForTimeout(500);
    const vu = await p.evaluate(() => document.getElementById('filBas').classList.contains('vu'));
    await p.locator('#filBas').tap();
    await p.waitForTimeout(1200);
    const fin = await p.evaluate(() => { const z = document.getElementById('fil'); return { reste: Math.round(z.scrollHeight - z.scrollTop - z.clientHeight), vu: document.getElementById('filBas').classList.contains('vu') }; });
    dit('8. remonté : la flèche paraît ; la toucher ramène en bas, et elle s\'efface', vu && fin.reste < 40 && !fin.vu, JSON.stringify({ vu, fin }));
    await ctx.close();
    dit('9. aucune erreur dans la page', erreurs.length === 0, erreurs.slice(0, 3).join(' | '));
  } catch (e) {
    ko++; console.log('  KO  le banc a planté : ' + (e && e.stack || e));
  } finally {
    await nav.close().catch(() => {});
    await m.arreter().catch(() => {});
  }
  console.log(ko ? '\n  ' + ko + ' DÉFAUT(S)' : '\n  OK — sondages, messages supprimés dits, groupe qui change, et revenir en bas');
  process.exit(ko ? 1 : 0);
})();
