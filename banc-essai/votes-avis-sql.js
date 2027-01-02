/* ====== BANC « SES VOTES, SES AVIS, ET RIEN D'AUTRE » (02/01/2027) ======
   Le jeu relit le vote du joueur (sondages_votes) et les avis que la
   modération lui envoie (avis_moderation). Les règles « son propre vote » et
   « ses propres avis » étaient en place, mais pas le droit de lire : le
   serveur refusait tout, en silence. Ce banc colle groupes/table.sql dans un
   vrai PostgreSQL 16, SANS les droits que Supabase donne d'office (c'est le
   cas de la vraie base pour ces deux tables), et exige :
     1. chacun lit son vote et ses avis, tous ;
     2. jamais une ligne d'un autre, même en la demandant ;
     3. sans compte : refusé ;
     4. personne n'écrit, ne change ni n'efface ;
     5. le fichier recollé par-dessus ne change rien à tout cela.
   Usage : node banc-essai/votes-avis-sql.js */
const fs = require('fs'), path = require('path'), os = require('os');
const { execFile, execFileSync } = require('child_process');
const RACINE = path.resolve(__dirname, '..'), BIN = '/usr/lib/postgresql/16/bin', PORT = 5661;
let ko = 0; const dit = (q, b, d) => { console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined ? '   (' + String(d).slice(0, 300) + ')' : '')); if (!b) ko++; };
const sh = (cmd, args) => new Promise((res, rej) => execFile(cmd, args, { maxBuffer: 64 << 20 }, (e, out, err) => e ? rej(Object.assign(e, { stderr: err })) : res(out)));
const A = 'aaaaaaaa-0000-4000-8000-0000000000a1', B = 'bbbbbbbb-0000-4000-8000-0000000000b2', C = 'cccccccc-0000-4000-8000-0000000000c3';
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'pgvotes-')); fs.chmodSync(D, 0o777);
  const pg = (a) => sh('runuser', ['-u', 'postgres', '--'].concat(a));
  process.once('exit', () => { try { execFileSync('runuser', ['-u', 'postgres', '--', BIN + '/pg_ctl', '-D', D + '/data', '-m', 'immediate', 'stop'], { stdio: 'ignore' }); } catch (e) {} try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) {} });
  try {
    await pg([BIN + '/initdb', '-D', D + '/data', '-U', 'postgres', '--auth=trust', '-E', 'UTF8', '--locale=C.UTF-8']);
    await pg([BIN + '/pg_ctl', '-D', D + '/data', '-o', '-k ' + D + ' -p ' + PORT + ' -c listen_addresses=', '-l', D + '/log', '-w', 'start']);
    const base = ['-h', D, '-p', String(PORT), '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1'];
    const sql = async (q) => (await sh(BIN + '/psql', base.concat(['-qtAX', '-c', q]))).trim();
    const fichier = (t) => { const f = path.join(D, 'f.sql'); fs.writeFileSync(f, t); fs.chmodSync(f, 0o644); return sh(BIN + '/psql', base.concat(['-qX', '-f', f])); };
    const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
    const qui = (moi, q) => "begin; set local role authenticated; set local essai.moi = '" + moi + "'; " + q + '; commit;';
    const refus = async (q) => { try { await sql(q); return 'PASSÉ'; } catch (e) { return /permission denied/.test(e.stderr || '') ? 'refusé' : 'autre : ' + (e.stderr || e).toString().slice(0, 90); } };
    await sql(`create schema auth; create table auth.users (id uuid primary key, email text);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('essai.moi', true), '')::uuid $$;
      create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
      grant usage on schema public, auth to anon, authenticated; create publication supabase_realtime;`);
    for (const f of ['notifications/installer.sql', 'comptes/table.sql', 'groupes/table.sql']) await fichier(lire(f));
    for (const [id, nom] of [[A, 'Anne'], [B, 'Benoît'], [C, 'Chloé']]) {
      await sql("insert into auth.users values ('" + id + "', '" + id + "@x')");
      await sql(qui(id, "select public.poser_profil(p_nom => '" + nom + "', p_couleur => '#4C86E8')"));
      await sql(qui(id, 'select public.accepter_regles(p_version => 1, p_age_ok => true)'));
    }
    await sql('update public.reglages_jeu set groupes_ouverts = true');
    const g = JSON.parse((await sql(qui(A, "select to_jsonb(public.creer_groupe(p_nom => 'Les amis', p_description => 'x', p_ouvert => false, p_langue => 'fr', p_teinte => 3))"))).split('\n').pop()).id;
    /* plus d'une seconde entre deux messages : le serveur refuse d'aller plus vite */
    for (const t of ['un', 'deux']) { await sql(qui(A, "select public.envoyer_message(p_groupe => '" + g + "', p_texte => '" + t + "', p_genre => 'texte', p_donnees => null)")); await new Promise(k => setTimeout(k, 1100)); }
    /* Deux votes à Anne, un à Benoît ; un avis à Anne, deux à Benoît ; rien à Chloé. */
    await sql("insert into public.sondages_votes (message, membre, choix) select id, '" + A + "', 1 from public.messages where groupe = '" + g + "' and auteur = '" + A + "' and texte in ('un','deux')");
    await sql("insert into public.sondages_votes (message, membre, choix) select id, '" + B + "', 0 from public.messages where groupe = '" + g + "' and texte = 'un'");
    if (process.env.DETAIL) console.log('messages :', await sql("select coalesce(json_agg(json_build_object('texte', texte, 'genre', genre)), '[]') from public.messages"), '| votes :', await sql('select count(*) from public.sondages_votes'));
    await sql("insert into public.avis_moderation (compte, genre) values ('" + A + "', 'photo'), ('" + B + "', 'message'), ('" + B + "', 'reponse')");
    const tour = async (n, titre) => {
      const vu = {};
      for (const [nom, id] of [['Anne', A], ['Benoît', B], ['Chloé', C]])
        vu[nom] = (await sql(qui(id, "select (select count(*) from public.sondages_votes) || '/' || (select count(*) from public.avis_moderation) || '/' || ((select count(*) from public.sondages_votes where membre <> '" + id + "') + (select count(*) from public.avis_moderation where compte <> '" + id + "'))"))).split('\n').pop();
      dit(n + titre + 'chacun lit son vote et ses avis, et pas une ligne des autres (votes / avis / aux autres)', vu.Anne === '2/1/0' && vu['Benoît'] === '1/2/0' && vu['Chloé'] === '0/0/0', JSON.stringify(vu));
    };
    await tour('1-2. ', '');
    const an = []; for (const t of ['sondages_votes', 'avis_moderation']) an.push(await refus('set role anon; select count(*) from public.' + t));
    dit('3. sans compte : refusé', an.every(x => x === 'refusé'), an.join(', '));
    const ec = [];
    for (const q of ["update public.sondages_votes set choix = 0", 'delete from public.sondages_votes', "insert into public.sondages_votes (message, membre, choix) select message, '" + C + "', 0 from public.sondages_votes",
      'truncate public.sondages_votes', "update public.avis_moderation set lu_le = now()", 'delete from public.avis_moderation', "insert into public.avis_moderation (compte, genre) values ('" + C + "', 'photo')", 'truncate public.avis_moderation'])
      ec.push(await refus(qui(A, q)));
    dit("4. personne n'écrit, ne change ni n'efface", ec.every(x => x === 'refusé'), ec.join(', '));
    await fichier(lire('groupes/table.sql')); await tour('5. ', 'le fichier recollé : ');
  } catch (e) { console.log("  KO  le banc s'est arrêté : " + (e.stderr || e.stack || e).toString().slice(0, 600)); ko++; }
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  tout est bon'); process.exit(ko ? 1 : 0);
})();
