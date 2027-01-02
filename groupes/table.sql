-- ============================================================================
-- LES GROUPES DE YADA : PARLER ET JOUER ENSEMBLE
-- ============================================================================
-- « Créer des groupes publics et privés, pouvoir parler, jouer ensemble via
--   les groupes facilement, avec un système de modération — les admins, etc.
--   Et pour la conformité des stores, ajoute-le. »  (Taylor)
--
-- PRÉREQUIS : comptes/table.sql (les comptes). Un groupe n'a de sens qu'entre
-- personnes qu'on peut reconnaître, bloquer et, au besoin, exclure : sans
-- compte, il n'y a personne à exclure.
--
-- LA RÈGLE QUI TIENT TOUT LE RESTE : AUCUNE ÉCRITURE DIRECTE.
-- Comme pour la sauvegarde, le téléphone n'écrit JAMAIS dans une table : il
-- appelle une fonction, qui vérifie (membre ? muet ? banni ? trop vite ? mot
-- interdit ?) avant de toucher à quoi que ce soit. Une politique d'écriture
-- laissée ouverte « pour plus tard » serait la porte par laquelle passerait
-- tout ce qu'on prétend empêcher.
--
-- CE QUE LES STORES DEMANDENT pour du contenu écrit par les joueurs
-- (Apple 1.2, Google « User Generated Content »), et où c'est ici :
--   * un FILTRE avant publication ........ _interdit(), _coordonnees(), débit
--   * SIGNALER un contenu ................. signaler()  (+ masquage auto)
--   * BLOQUER quelqu'un ................... bloquer()   (ses messages disparaissent pour toi)
--   * des RÈGLES acceptées (tolérance 0) .. accepter_regles()
--   * une RÉPONSE rapide aux signalements . moderation_ouverte(), traiter_signalement()
--   * SUPPRIMER son compte dans l'app ..... supprimer_mon_compte()  (comptes/table.sql, Apple 5.1.1(v))
-- Et côté jeu : un contact publié et une page de confidentialité.
--
-- Comment l'installer : groupes/LISEZMOI.md (l'ordre compte).
-- ============================================================================


-- ============================================================================
-- 0. L'INTERRUPTEUR : D'ABORD TOI, ENSUITE TOUT LE MONDE
-- ============================================================================
-- Tant que « groupes_ouverts » est faux, seuls les modérateurs voient les
-- groupes dans le jeu et peuvent s'en servir : Taylor essaie tout sur son
-- téléphone, avec ses propres groupes, avant que quiconque ne les voie. Le
-- jour où c'est bon : une ligne (voir LISEZMOI).
create table if not exists public.reglages_jeu (
  cle              boolean primary key default true check (cle),   -- une seule ligne, toujours
  groupes_ouverts  boolean not null default false,
  regles_version   int     not null default 1
);
insert into public.reglages_jeu (cle) values (true) on conflict (cle) do nothing;
alter table public.reglages_jeu enable row level security;
drop policy if exists "tout le monde lit les réglages du jeu" on public.reglages_jeu;
create policy "tout le monde lit les réglages du jeu"
  on public.reglages_jeu for select to anon, authenticated using (true);

-- Les modérateurs du jeu (Taylor). On s'y ajoute À LA MAIN, dans l'éditeur
-- SQL : aucun chemin du jeu ne permet de s'y inscrire.
create table if not exists public.moderateurs (
  id uuid primary key references auth.users(id) on delete cascade
);
alter table public.moderateurs enable row level security;
drop policy if exists "chacun sait s'il est modérateur" on public.moderateurs;
create policy "chacun sait s'il est modérateur"
  on public.moderateurs for select to authenticated using (id = auth.uid());


-- ============================================================================
-- 1. LES TABLES
-- ============================================================================

-- CE QUE LES AUTRES VOIENT DE TOI dans un groupe : un nom, une couleur, et
-- depuis la v311 ta photo de profil (voir « LES PHOTOS » plus bas). Rien
-- d'autre — pas d'adresse.
create table if not exists public.profils (
  id                uuid primary key references auth.users(id) on delete cascade,
  nom               text not null check (char_length(nom) between 1 and 20),
  couleur           text not null default '#4C86E8' check (couleur ~ '^#[0-9A-Fa-f]{6}$'),
  regles_acceptees  timestamptz,                 -- les règles de la communauté
  regles_version    int,
  age_ok            boolean not null default false,   -- « j'ai 13 ans ou plus »
  banni_le          timestamptz,                 -- exclu de TOUS les groupes par la modération
  maj               timestamptz not null default now()
);

create table if not exists public.groupes (
  id               uuid primary key default gen_random_uuid(),
  nom              text not null check (char_length(nom) between 3 and 40),
  description      text not null default '' check (char_length(description) <= 160),
  ouvert           boolean not null default false,   -- vrai = public (on le trouve dans « Découvrir »)
  code             text not null unique,             -- invitation : six caractères, sans 0/O ni 1/I
  langue           text not null default 'fr' check (langue in ('fr','en','es')),
  teinte           smallint not null default 0 check (teinte between 0 and 7),
  createur         uuid references auth.users(id) on delete set null,
  nb_membres       int not null default 0,
  dernier_message  timestamptz,
  cree_le          timestamptz not null default now(),
  supprime_le      timestamptz
);

create table if not exists public.membres (
  groupe      uuid not null references public.groupes(id) on delete cascade,
  membre      uuid not null references auth.users(id) on delete cascade,
  role        text not null default 'membre' check (role in ('proprietaire','admin','membre')),
  rejoint_le  timestamptz not null default now(),
  muet_jusqu  timestamptz,
  lu_jusqu    bigint not null default 0,          -- le dernier message vu : les non-lus
  primary key (groupe, membre)
);
create index if not exists membres_par_membre on public.membres (membre);

create table if not exists public.bannis (
  groupe  uuid not null references public.groupes(id) on delete cascade,
  membre  uuid not null references auth.users(id) on delete cascade,
  par     uuid references auth.users(id) on delete set null,
  le      timestamptz not null default now(),
  primary key (groupe, membre)
);

create table if not exists public.messages (
  id           bigint generated always as identity primary key,
  groupe       uuid not null references public.groupes(id) on delete cascade,
  auteur       uuid references auth.users(id) on delete cascade,    -- null : un mot du jeu
  genre        text not null default 'texte' check (genre in ('texte','partie','systeme','sondage')),
  texte        text not null default '' check (char_length(texte) <= 500),
  donnees      jsonb not null default '{}'::jsonb check (pg_column_size(donnees) < 2000),
  cree_le      timestamptz not null default now(),
  masque       boolean not null default false,    -- retiré par la modération ou par signalements
  supprime_le  timestamptz
);
-- (v424) LES SONDAGES : un genre de plus. La contrainte se refait pour une
-- table déjà installée (create table if not exists ne la touche pas).
alter table public.messages drop constraint if exists messages_genre_check;
alter table public.messages add constraint messages_genre_check check (genre in ('texte','partie','systeme','sondage'));
create index if not exists messages_par_groupe on public.messages (groupe, id desc);
create index if not exists messages_par_auteur on public.messages (auteur, cree_le desc);

-- (v424) LES VOTES D'UN SONDAGE. Un vote par membre et par sondage. Chacun
-- ne relit que le sien (pour savoir ce qu'il a coché) ; les autres ne voient
-- que les comptes, rangés dans le message lui-même (donnees.n) — le direct
-- les apporte à tout le groupe à chaque vote. Personne n'y écrit
-- directement : voter_sondage() seulement.
create table if not exists public.sondages_votes (
  message  bigint not null references public.messages(id) on delete cascade,
  membre   uuid   not null references auth.users(id) on delete cascade,
  choix    int    not null check (choix between 0 and 3),
  le       timestamptz not null default now(),
  primary key (message, membre)
);
alter table public.sondages_votes enable row level security;

-- Le texte d'un message MASQUÉ ne reste pas dans la table que les membres
-- lisent : il part ici, où seuls les modérateurs et les admins du groupe le
-- relisent pour décider. Un message caché « à l'écran » mais toujours
-- téléchargeable ne serait pas caché.
create table if not exists public.messages_caches (
  message  bigint primary key references public.messages(id) on delete cascade,
  texte    text not null,
  le       timestamptz not null default now()
);

create table if not exists public.signalements (
  id         bigint generated always as identity primary key,
  par        uuid not null references auth.users(id) on delete cascade,
  groupe     uuid references public.groupes(id) on delete cascade,
  message    bigint references public.messages(id) on delete cascade,
  cible      uuid references auth.users(id) on delete cascade,
  raison     text not null check (raison in ('harcelement','inapproprie','spam','danger','photo','nom','usurpation','autre')),
  details    text not null default '' check (char_length(details) <= 300),
  cree_le    timestamptz not null default now(),
  traite_le  timestamptz,
  decision   text
);
create index if not exists signalements_ouverts on public.signalements (cree_le) where traite_le is null;
-- (v346) SIGNALER UNE PERSONNE POUR CE QU'ELLE MONTRE D'ELLE : sa photo, son
-- nom, ou qui elle prétend être. Une table déjà créée garde son ancienne
-- règle (« create table if not exists » ne la touche pas) : on la remplace.
alter table public.signalements drop constraint if exists signalements_raison_check;
alter table public.signalements add constraint signalements_raison_check
  check (raison in ('harcelement','inapproprie','spam','danger','photo','nom','usurpation','autre'));

create table if not exists public.blocages (
  par     uuid not null references auth.users(id) on delete cascade,
  bloque  uuid not null references auth.users(id) on delete cascade,
  le      timestamptz not null default now(),
  primary key (par, bloque),
  check (par <> bloque)
);

-- LE FILTRE. Des mots entiers, en minuscules et sans accents (voir
-- _normaliser). La liste de départ est en bas du fichier ; on en ajoute
-- depuis l'éditeur SQL, sans toucher au jeu.
create table if not exists public.mots_interdits (
  mot text primary key check (mot ~ '^[a-z]{2,40}$')   -- tel que _normaliser le laisse : a à z, rien d'autre
);

-- LES PHOTOS (v311) ----------------------------------------------------------
-- « Je veux que les groupes puissent avoir une photo de groupe, et que nos
--   photos de profil soient visibles dans les groupes. »  (Taylor)
-- Une image se modère plus mal qu'un mot : aucun filtre ne la lit avant
-- qu'elle s'affiche. Elle est donc PETITE (384 px de côté, une trentaine de
-- kilo-octets), vue des seuls membres d'un groupe partagé — la règle d'accès
-- du nom, sans rien de plus —, signalable comme le reste, et retirable par la
-- modération, qui interdit alors d'en remettre une pendant sept jours.
-- Elle vit DANS la table, en texte (« data:image/jpeg;base64,… »), pas dans un
-- stockage de fichiers à part : les mêmes règles d'accès s'appliquent d'office,
-- et il n'y a rien d'autre à installer.
-- « photo_maj » (en millisecondes, à l'horloge du serveur) dit au jeu s'il a
-- déjà la bonne : les listes ne font voyager que ce nombre, jamais l'image.
alter table public.profils add column if not exists photo            text;
alter table public.profils add column if not exists photo_maj        bigint not null default 0;
alter table public.profils add column if not exists photo_retiree_le timestamptz;
-- LES CHIFFRES D'UN JOUEUR (v356) : voir « LES CHIFFRES D'UN JOUEUR » plus bas.
alter table public.profils add column if not exists stats            jsonb;
alter table public.profils add column if not exists stats_maj        timestamptz;
alter table public.groupes add column if not exists photo            text;
alter table public.groupes add column if not exists photo_maj        bigint not null default 0;
alter table public.groupes add column if not exists photo_retiree_le timestamptz;
-- LE LOGO D'UN GROUPE (v322).
-- « Je veux aussi pouvoir ajouter une photo de profil de groupe, ou sinon
--   pouvoir choisir un logo de groupe. »
-- Un NUMÉRO, pas une image : 0 = l'initiale du nom (comme avant), de 1 à 15 =
-- un des glyphes dessinés dans le jeu (la croix, la Bible, la colombe…). Il
-- n'y a donc rien à modérer : le jeu ne dessine que ses propres glyphes. Une
-- photo, si le groupe en a une, passe devant. La marge (jusqu'à 63) laisse la
-- place à de nouveaux glyphes sans retoucher la règle ; un numéro que le jeu
-- ne connaît pas encore s'affiche comme l'initiale.
alter table public.groupes add column if not exists logo smallint not null default 0;
do $$
begin
  alter table public.groupes add constraint groupes_logo_valeurs check (logo between 0 and 63);
exception when duplicate_object then null;
end $$;
-- LES NOTIFICATIONS D'UN GROUPE, CHOISIES PAR CHAQUE MEMBRE (v317).
-- « Pour les groupes, je veux la possibilité de mettre le groupe en muet, et
--   autre, comme par exemple choisir de recevoir juste les mentions. »
-- « tout » (par défaut), « mentions » (seulement quand on me nomme, ou
-- « @tout le monde »), « rien ». À ne pas confondre avec « muet_jusqu », la
-- sourdine qu'un admin impose à un membre pour l'empêcher d'ÉCRIRE.
alter table public.membres add column if not exists notifs text not null default 'tout';
do $$
begin
  alter table public.membres add constraint membres_notifs_valeurs check (notifs in ('tout','mentions','rien'));
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.profils add constraint profils_photo_jpeg
    check (photo is null or (char_length(photo) <= 60000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'));
exception when duplicate_object then null;
end $$;
do $$
begin
  alter table public.groupes add constraint groupes_photo_jpeg
    check (photo is null or (char_length(photo) <= 60000 and photo ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'));
exception when duplicate_object then null;
end $$;
-- ===== (v338) ARRIVÉ, COMME SUR WHATSAPP =====
-- « Je veux que la petite encoche devienne bleue une fois que les gens l'ont
--   vu. En fait, je veux que ça fonctionne exactement comme WhatsApp. »
-- WhatsApp dit trois choses sous un message : envoyé (une coche grise),
-- DISTRIBUÉ — arrivé sur le téléphone de chacun (deux coches grises) —, lu
-- par chacun (deux coches bleues). Le serveur savait « lu » (lu_jusqu) ; il
-- sait maintenant « arrivé » : le dernier message parvenu au téléphone de
-- chaque membre — reçu en direct, vu dans la liste des groupes, ou porté par
-- une notification (voir accuses, plus bas). Lu vaut arrivé : marquer_lu fait
-- avancer les deux. Recoller le fichier ne remet rien à zéro.
alter table public.membres add column if not exists recu_jusqu bigint not null default 0;
-- LE JEU FERMÉ, C'EST LA NOTIFICATION QUI APPORTE LE MESSAGE. En la
-- recevant, le téléphone renvoie un jeton à la fonction des rappels, qui note
-- l'arrivée (notifications/rappels.ts, « accuse »). Un jeton par membre et
-- par envoi, à usage unique, introuvable ailleurs que dans la notification
-- chiffrée ; personne ne lit cette table, que la fonction. Un jeton qui ne
-- revient pas (un téléphone éteint pour de bon) s'efface au bout de deux
-- jours.
create table if not exists public.accuses (
  jeton   uuid primary key default gen_random_uuid(),
  groupe  uuid not null references public.groupes(id) on delete cascade,
  membre  uuid not null references auth.users(id) on delete cascade,
  message bigint not null,
  cree_le timestamptz not null default now()
);
create index if not exists accuses_par_date on public.accuses (cree_le);
alter table public.accuses enable row level security;
revoke all on public.accuses from anon, authenticated;
-- ===== (v336) LE JOUR OÙ CHACUN EST VENU POUR LA DERNIÈRE FOIS =====
-- « Si le joueur reste inactif vraiment trop longtemps, le groupe changera
--   de propriétaire — mais que par inactivité, pas par la modération. Et ça
--   ne doit pas se choisir au hasard. » Le serveur note le jour où chacun a
-- ouvert le jeu (voir mon_etat_groupes), et rien d'autre. Une table à part,
-- que les règles d'accès ferment à tous : ce n'est pas un « vu à » que les
-- autres liraient — seul le serveur s'en sert, pour savoir si le propriétaire
-- d'un groupe est parti (voir L'ABSENCE DU PROPRIÉTAIRE).
-- À l'installation, chacun est noté « vu aujourd'hui » : personne ne perd un
-- groupe parce que le serveur ne l'avait pas encore vu. Recoller le fichier
-- ne remet rien à zéro (une ligne déjà là ne bouge pas).
create table if not exists public.activite (
  membre  uuid primary key references public.profils(id) on delete cascade,
  vu_le   timestamptz not null default now()
);
alter table public.activite enable row level security;
revoke all on public.activite from anon, authenticated;
insert into public.activite (membre) select id from public.profils on conflict (membre) do nothing;


-- ============================================================================
-- 2. LES PETITES FONCTIONS INTERNES
-- ============================================================================
-- « security definer » : elles lisent les tables SANS les règles d'accès, ce
-- qui évite qu'une règle sur « membres » ait besoin de lire « membres » (une
-- boucle sans fin). Elles ne sont JAMAIS exposées au téléphone : on retire le
-- droit de les appeler juste après.

create or replace function public._moderateur(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderateurs where id = u)
$$;

create or replace function public._role(g uuid, u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select role from public.membres where groupe = g and membre = u
$$;

create or replace function public._membre(g uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membres where groupe = g and membre = u)
$$;

create or replace function public._partage_un_groupe(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membres x join public.membres y on x.groupe = y.groupe
                 where x.membre = a and y.membre = b)
$$;

create or replace function public._bloque(par uuid, qui uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select qui is not null and exists (select 1 from public.blocages b where b.par = $1 and b.bloque = $2)
$$;

-- Minuscules, sans accents, chiffres « déguisés » remis en lettres
-- (« c0nn4rd » -> « connard »).
create or replace function public._normaliser(t text) returns text
language sql immutable set search_path = '' as $$
  select translate(lower(coalesce(t, '')),
           'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ0134578@$',
           'aaaaaaceeeeiiiinooooouuuuyyoaoieastbas')
$$;

-- Un mot de la liste, ENTIER (« con » ne bloque pas « conduire »). Les
-- lettres répétées pour passer le filtre (« fuuuuck », « connnnard ») sont
-- ramenées à une ET à deux : la liste a des mots à lettre simple et à lettre
-- double, et on ne réduit jamais une lettre doublée d'un vrai mot (« Niger »
-- n'est pas « nigger »).
create or replace function public._interdit(t text) returns boolean
language sql stable security definer set search_path = '' as $$
  with n as (select public._normaliser(t) as base)
  select exists (
    select 1 from public.mots_interdits m, n
     where regexp_replace(n.base, '(.)\1{2,}', '\1', 'g')   ~ ('(^|[^a-z])' || m.mot || '([^a-z]|$)')
        or regexp_replace(n.base, '(.)\1{2,}', '\1\1', 'g') ~ ('(^|[^a-z])' || m.mot || '([^a-z]|$)')
  )
$$;

-- Liens, adresses e-mail, numéros de téléphone : refusés dans les groupes
-- PUBLICS. Des inconnus s'y croisent — et des mineurs : on n'y échange pas de
-- coordonnées. Dans un groupe privé (sur invitation), on se connaît.
create or replace function public._coordonnees(t text) returns boolean
language sql immutable set search_path = '' as $$
  select t ~* '(https?://|www\.|[a-z0-9-]+\.(com|fr|net|org|io|be|ch|ca|es|me|ly|gg|app)(/|\s|$))'
      or t ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
      or regexp_replace(t, '[\s.\-()+]', '', 'g') ~ '[0-9]{8,}'
$$;

create or replace function public._code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- ni 0/O ni 1/I : se dicte sans erreur
  c text;
begin
  loop
    c := '';
    for i in 1..6 loop
      c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.groupes where code = c);
  end loop;
  return c;
end $$;

-- Peut-on se servir des groupes ? Ouverts à tous, ou modérateur pendant
-- l'essai ; règles acceptées ; 13 ans déclarés ; pas banni du jeu.
create or replace function public._peut_participer(u uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  r public.reglages_jeu;
  p public.profils;
begin
  if u is null then return 'non_connecte'; end if;
  select * into r from public.reglages_jeu limit 1;
  if not coalesce(r.groupes_ouverts, false) and not public._moderateur(u) then return 'ferme'; end if;
  select * into p from public.profils where id = u;
  if p.id is null then return 'sans_profil'; end if;
  if p.banni_le is not null then return 'banni'; end if;
  if p.regles_acceptees is null or coalesce(p.regles_version, 0) < r.regles_version or not p.age_ok then return 'regles'; end if;
  return 'ok';
end $$;

-- Le nom de quelqu'un, pour l'écrire DANS un mot du jeu. Une fois exclu, il
-- ne partage plus de groupe avec les autres : leur règle d'accès ne leur
-- laisse plus lire son profil, et « X a été exclu » deviendrait « quelqu'un a
-- été exclu ». On garde donc le nom dans le message lui-même, au moment où il
-- est écrit.
create or replace function public._nom(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select nom from public.profils where id = u
$$;

-- L'heure du serveur en millisecondes : la version d'une photo.
create or replace function public._maintenant_ms() returns bigint
language sql volatile set search_path = '' as $$
  select (extract(epoch from clock_timestamp()) * 1000)::bigint
$$;

-- Une photo du jeu : du JPEG, en texte, ni vide ni trop lourde. Le jeu
-- l'envoie toujours sous cette forme ; tout le reste est refusé.
create or replace function public._photo_valide(p text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(char_length(p) between 200 and 60000
                  and p ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$', false)
$$;

-- Un mot du jeu dans la discussion (« X a rejoint le groupe »).
create or replace function public._annoncer(g uuid, quoi text, d jsonb) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.messages (groupe, auteur, genre, texte, donnees) values (g, null, 'systeme', quoi, coalesce(d, '{}'::jsonb));
  update public.groupes set dernier_message = now() where id = g;
$$;


-- ============================================================================
-- 3. QUI PEUT LIRE QUOI
-- ============================================================================
alter table public.profils          enable row level security;
alter table public.groupes          enable row level security;
alter table public.membres          enable row level security;
alter table public.bannis           enable row level security;
alter table public.messages         enable row level security;
alter table public.messages_caches  enable row level security;
alter table public.signalements     enable row level security;
alter table public.blocages         enable row level security;
alter table public.mots_interdits   enable row level security;

drop policy if exists "son profil et ceux de ses groupes" on public.profils;
create policy "son profil et ceux de ses groupes" on public.profils for select to authenticated
  using (id = auth.uid() or public._partage_un_groupe(auth.uid(), id) or public._moderateur(auth.uid()));

-- Un groupe public se voit (pour le trouver et le rejoindre) ; un privé ne
-- se voit que de ses membres. On y entre par son code, via groupe_par_code().
drop policy if exists "groupes publics et les siens" on public.groupes;
create policy "groupes publics et les siens" on public.groupes for select to authenticated
  using (supprime_le is null and (ouvert or public._membre(id, auth.uid()) or public._moderateur(auth.uid())));

drop policy if exists "les membres de ses groupes" on public.membres;
create policy "les membres de ses groupes" on public.membres for select to authenticated
  using (public._membre(groupe, auth.uid()) or public._moderateur(auth.uid()));
-- CE QUE CHACUN VEUT ENTENDRE D'UN GROUPE NE REGARDE QUE LUI (v317). La
-- table des membres se lit colonne par colonne : toutes, sauf « notifs ». Le
-- jeu reçoit son propre réglage par mes_groupes(), jamais celui des autres.
-- (Une colonne ajoutée plus tard à « membres » devra être nommée ici pour se lire.)
revoke select on public.membres from anon, authenticated;
grant select (groupe, membre, role, rejoint_le, muet_jusqu, lu_jusqu, recu_jusqu) on public.membres to authenticated;

drop policy if exists "les admins voient les bannis" on public.bannis;
create policy "les admins voient les bannis" on public.bannis for select to authenticated
  using (public._role(groupe, auth.uid()) in ('proprietaire','admin') or public._moderateur(auth.uid()));

-- Les messages de ses groupes — moins ceux des gens qu'on a bloqués. C'est
-- le SERVEUR qui les retire : même la diffusion en direct ne les apporte pas.
drop policy if exists "les messages de ses groupes" on public.messages;
create policy "les messages de ses groupes" on public.messages for select to authenticated
  using ((public._membre(groupe, auth.uid()) or public._moderateur(auth.uid()))
         and not public._bloque(auth.uid(), auteur));

drop policy if exists "son propre vote" on public.sondages_votes;
create policy "son propre vote" on public.sondages_votes for select to authenticated
  using (membre = auth.uid());
revoke insert, update, delete on public.sondages_votes from anon, authenticated;
-- (02/01/2027, accord de Taylor) La règle ci-dessus ne sert à rien sans le droit de lire : le jeu relit SON vote.
grant select on public.sondages_votes to authenticated;

drop policy if exists "les textes cachés, pour décider" on public.messages_caches;
create policy "les textes cachés, pour décider" on public.messages_caches for select to authenticated
  using (public._moderateur(auth.uid())
         or exists (select 1 from public.messages m where m.id = message
                     and public._role(m.groupe, auth.uid()) in ('proprietaire','admin')));

drop policy if exists "signalements : modérateurs et admins du groupe" on public.signalements;
create policy "signalements : modérateurs et admins du groupe" on public.signalements for select to authenticated
  using (par = auth.uid() or public._moderateur(auth.uid())
         or (groupe is not null and public._role(groupe, auth.uid()) in ('proprietaire','admin')));

drop policy if exists "ses blocages" on public.blocages;
create policy "ses blocages" on public.blocages for select to authenticated using (par = auth.uid());

-- La liste des mots n'est lue par personne d'autre que le serveur.

-- ET AUCUNE POLITIQUE D'ÉCRITURE, NULLE PART. Deux serrures valent mieux
-- qu'une : on retire aussi les droits d'écriture que Supabase accorde d'office.
revoke insert, update, delete on public.profils, public.groupes, public.membres, public.bannis,
  public.messages, public.messages_caches, public.signalements, public.blocages, public.mots_interdits,
  public.reglages_jeu, public.moderateurs from anon, authenticated;
revoke all on public.mots_interdits from anon, authenticated;
-- (02/01/2027) NI VIDER UNE TABLE, NI Y ACCROCHER QUOI QUE CE SOIT. Supabase accorde aussi d'office « truncate »,
-- « references » et « trigger ». Aucune politique ne protège d'un « truncate », et le jeu n'en a jamais besoin :
-- aucune porte n'y mène aujourd'hui, mais un droit qui ne sert à rien n'a pas à exister. Ce que l'on peut LIRE
-- ne change pas. Retour arrière : « grant truncate, references, trigger on … to anon, authenticated; ».
revoke truncate, references, trigger on public.profils, public.groupes, public.membres, public.bannis,
  public.messages, public.messages_caches, public.signalements, public.blocages, public.reglages_jeu,
  public.moderateurs, public.sondages_votes from anon, authenticated;


-- ============================================================================
-- 4. CE QUE LE TÉLÉPHONE PEUT APPELER
-- ============================================================================
-- Toutes rendent du jsonb : { ok: true, ... } ou { ok: false, erreur: '...' }.
-- Une erreur attendue (mot interdit, trop vite) n'est pas une panne : le jeu
-- la traduit en phrase pour le joueur.

-- (v336) Le jeu relit cet état à chaque ouverture et à l'entrée dans les
-- groupes : c'est là que le serveur note que le joueur est venu (une fois
-- l'heure au plus), puis regarde si l'un de ses groupes a perdu son
-- propriétaire (voir L'ABSENCE DU PROPRIÉTAIRE). Seulement s'il peut se
-- servir des groupes : un compte suspendu ne « vient » pas.
create or replace function public.mon_etat_groupes() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  r public.reglages_jeu;
begin
  if moi is not null and public._peut_participer(moi) = 'ok' then
    insert into public.activite (membre, vu_le) values (moi, now())
      on conflict (membre) do update set vu_le = excluded.vu_le
      where public.activite.vu_le < now() - interval '1 hour';
    perform public._veiller_absences(moi);
  end if;
  select * into r from public.reglages_jeu limit 1;
  return jsonb_build_object(
    'ouverts', coalesce(r.groupes_ouverts, false),
    'moderateur', public._moderateur(moi),
    'participe', public._peut_participer(moi),
    'regles_version', r.regles_version,
    -- Le profil sans sa photo : le jeu a déjà la sienne, et n'a besoin que de
    -- sa version (photo_maj) pour savoir si celle du serveur est à jour.
    'profil', (select to_jsonb(p) - 'banni_le' - 'photo' - 'stats' from public.profils p where p.id = moi),
    -- Ce serveur connaît les photos (v311) : le jeu ne les propose qu'ici.
    'photos', true,
    -- Et les logos (v322) : le jeu ne propose d'en choisir un qu'ici.
    'logos', true,
    -- Et les réponses à un message (v332) : le jeu ne les propose qu'ici —
    -- un serveur d'avant les perdrait en route.
    'reponses', true,
    -- Et la parole de la modération (v334) : un modérateur peut écrire dans
    -- un groupe qu'il n'a pas rejoint. Le jeu ne lui ouvre la barre d'écriture
    -- qu'ici — un serveur d'avant refuserait son message (« pas_membre »).
    'moderation_ecrit', true,
    -- Et la modération pleine (v336) : le mode modération (moderer_membre,
    -- p_moderation) — avec son profil, un modérateur n'a que son rôle ; en
    -- mode modération, il écrit et agit au nom de la modération, aussi dans
    -- ses propres groupes, et sur tous les membres, le propriétaire compris
    -- (v338, voir modo_proprietaire) ; la liste des bannis se lit. Le jeu
    -- n'ouvre tout cela qu'ici.
    'moderation_pleine', true,
    -- Et les parties suivies (v336) : l'invitation dit qui a rejoint, et
    -- qu'elle a commencé. Le jeu ne s'y inscrit qu'ici.
    'parties_suivies', true,
    -- Et l'arrivée des messages (v338) : les coches de WhatsApp — envoyé,
    -- distribué, lu. Le jeu ne lit recu_jusqu, et ne dit « arrivé », qu'ici.
    'distribues', true,
    -- Et la modération maîtresse du propriétaire (v338) : en mode modération,
    -- retirer ou bannir le propriétaire (le groupe passe au suivant, selon la
    -- règle), ou confier le groupe à un membre. Le jeu ne le propose qu'ici.
    'modo_proprietaire', true,
    -- Et le récap des parties de groupe (v339) : chaque joueur inscrit son
    -- score sur l'invitation (resultat_partie). Le jeu ne l'envoie qu'ici.
    'recaps', true,
    -- Et les chiffres d'un joueur (v356) : chacun pose les siens
    -- (poser_stats), et la page d'un membre les montre. Le jeu n'envoie ni
    -- ne lit rien de tel ailleurs qu'ici.
    'stats', true,
    -- La taille d'un groupe (v332) : le jeu la dit quand un groupe est plein.
    'membres_max', 120,
    -- Pour un modérateur : combien de choses attendent une décision (une par
    -- objet signalé, comme dans la file). Le jeu en fait une pastille : c'est
    -- ainsi qu'un signalement arrive jusqu'à lui sans qu'il aille le chercher.
    'a_traiter', case when public._moderateur(moi) then
       (select count(*) from (select distinct s.message, s.cible, s.groupe
                                from public.signalements s where s.traite_le is null) d)
     else 0 end
  );
end $$;

create or replace function public.poser_profil(p_nom text, p_couleur text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); n text := btrim(coalesce(p_nom, ''));
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if char_length(n) < 1 or char_length(n) > 20 then return jsonb_build_object('ok', false, 'erreur', 'nom_longueur'); end if;
  if public._interdit(n) then return jsonb_build_object('ok', false, 'erreur', 'mot_interdit'); end if;
  if coalesce(p_couleur, '') !~ '^#[0-9A-Fa-f]{6}$' then p_couleur := '#4C86E8'; end if;
  insert into public.profils (id, nom, couleur, maj) values (moi, n, p_couleur, now())
  on conflict (id) do update set nom = excluded.nom, couleur = excluded.couleur, maj = now();
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.accepter_regles(p_version int, p_age_ok boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if not coalesce(p_age_ok, false) then return jsonb_build_object('ok', false, 'erreur', 'age'); end if;
  if not exists (select 1 from public.profils where id = moi) then return jsonb_build_object('ok', false, 'erreur', 'sans_profil'); end if;
  update public.profils set regles_acceptees = now(), regles_version = p_version, age_ok = true, maj = now() where id = moi;
  return jsonb_build_object('ok', true);
end $$;

-- v322 : un sixième paramètre, le logo. L'ancienne signature (cinq
-- paramètres) est retirée d'abord : avec deux versions côte à côte, PostgREST
-- ne saurait pas laquelle appeler. Le logo a une valeur par défaut : un jeu
-- resté à une version précédente (qui n'envoie pas p_logo) crée toujours ses
-- groupes.
drop function if exists public.creer_groupe(text, text, boolean, text, int);
create or replace function public.creer_groupe(p_nom text, p_description text, p_ouvert boolean, p_langue text, p_teinte int, p_logo int default 0) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  n text := btrim(coalesce(p_nom, ''));
  d text := btrim(coalesce(p_description, ''));
  g uuid; c text;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  if char_length(n) < 3 or char_length(n) > 40 then return jsonb_build_object('ok', false, 'erreur', 'nom_longueur'); end if;
  if char_length(d) > 160 then return jsonb_build_object('ok', false, 'erreur', 'description_longueur'); end if;
  if public._interdit(n) or public._interdit(d) then return jsonb_build_object('ok', false, 'erreur', 'mot_interdit'); end if;
  if coalesce(p_ouvert, false) and (public._coordonnees(n) or public._coordonnees(d)) then return jsonb_build_object('ok', false, 'erreur', 'coordonnees'); end if;
  -- Des limites qu'un joueur ne croise jamais, et qu'un robot croise tout de suite.
  if (select count(*) from public.groupes where createur = moi and cree_le > now() - interval '1 day') >= 5 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_de_groupes'); end if;
  if (select count(*) from public.membres where membre = moi) >= 30 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_de_groupes'); end if;
  c := public._code();
  insert into public.groupes (nom, description, ouvert, code, langue, teinte, logo, createur, nb_membres, dernier_message)
  values (n, d, coalesce(p_ouvert, false), c,
          case when p_langue in ('fr','en','es') then p_langue else 'fr' end,
          greatest(0, least(7, coalesce(p_teinte, 0))), greatest(0, least(63, coalesce(p_logo, 0))), moi, 1, now())
  returning id into g;
  insert into public.membres (groupe, membre, role) values (g, moi, 'proprietaire');
  perform public._annoncer(g, 'cree', jsonb_build_object('par', moi, 'nom', public._nom(moi)));
  return jsonb_build_object('ok', true, 'id', g, 'code', c);
end $$;

-- Un aperçu avant d'entrer : on tape un code, on voit le nom et le nombre de
-- membres — pas les messages, pas la liste des membres.
create or replace function public.groupe_par_code(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare g public.groupes;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  select * into g from public.groupes where code = upper(btrim(coalesce(p_code, ''))) and supprime_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'erreur', 'code_inconnu'); end if;
  -- La photo voyage ICI avec l'aperçu : un groupe privé n'est lisible que de
  -- ses membres, et celui qui tape le code n'en est pas encore un.
  return jsonb_build_object('ok', true, 'id', g.id, 'nom', g.nom, 'description', g.description,
    'ouvert', g.ouvert, 'nb_membres', g.nb_membres, 'teinte', g.teinte, 'logo', g.logo, 'membre', public._membre(g.id, auth.uid()),
    'photo', g.photo, 'photo_maj', g.photo_maj);
end $$;

create or replace function public.rejoindre_groupe(p_groupe uuid, p_code text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  g public.groupes;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  if p_code is not null and btrim(p_code) <> '' then
    select * into g from public.groupes where code = upper(btrim(p_code)) and supprime_le is null;
  else
    select * into g from public.groupes where id = p_groupe and supprime_le is null;
    -- Sans code, on n'entre QUE dans un groupe public.
    if g.id is not null and not g.ouvert then g := null; end if;
  end if;
  if g.id is null then return jsonb_build_object('ok', false, 'erreur', 'code_inconnu'); end if;
  if public._membre(g.id, moi) then return jsonb_build_object('ok', true, 'id', g.id, 'deja', true); end if;
  if exists (select 1 from public.bannis where groupe = g.id and membre = moi) then
    return jsonb_build_object('ok', false, 'erreur', 'banni_du_groupe'); end if;
  -- CENT VINGT (v332). « Le nombre de personnes maximal par groupe :
  -- quelque chose de cohérent et d'intéressant. » C'était 200, sans que le
  -- jeu sache le dire. Cent vingt : le nombre des disciples réunis après
  -- l'Ascension (Actes 1:15) — une assemblée, pas une foule. Assez pour une
  -- église, une classe, un camp ; assez peu pour que « Vu par » se lise, que
  -- « @tout le monde » reste une sonnette, et que les admins connaissent
  -- chacun.
  if g.nb_membres >= 120 then return jsonb_build_object('ok', false, 'erreur', 'groupe_plein', 'max', 120); end if;
  if (select count(*) from public.membres where membre = moi) >= 30 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_de_groupes'); end if;
  insert into public.membres (groupe, membre, role, lu_jusqu)
  values (g.id, moi, 'membre', coalesce((select max(id) from public.messages where groupe = g.id), 0));
  update public.groupes set nb_membres = nb_membres + 1 where id = g.id;
  perform public._annoncer(g.id, 'rejoint', jsonb_build_object('par', moi, 'nom', public._nom(moi)));
  return jsonb_build_object('ok', true, 'id', g.id);
end $$;

-- (v336) PARTI DEPUIS PLUS DE TROIS MOIS ? Seulement si le serveur l'a vu, et
-- pas depuis quatre-vingt-dix jours (voir « activite ») : sans trace, on ne
-- conclut rien.
create or replace function public._absent(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select a.vu_le < now() - interval '90 days' from public.activite a where a.membre = u), false)
$$;

-- (v336) QUI PREND LA MAIN quand le propriétaire s'en va ou ne vient plus.
-- « Ça ne doit pas se choisir au hasard. » Une règle, toujours la même, dans
-- cet ordre :
--   1. quelqu'un qui vient encore (pas absent depuis trois mois) ;
--   2. pas suspendu des groupes par la modération, pas en sourdine ;
--   3. un admin plutôt qu'un simple membre ;
--   4. le plus ancien dans le groupe — et, à la seconde près, toujours le même.
create or replace function public._successeur(g uuid, partant uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.membre from public.membres m left join public.profils p on p.id = m.membre
   where m.groupe = g and m.membre <> partant
   order by public._absent(m.membre) asc,
            (p.banni_le is not null) asc,
            (m.muet_jusqu is not null and m.muet_jusqu > now()) asc,
            (m.role = 'admin') desc,
            m.rejoint_le asc, m.membre asc
   limit 1
$$;

-- Quitter. Le propriétaire qui part passe la main au suivant, selon la règle
-- (_successeur) ; un groupe vide s'éteint.
create or replace function public._passer_la_main(g uuid, partant uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare suivant uuid := public._successeur(g, partant);
begin
  if suivant is null then
    update public.groupes set supprime_le = now() where id = g;
  else
    update public.membres set role = 'proprietaire', muet_jusqu = null where groupe = g and membre = suivant;
  end if;
end $$;

-- ===== (v336) L'ABSENCE DU PROPRIÉTAIRE =====
-- Un groupe ne change de main que de deux façons : son propriétaire le cède
-- ou s'en va — ou il ne vient plus. Jamais par la modération. Un propriétaire
-- que le serveur n'a pas vu depuis quatre-vingt-dix jours laisse son groupe
-- au suivant (_successeur), s'il y a quelqu'un qui vient encore, n'est ni
-- suspendu ni en sourdine ; sinon rien ne bouge. Il en reste admin : revenu,
-- il retrouve son groupe en membre de confiance. La discussion le dit :
-- « Le groupe passe à Chloé : sans nouvelles de Benoît depuis trois mois. »
-- Le passage se fait à la première visite d'un membre (mon_etat_groupes) :
-- pas de tâche planifiée à installer, et rien ne bouge tant que personne ne
-- vient. Deux membres au même instant : un seul passage (le second ne trouve
-- plus de propriétaire absent à remplacer).
create or replace function public._veiller_absences(u uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare x record; suivant uuid;
begin
  for x in select p.groupe, p.membre as proprio
             from public.membres moi
             join public.membres p on p.groupe = moi.groupe and p.role = 'proprietaire' and p.membre <> u
             join public.groupes g on g.id = moi.groupe and g.supprime_le is null
            where moi.membre = u and public._absent(p.membre)
  loop
    suivant := public._successeur(x.groupe, x.proprio);
    if suivant is null or public._absent(suivant)
       or exists (select 1 from public.profils where id = suivant and banni_le is not null)
       or exists (select 1 from public.membres where groupe = x.groupe and membre = suivant and muet_jusqu > now()) then
      continue;
    end if;
    update public.membres set role = 'admin' where groupe = x.groupe and membre = x.proprio and role = 'proprietaire';
    if not found then continue; end if;
    update public.membres set role = 'proprietaire', muet_jusqu = null where groupe = x.groupe and membre = suivant;
    perform public._annoncer(x.groupe, 'proprietaire', jsonb_build_object('qui', suivant, 'nom', public._nom(suivant),
                                                                         'absence', true, 'ancien', public._nom(x.proprio)));
  end loop;
end $$;

-- (v336) Le groupe sait qui le garde désormais : « Chloé est maintenant
-- propriétaire du groupe », après le départ de l'ancien.
-- Rien si le groupe s'est éteint avec lui (personne d'autre n'y était).
create or replace function public._annoncer_proprietaire(g uuid, ancien uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare qui uuid;
begin
  select m.membre into qui from public.membres m join public.groupes x on x.id = m.groupe and x.supprime_le is null
   where m.groupe = g and m.role = 'proprietaire' and m.membre <> ancien limit 1;
  if qui is not null then perform public._annoncer(g, 'proprietaire', jsonb_build_object('qui', qui, 'nom', public._nom(qui))); end if;
end $$;

create or replace function public.quitter_groupe(p_groupe uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); r text := public._role(p_groupe, moi);
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if r is null then return jsonb_build_object('ok', true); end if;
  if r = 'proprietaire' then perform public._passer_la_main(p_groupe, moi); end if;
  delete from public.membres where groupe = p_groupe and membre = moi;
  update public.groupes set nb_membres = greatest(0, nb_membres - 1) where id = p_groupe;
  perform public._annoncer(p_groupe, 'parti', jsonb_build_object('par', moi, 'nom', public._nom(moi)));
  if r = 'proprietaire' then perform public._annoncer_proprietaire(p_groupe, moi); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ENVOYER. Toutes les vérifications ont lieu ICI, sur le serveur : un
-- téléphone modifié ne contourne rien.
create or replace function public.envoyer_message(p_groupe uuid, p_texte text, p_genre text, p_donnees jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  t text := btrim(coalesce(p_texte, ''));
  genre text := coalesce(p_genre, 'texte');
  d jsonb := '{}'::jsonb;
  m public.membres;
  g public.groupes;
  dernier timestamptz;
  id_ bigint;
  ouverte bigint;
  nommes jsonb;
  rep bigint;
  moderation boolean := false;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  select * into m from public.membres where groupe = p_groupe and membre = moi;
  if m.groupe is null then
    -- LA MODÉRATION ÉCRIT DANS UN GROUPE QU'ELLE N'A PAS REJOINT (v334).
    -- « Avoir la possibilité d'écrire dans un groupe lorsqu'on n'est pas
    -- dedans mais qu'on est modérateur. » Un modérateur du jeu, qui peut déjà
    -- tout lire, peut y écrire : du TEXTE seulement (jamais une partie), aux
    -- mêmes règles que tout le monde (débit, mots, coordonnées). Son message
    -- porte la marque « moderation » : chez les membres, il est signé
    -- « Modération », pas du nom de la personne — c'est la modération qui
    -- parle, et c'est elle qu'on doit reconnaître.
    if not public._moderateur(moi) or genre <> 'texte' then
      return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
    moderation := true;
  elsif genre = 'texte' and p_donnees is not null and p_donnees->'moderation' = 'true'::jsonb
        and public._moderateur(moi) then
    -- (v336) LA MODÉRATION PARLE AUSSI DANS SES PROPRES GROUPES. « Je veux
    -- pouvoir écrire dans les groupes avec le truc de modération, même si je
    -- suis déjà présent dans le groupe. » Un modérateur membre choisit,
    -- message par message, au nom de qui il écrit : le téléphone le dit
    -- (donnees.moderation), et le serveur ne le croit que d'un modérateur,
    -- pour du texte. La marque d'un autre membre reste ignorée : son message
    -- part à son nom, comme avant.
    moderation := true;
  end if;
  -- La sourdine est celle des admins du groupe : elle ne fait pas taire la
  -- modération (v336).
  if not moderation and m.muet_jusqu is not null and m.muet_jusqu > now() then
    return jsonb_build_object('ok', false, 'erreur', 'muet', 'jusqu', m.muet_jusqu); end if;
  select * into g from public.groupes where id = p_groupe and supprime_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'erreur', 'groupe_ferme'); end if;
  -- Le débit : une seconde entre deux messages, vingt par minute, cinq cents par jour.
  select max(cree_le) into dernier from public.messages where auteur = moi;
  if dernier is not null and dernier > now() - interval '1 second' then
    return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
  if (select count(*) from public.messages where auteur = moi and cree_le > now() - interval '1 minute') >= 20
     or (select count(*) from public.messages where auteur = moi and cree_le > now() - interval '1 day') >= 500 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
  if genre = 'texte' then
    if char_length(t) < 1 then return jsonb_build_object('ok', false, 'erreur', 'vide'); end if;
    if char_length(t) > 500 then return jsonb_build_object('ok', false, 'erreur', 'trop_long'); end if;
    if public._interdit(t) then return jsonb_build_object('ok', false, 'erreur', 'mot_interdit'); end if;
    if g.ouvert and public._coordonnees(t) then return jsonb_build_object('ok', false, 'erreur', 'coordonnees'); end if;
    -- LES MENTIONS (v317). « Le @ et le nom de la personne, ou @tout le
    -- monde pour notifier tout le monde — réservé à un certain grade dans le
    -- groupe, pas que tout le monde puisse faire n'importe quoi. »
    -- Le téléphone dit qui il nomme ; le serveur ne garde que des membres du
    -- groupe (jamais soi-même), chacun une fois, douze au plus. « @tout le
    -- monde » n'appartient qu'aux admins du groupe (et aux modérateurs du
    -- jeu), et trois fois par heure au plus dans un groupe : c'est une
    -- sonnette, pas un haut-parleur.
    if p_donnees is not null and jsonb_typeof(p_donnees->'mentions') = 'array' then
      select coalesce(jsonb_agg(x.membre::text), '[]'::jsonb) into nommes
        from public.membres x
       where x.groupe = p_groupe and x.membre <> moi
         and x.membre::text in (select e from jsonb_array_elements_text(p_donnees->'mentions') e limit 12);
      if jsonb_array_length(nommes) > 0 then d := d || jsonb_build_object('mentions', nommes); end if;
    end if;
    if p_donnees is not null and p_donnees->'tous' = 'true'::jsonb then
      if not (m.role in ('proprietaire','admin') or public._moderateur(moi)) then
        return jsonb_build_object('ok', false, 'erreur', 'tous_reserve'); end if;
      if (select count(*) from public.messages x
           where x.groupe = p_groupe and x.genre = 'texte' and x.donnees->'tous' = 'true'::jsonb
             and x.cree_le > now() - interval '1 hour') >= 3 then
        return jsonb_build_object('ok', false, 'erreur', 'tous_trop_souvent'); end if;
      d := d || jsonb_build_object('tous', true);
    end if;
    -- RÉPONDRE À UN MESSAGE (v332). « Cliquer sur un message pour y répondre
    -- directement. » Le téléphone dit à quel message il répond ; le serveur
    -- ne garde la référence que si c'est bien un message de CE groupe,
    -- visible (ni masqué, ni supprimé), et pas une ligne du jeu. Sinon le
    -- message part sans elle : on ne cite jamais ce qu'on ne peut plus lire.
    if p_donnees is not null and coalesce(p_donnees->>'reponse', '') ~ '^[0-9]{1,18}$' then
      select x.id into rep from public.messages x
       where x.id = (p_donnees->>'reponse')::bigint and x.groupe = p_groupe
         and x.genre in ('texte','partie','sondage') and not coalesce(x.masque, false) and x.supprime_le is null;
      if rep is not null then d := d || jsonb_build_object('reponse', rep); end if;
    end if;
  elsif genre = 'partie' then
    -- Une invitation à jouer : seulement le code d'un salon en ligne. Aucun
    -- texte libre ne passe par là.
    if coalesce(p_donnees->>'code', '') !~ '^[A-Z0-9]{4,8}$' then return jsonb_build_object('ok', false, 'erreur', 'partie_invalide'); end if;
    -- UNE PARTIE À LA FOIS (v314). « Que l'utilisateur ne puisse pas créer
    -- trop de parties à la chaîne : qu'il ferme sa partie ou qu'il la
    -- termine avant d'en créer une autre. » La précédente doit avoir été
    -- fermée (fermer_partie) ; passé quarante-cinq minutes, elle ne compte
    -- plus — un téléphone éteint en pleine partie ne bloque personne.
    -- (« x. » partout : la fonction a sa propre variable « genre ».)
    select x.id into ouverte from public.messages x
     where x.auteur = moi and x.genre = 'partie' and x.supprime_le is null
       and not coalesce((x.donnees->>'fermee')::boolean, false)
       and x.cree_le > now() - interval '45 minutes'
     order by x.id desc limit 1;
    if ouverte is not null then
      return jsonb_build_object('ok', false, 'erreur', 'partie_en_cours', 'message', ouverte); end if;
    -- Et jamais en rafale : cinq secondes entre deux parties, trente par
    -- heure — rejouer juste après une partie reste naturel, une boucle
    -- « lancer, fermer, lancer » ne l'est pas.
    if exists (select 1 from public.messages x where x.auteur = moi and x.genre = 'partie' and x.cree_le > now() - interval '5 seconds')
       or (select count(*) from public.messages x where x.auteur = moi and x.genre = 'partie' and x.cree_le > now() - interval '1 hour') >= 30 then
      return jsonb_build_object('ok', false, 'erreur', 'parties_trop_vite'); end if;
    t := '';
    d := jsonb_build_object('code', p_donnees->>'code');
  elsif genre = 'sondage' then
    -- (v424) UN SONDAGE : une question, de deux à quatre réponses, et — si
    -- l'auteur en marque une — la bonne : le sondage devient alors une
    -- question de quiz pour le groupe. Les mêmes règles que le texte (mots,
    -- coordonnées dans un public), et jamais en rafale : cinq secondes entre
    -- deux sondages, dix par heure.
    t := btrim(coalesce(p_donnees->>'q', ''));
    if char_length(t) < 3 or char_length(t) > 140 then return jsonb_build_object('ok', false, 'erreur', 'sondage_invalide'); end if;
    if jsonb_typeof(p_donnees->'o') <> 'array' or jsonb_array_length(p_donnees->'o') not between 2 and 4 then
      return jsonb_build_object('ok', false, 'erreur', 'sondage_invalide'); end if;
    select coalesce(jsonb_agg(btrim(e) order by k), '[]'::jsonb) into nommes
      from jsonb_array_elements_text(p_donnees->'o') with ordinality as x(e, k);
    if exists (select 1 from jsonb_array_elements_text(nommes) e where char_length(e) < 1 or char_length(e) > 60) then
      return jsonb_build_object('ok', false, 'erreur', 'sondage_invalide'); end if;
    if public._interdit(t) or exists (select 1 from jsonb_array_elements_text(nommes) e where public._interdit(e)) then
      return jsonb_build_object('ok', false, 'erreur', 'mot_interdit'); end if;
    if g.ouvert and (public._coordonnees(t) or exists (select 1 from jsonb_array_elements_text(nommes) e where public._coordonnees(e))) then
      return jsonb_build_object('ok', false, 'erreur', 'coordonnees'); end if;
    if exists (select 1 from public.messages x where x.auteur = moi and x.genre = 'sondage' and x.cree_le > now() - interval '5 seconds')
       or (select count(*) from public.messages x where x.auteur = moi and x.genre = 'sondage' and x.cree_le > now() - interval '1 hour') >= 10 then
      return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
    d := jsonb_build_object('q', t, 'o', nommes,
           'n', (select jsonb_agg(0) from generate_series(1, jsonb_array_length(nommes))));
    if coalesce(p_donnees->>'b', '') ~ '^[0-3]$' and (p_donnees->>'b')::int < jsonb_array_length(nommes) then
      d := d || jsonb_build_object('b', (p_donnees->>'b')::int); end if;
  else
    return jsonb_build_object('ok', false, 'erreur', 'genre');
  end if;
  if moderation then d := d || jsonb_build_object('moderation', true); end if;
  insert into public.messages (groupe, auteur, genre, texte, donnees) values (p_groupe, moi, genre, t, d) returning id into id_;
  update public.groupes set dernier_message = now() where id = p_groupe;
  update public.membres set lu_jusqu = id_, recu_jusqu = greatest(recu_jusqu, id_) where groupe = p_groupe and membre = moi;
  return jsonb_build_object('ok', true, 'id', id_);
end $$;

-- (v424) VOTER À UN SONDAGE. Un membre du groupe (pas la modération de
-- l'extérieur : un sondage se vit dedans), un choix parmi les réponses. Un
-- sondage simple se revote ; une question de quiz (une bonne réponse
-- marquée), non : la première réponse compte. Les comptes, recalculés,
-- repartent dans le message : le direct les apporte à tout le groupe.
create or replace function public.voter_sondage(p_message bigint, p_choix int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  x public.messages;
  nb int;
  avant int;
  comptes jsonb;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  select * into x from public.messages where id = p_message;
  if x.id is null or x.genre <> 'sondage' or x.supprime_le is not null or coalesce(x.masque, false) then
    return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if not public._membre(x.groupe, moi) then return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
  nb := jsonb_array_length(coalesce(x.donnees->'o', '[]'::jsonb));
  if p_choix is null or p_choix < 0 or p_choix >= nb then return jsonb_build_object('ok', false, 'erreur', 'choix'); end if;
  select v.choix into avant from public.sondages_votes v where v.message = p_message and v.membre = moi;
  if avant is not null and x.donnees ? 'b' then
    return jsonb_build_object('ok', false, 'erreur', 'deja', 'choix', avant); end if;
  insert into public.sondages_votes (message, membre, choix) values (p_message, moi, p_choix)
    on conflict (message, membre) do update set choix = excluded.choix, le = now();
  select jsonb_agg((select count(*) from public.sondages_votes v where v.message = p_message and v.choix = k) order by k)
    into comptes from generate_series(0, nb - 1) k;
  update public.messages set donnees = donnees || jsonb_build_object('n', comptes) where id = p_message;
  return jsonb_build_object('ok', true, 'choix', p_choix, 'n', comptes);
end $$;

-- FERMER SA PARTIE (v314) : celui qui l'a lancée, et lui seul. La bulle de
-- l'invitation dit alors « Partie terminée » chez tout le monde (le direct
-- apporte le changement), et il peut en lancer une autre.
create or replace function public.fermer_partie(p_message bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m public.messages;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  select * into m from public.messages where id = p_message;
  if m.id is null or m.genre <> 'partie' then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if m.auteur is distinct from moi then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if not coalesce((m.donnees->>'fermee')::boolean, false) then
    update public.messages set donnees = donnees || jsonb_build_object('fermee', true) where id = p_message;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ===== (v336) QUI A REJOINT LA PARTIE =====
-- « Quand un joueur crée une partie, il faut un message comme quoi il a
-- lancé une partie, et les joueurs qui rejoignent ensuite : de cette façon,
-- les autres peuvent décider d'entrer ou pas. » L'invitation dit maintenant
-- qui est déjà dans le salon. Chaque membre qui y entre s'y inscrit lui-même
-- — son nom vient d'ici, pas de son téléphone — et s'en retire s'il ressort
-- avant le départ (p_venu = false). Celui qui a lancé la partie n'est pas
-- « venu » : c'est déjà lui que l'invitation nomme. Douze noms au plus.
-- Une partie commencée, terminée ou vieille de plus de quarante-cinq minutes
-- ne se rejoint plus. Le direct porte chaque changement à tous les membres :
-- c'est une mise à jour du message, qui ne sonne jamais.
create or replace function public.venir_partie(p_message bigint, p_venu boolean) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); x public.messages; l jsonb; deja boolean;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  select * into x from public.messages where id = p_message;
  if x.id is null or x.genre <> 'partie' or x.supprime_le is not null then
    return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if not public._membre(x.groupe, moi) then return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
  if x.auteur = moi then return jsonb_build_object('ok', true); end if;
  if coalesce((x.donnees->>'fermee')::boolean, false) or coalesce((x.donnees->>'lancee')::boolean, false)
     or x.cree_le < now() - interval '45 minutes' then
    return jsonb_build_object('ok', false, 'erreur', 'partie_finie'); end if;
  select coalesce(jsonb_agg(e), '[]'::jsonb) into l
    from jsonb_array_elements(coalesce(x.donnees->'venus', '[]'::jsonb)) e where e->>'id' is distinct from moi::text;
  -- Rien ne change (déjà inscrit, ou déjà retiré) : rien ne s'écrit, rien ne
  -- part en direct, et qui revient garde sa place dans la liste.
  deja := jsonb_array_length(l) < jsonb_array_length(coalesce(x.donnees->'venus', '[]'::jsonb));
  if coalesce(p_venu, true) = deja then return jsonb_build_object('ok', true); end if;
  if coalesce(p_venu, true) then
    if jsonb_array_length(l) >= 12 then return jsonb_build_object('ok', true); end if;
    l := l || jsonb_build_array(jsonb_build_object('id', moi, 'nom', coalesce(public._nom(moi), '')));
  end if;
  update public.messages set donnees = coalesce(donnees, '{}'::jsonb) || jsonb_build_object('venus', l) where id = x.id;
  return jsonb_build_object('ok', true);
end $$;

-- LA PARTIE COMMENCE (v336) : celui qui l'a lancée, et lui seul, le dit au
-- départ. La liste ne bouge plus, et l'invitation ne se rejoint plus — un
-- salon dont la partie est partie n'accueille personne.
create or replace function public.commencer_partie(p_message bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); x public.messages;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  select * into x from public.messages where id = p_message;
  if x.id is null or x.genre <> 'partie' then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if x.auteur is distinct from moi then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if not coalesce((x.donnees->>'fermee')::boolean, false) and not coalesce((x.donnees->>'lancee')::boolean, false) then
    update public.messages set donnees = donnees || jsonb_build_object('lancee', true) where id = x.id;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- ===== (v339) LE RÉCAP D'UNE PARTIE DE GROUPE =====
-- « Pour les parties dans les groupes, une fois la partie terminée, qu'on
-- puisse cliquer dessus pour avoir un récap de la partie, qui a gagné. »
-- Chaque joueur, en finissant ses questions, inscrit SON score sur
-- l'invitation — jamais celui d'un autre : celui qui l'a lancée, ou un
-- « venu » (venir_partie). Une seule fois, pour la première partie
-- (« Rejouer », dans le même salon, n'y touche plus) ; trois heures au plus
-- après l'invitation. Un score se tient dans la partie : pas plus de bonnes
-- réponses que de questions, pas plus de 30 points par question (la plus
-- difficile). Le nombre de questions, le testament et le livre viennent du
-- premier qui finit — la même partie pour tous. Le direct porte le récap à
-- tous les membres : une mise à jour du message, qui ne sonne jamais. Le
-- calcul se fait dans l'UPDATE même : deux joueurs qui finissent ensemble
-- ne s'effacent pas l'un l'autre.
create or replace function public.resultat_partie(p_message bigint, p_points int, p_bonnes int, p_total int, p_theme text, p_livre text)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); x public.messages;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  select * into x from public.messages where id = p_message;
  if x.id is null or x.genre <> 'partie' or x.supprime_le is not null then
    return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if not public._membre(x.groupe, moi) then return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
  if not (x.auteur = moi or exists (select 1 from jsonb_array_elements(coalesce(x.donnees->'venus', '[]'::jsonb)) e
                                      where e->>'id' = moi::text)) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if x.cree_le < now() - interval '3 hours' then return jsonb_build_object('ok', false, 'erreur', 'partie_finie'); end if;
  if p_total is null or p_total < 1 or p_total > 60 or p_bonnes is null or p_bonnes < 0 or p_bonnes > p_total
     or p_points is null or p_points < 0 or p_points > p_total * 30 then
    return jsonb_build_object('ok', false, 'erreur', 'valeur'); end if;
  if coalesce(x.donnees->'scores', '{}'::jsonb) ? moi::text then return jsonb_build_object('ok', true, 'deja', true); end if;
  update public.messages
     set donnees = coalesce(donnees, '{}'::jsonb)
                 || jsonb_build_object('scores', coalesce(donnees->'scores', '{}'::jsonb)
                                                 || jsonb_build_object(moi::text, jsonb_build_array(p_points, p_bonnes)))
                 || case when coalesce(donnees, '{}'::jsonb) ? 'total' then '{}'::jsonb
                         else jsonb_strip_nulls(jsonb_build_object(
                                'total', p_total,
                                'theme', case when p_theme in ('tout','at','nt') then p_theme end,
                                'livre', case when char_length(coalesce(p_livre, '')) between 1 and 40
                                               and p_livre !~ '[<>&"]' then p_livre end)) end
   where id = x.id and not (coalesce(donnees->'scores', '{}'::jsonb) ? moi::text);
  return jsonb_build_object('ok', true);
end $$;

-- CE QUE JE VEUX ENTENDRE D'UN GROUPE (v317) : tout, seulement les
-- mentions, ou rien. Chacun pour soi, sans que les autres le sachent.
create or replace function public.regler_notifs(p_groupe uuid, p_notifs text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if coalesce(p_notifs, '') not in ('tout','mentions','rien') then return jsonb_build_object('ok', false, 'erreur', 'valeur'); end if;
  update public.membres set notifs = p_notifs where groupe = p_groupe and membre = moi;
  if not found then return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
  return jsonb_build_object('ok', true, 'notifs', p_notifs);
end $$;

create or replace function public.marquer_lu(p_groupe uuid, p_message bigint) returns void
language sql volatile security definer set search_path = '' as $$
  update public.membres set lu_jusqu = greatest(lu_jusqu, coalesce(p_message, 0)),
                            recu_jusqu = greatest(recu_jusqu, coalesce(p_message, 0))
   where groupe = p_groupe and membre = auth.uid();
$$;

-- (v338) ARRIVÉ SUR CE TÉLÉPHONE, PAS ENCORE LU : un message reçu en direct
-- dans un groupe qu'on ne regarde pas. Jamais au-delà du dernier message qui
-- existe vraiment dans ce groupe. Rend « change » : le jeu ne prévient les
-- autres que si quelque chose a avancé.
create or replace function public.marquer_recu(p_groupe uuid, p_message bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare n bigint;
begin
  select max(x.id) into n from public.messages x where x.groupe = p_groupe and x.id <= coalesce(p_message, 0);
  if n is null then return jsonb_build_object('ok', true, 'change', false); end if;
  update public.membres set recu_jusqu = n where groupe = p_groupe and membre = auth.uid() and recu_jusqu < n;
  return jsonb_build_object('ok', true, 'change', found);
end $$;

-- (v338) TOUT CE QUI EST ARRIVÉ À L'OUVERTURE DU JEU : la liste des groupes
-- vient d'apporter le dernier message de chacun. Rend les groupes où l'arrivée
-- a avancé, pour que le jeu prévienne ceux qui y ont écrit.
create or replace function public.marquer_recus() returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); l jsonb;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'connexion'); end if;
  with d as (
    select mb.groupe, (select max(x.id) from public.messages x where x.groupe = mb.groupe) as dernier
      from public.membres mb where mb.membre = moi
  ), u as (
    update public.membres mb set recu_jusqu = d.dernier
      from d where mb.groupe = d.groupe and mb.membre = moi and d.dernier is not null and mb.recu_jusqu < d.dernier
    returning mb.groupe
  )
  select coalesce(jsonb_agg(u.groupe), '[]'::jsonb) into l from u;
  return jsonb_build_object('ok', true, 'groupes', l);
end $$;

-- SUPPRIMER un message : son auteur, un admin du groupe, un modérateur. Le
-- message reste à sa place (« message supprimé »), vidé de son contenu.
-- (v343) « Lorsque quelqu'un envoie un message, il ne peut pas être supprimé
-- par n'importe qui. » Son message, chacun le supprime ; celui d'un autre, la
-- modération seule. Les admins d'un groupe ne le peuvent plus : ils ont la
-- sourdine, l'exclusion et le signalement (trois signalements masquent).
create or replace function public.supprimer_message(p_message bigint) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid(); m public.messages;
begin
  select * into m from public.messages where id = p_message;
  if m.id is null then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if not (m.auteur = moi or public._moderateur(moi)) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  -- (v424) QUI L'A SUPPRIMÉ. « Le message supprimé dit par qui, modération
  -- comprise. » Le texte part toujours ; il reste une ligne : « Benoît a
  -- supprimé un message », ou « La modération a supprimé un message de
  -- Benoît » — jamais le nom de la personne qui modère.
  update public.messages set texte = '', supprime_le = now(),
         donnees = case when m.auteur is distinct from moi then jsonb_build_object('moderation', true)
                        else jsonb_build_object('par', moi, 'nom', public._nom(moi)) end
   where id = p_message;
  delete from public.messages_caches where message = p_message;
  delete from public.sondages_votes where message = p_message;
  return jsonb_build_object('ok', true);
end $$;

-- MASQUER (interne) : le texte part en lieu sûr, le message reste à sa place.
create or replace function public._masquer(p_message bigint) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare m public.messages;
begin
  select * into m from public.messages where id = p_message;
  if m.id is null or m.masque then return; end if;
  if m.texte <> '' then
    insert into public.messages_caches (message, texte) values (m.id, m.texte) on conflict (message) do nothing;
  end if;
  update public.messages set masque = true, texte = '' where id = m.id;
end $$;

-- SIGNALER. Un message, un membre, ou un groupe entier. TROIS personnes
-- différentes qui signalent le même message suffisent à le masquer tout de
-- suite, sans attendre personne : la modération décidera ensuite, mais le
-- contenu ne reste pas affiché en attendant.
create or replace function public.signaler(p_message bigint, p_cible uuid, p_groupe uuid, p_raison text, p_details text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  m public.messages;
  g uuid := p_groupe;
  v_cible uuid := p_cible;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if p_raison not in ('harcelement','inapproprie','spam','danger','photo','nom','usurpation','autre') then return jsonb_build_object('ok', false, 'erreur', 'raison'); end if;
  if (select count(*) from public.signalements where par = moi and cree_le > now() - interval '1 day') >= 30 then
    return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
  if p_message is not null then
    select * into m from public.messages where id = p_message;
    if m.id is null or not public._membre(m.groupe, moi) then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
    g := m.groupe; v_cible := m.auteur;
  elsif g is not null and not (public._membre(g, moi) or exists (select 1 from public.groupes where id = g and ouvert)) then
    return jsonb_build_object('ok', false, 'erreur', 'introuvable');
  end if;
  if exists (select 1 from public.signalements where par = moi and message is not distinct from p_message
              and cible is not distinct from v_cible and groupe is not distinct from g and traite_le is null) then
    return jsonb_build_object('ok', true, 'deja', true);
  end if;
  insert into public.signalements (par, groupe, message, cible, raison, details)
  values (moi, g, p_message, v_cible, p_raison, left(coalesce(p_details, ''), 300));
  if p_message is not null and
     (select count(distinct par) from public.signalements where message = p_message and traite_le is null) >= 3 then
    perform public._masquer(p_message);
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- (v335) UN SIGNALEMENT PRÉVIENT LA MODÉRATION. « Vérifie aussi que je
-- reçois bien les notifs sur la modération. » Un signalement attendait que le
-- modérateur ouvre le jeu et voie la pastille du bouclier. Chaque nouveau
-- signalement appelle maintenant la fonction « rappels », avec la même clé
-- interne que les messages (notifications/installer.sql) : c'est elle qui
-- prévient les téléphones des modérateurs. L'appel part de pg_net, en
-- arrière-plan : RIEN ici ne peut faire échouer le signalement — sans pg_net,
-- sans clé, sur une panne, on se tait.
create or replace function public._signalement_a_prevenir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if to_regnamespace('net') is not null and to_regclass('public.rappels_reglage') is not null then
    begin
      perform net.http_post(
        url     := 'https://chyuckryusxzssezesuw.supabase.co/functions/v1/rappels',
        headers := jsonb_build_object('Content-Type', 'application/json',
                                      'x-rappels', (select cle from public.rappels_reglage where id = 1)),
        body    := jsonb_build_object('signalement', new.id),
        timeout_milliseconds := 25000);
    exception when others then
      null;   -- une notification ne vaut pas un signalement perdu
    end;
  end if;
  return new;
end $$;
revoke all on function public._signalement_a_prevenir() from public, anon, authenticated;
drop trigger if exists signalement_a_prevenir on public.signalements;
create trigger signalement_a_prevenir after insert on public.signalements
  for each row execute function public._signalement_a_prevenir();

create or replace function public.bloquer(p_cible uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if p_cible is null or p_cible = moi then return jsonb_build_object('ok', false, 'erreur', 'cible'); end if;
  insert into public.blocages (par, bloque) values (moi, p_cible) on conflict do nothing;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.debloquer(p_cible uuid) returns jsonb
language sql volatile security definer set search_path = '' as $$
  delete from public.blocages where par = auth.uid() and bloque = p_cible;
  select jsonb_build_object('ok', true);
$$;

-- MODÉRER UN MEMBRE. Le propriétaire peut tout ; un admin peut faire taire,
-- exclure ou bannir un simple membre, jamais un autre admin ni le
-- propriétaire. Seul le propriétaire nomme ou retire un admin.
-- ===== (v336) LE MODE MODÉRATION =====
-- « Vu que je suis modérateur, je me demande s'il n'est pas juste d'avoir
-- des permissions qu'en modération, et pas simplement avec mon profil
-- classique. » Si : un modérateur n'agit au-delà de son rôle dans le groupe
-- que s'il le dit (p_moderation — le jeu le dit en mode modération). Sans
-- cela, son compte n'est qu'un membre comme les autres. Un jeu d'avant ne le
-- dit jamais : il n'a plus que son rôle.
drop function if exists public.moderer_membre(uuid, uuid, text, int);
create or replace function public.moderer_membre(p_groupe uuid, p_membre uuid, p_action text, p_minutes int, p_moderation boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  mon_role text := public._role(p_groupe, moi);
  son_role text := public._role(p_groupe, p_membre);
  modo boolean := coalesce(p_moderation, false) and public._moderateur(moi);
  permis boolean;
  d jsonb;
  suivant uuid;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if p_membre = moi then return jsonb_build_object('ok', false, 'erreur', 'soi_meme'); end if;
  if coalesce(p_action, '') not in ('muet','parler','exclure','bannir','debannir','promouvoir','retrograder','ceder') then
    return jsonb_build_object('ok', false, 'erreur', 'action'); end if;
  -- CE QUE SON RÔLE DANS LE GROUPE PERMET, sans la modération. Le propriétaire
  -- agit sur tous les autres ; un admin, sur les simples membres — (v329) comme
  -- sur WhatsApp, il en nomme d'autres admins ; retirer le rôle d'un admin et
  -- (v329) céder le groupe restent au propriétaire, qui en reste admin.
  permis := coalesce(case
    when p_action in ('retrograder','ceder') then mon_role = 'proprietaire'
    when p_action = 'debannir' then mon_role in ('proprietaire','admin')
    when mon_role = 'proprietaire' then true
    when mon_role = 'admin' then coalesce(son_role, 'membre') = 'membre'
    else false end, false);
  -- ===== (v336) UN GROUPE NE CHANGE DE MAIN QUE PAR SON PROPRIÉTAIRE, OU
  -- PAR SON ABSENCE =====
  -- « Il sera changé de propriétaire, mais que par inactivité, pas par la
  -- modération. » Le propriétaire cède son groupe ou s'en va ; s'il ne vient
  -- plus, le groupe passe au suivant (voir L'ABSENCE DU PROPRIÉTAIRE).
  -- Aucun membre, aucun admin ne le donne, ne le retire ni ne le bannit.
  -- ===== (v338) SAUF LA MODÉRATION, QUI A LE DERNIER MOT =====
  -- « Lorsque j'agis au nom de la modération, je dois pouvoir avoir le plein
  -- contrôle sur le propriétaire du groupe : là, je ne peux rien faire à part
  -- le mettre en sourdine. » En mode modération — et seulement là —, un
  -- modérateur retire ou bannit le propriétaire comme n'importe qui : le
  -- groupe passe au suivant, selon la règle de toujours (_successeur), et la
  -- discussion dit les deux ; ou il le confie à un membre de son choix
  -- (« ceder ») : l'ancien propriétaire en reste admin. Un groupe sans
  -- personne d'autre ne se retire pas à son propriétaire (« seul ») : c'est
  -- le supprimer, et ça se fait par son nom.
  if p_action = 'ceder' and mon_role is distinct from 'proprietaire' and not modo then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if son_role = 'proprietaire' and p_action in ('exclure','bannir') then
    if not modo then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
    suivant := public._successeur(p_groupe, p_membre);
    if suivant is null then return jsonb_build_object('ok', false, 'erreur', 'seul'); end if;
  end if;
  -- ===== (v336) LA MODÉRATION AGIT PARTOUT, ET LE DIT =====
  -- « Vérifie les possibilités que j'ai au niveau des droits — retirer,
  -- nommer administrateur, etc. — sur les groupes, en sachant que je suis
  -- dans la modération : je veux que tout soit cohérent. » En mode
  -- modération, un modérateur agit dans tout groupe, qu'il en soit membre ou
  -- non, sur tous ses membres : sourdine (le propriétaire compris), rôle
  -- d'admin, retrait, bannissement. Et tout ce qu'il fait alors, c'est la
  -- modération qui le fait : la ligne de la discussion le dit (« La
  -- modération a retiré… »), jamais avec son nom — sauf céder son groupe,
  -- qui reste le geste d'un propriétaire.
  if not permis and not modo then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  d := jsonb_build_object('qui', p_membre, 'nom', public._nom(p_membre));
  -- (v338) Céder son groupe reste le geste du propriétaire, avec son nom ; le
  -- confier au nom de la modération se dit au nom de la modération.
  if modo and (p_action <> 'ceder' or mon_role is distinct from 'proprietaire') then d := d || jsonb_build_object('moderation', true); end if;
  if p_action = 'ceder' then
    if son_role is null then return jsonb_build_object('ok', false, 'erreur', 'pas_membre'); end if;
    if son_role = 'proprietaire' then return jsonb_build_object('ok', true); end if;
    -- (v329) Le propriétaire en reste admin — celui qui cède comme celui à
    -- qui la modération retire le groupe (v338).
    update public.membres set role = 'admin' where groupe = p_groupe and role = 'proprietaire';
    update public.membres set role = 'proprietaire', muet_jusqu = null where groupe = p_groupe and membre = p_membre;
    perform public._annoncer(p_groupe, 'proprietaire', d);
    return jsonb_build_object('ok', true);
  end if;
  if p_action = 'muet' then
    update public.membres set muet_jusqu = now() + make_interval(mins => greatest(5, least(60*24*30, coalesce(p_minutes, 60))))
     where groupe = p_groupe and membre = p_membre;
  elsif p_action = 'parler' then
    update public.membres set muet_jusqu = null where groupe = p_groupe and membre = p_membre;
  elsif p_action in ('exclure','bannir') then
    delete from public.membres where groupe = p_groupe and membre = p_membre;
    if found then update public.groupes set nb_membres = greatest(0, nb_membres - 1) where id = p_groupe; end if;
    -- (v338) Le propriétaire parti, le suivant prend la main, sans sourdine.
    if suivant is not null then
      update public.membres set role = 'proprietaire', muet_jusqu = null where groupe = p_groupe and membre = suivant;
    end if;
    if p_action = 'bannir' then
      insert into public.bannis (groupe, membre, par) values (p_groupe, p_membre, moi) on conflict do nothing;
    end if;
    perform public._annoncer(p_groupe, case when p_action = 'bannir' then 'banni' else 'exclu' end, d);
    if suivant is not null then
      perform public._annoncer(p_groupe, 'proprietaire', jsonb_build_object('qui', suivant, 'nom', public._nom(suivant)));
    end if;
  elsif p_action = 'debannir' then
    delete from public.bannis where groupe = p_groupe and membre = p_membre;
  elsif p_action = 'promouvoir' then
    update public.membres set role = 'admin' where groupe = p_groupe and membre = p_membre and role = 'membre';
    if found then perform public._annoncer(p_groupe, 'admin', d); end if;
  elsif p_action = 'retrograder' then
    update public.membres set role = 'membre' where groupe = p_groupe and membre = p_membre and role = 'admin';
    -- (v335) « Lorsque je retire quelqu'un admin, il n'est pas mentionné dans
    -- le chat. » Nommer un admin s'annonçait ; le retirer se faisait en
    -- silence, et le groupe ne savait plus qui le gardait. Les deux se disent.
    if found then perform public._annoncer(p_groupe, 'plus_admin', d); end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- v322 : le logo, comme pour la création. Sans p_logo (un jeu plus ancien),
-- le logo du groupe ne change pas.
drop function if exists public.modifier_groupe(uuid, text, text, boolean, int);
create or replace function public.modifier_groupe(p_groupe uuid, p_nom text, p_description text, p_ouvert boolean, p_teinte int, p_logo int default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  n text := btrim(coalesce(p_nom, ''));
  d text := btrim(coalesce(p_description, ''));
  av public.groupes;
  qui jsonb;
begin
  if not (public._role(p_groupe, moi) in ('proprietaire','admin') or public._moderateur(moi)) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if char_length(n) < 3 or char_length(n) > 40 then return jsonb_build_object('ok', false, 'erreur', 'nom_longueur'); end if;
  if char_length(d) > 160 then return jsonb_build_object('ok', false, 'erreur', 'description_longueur'); end if;
  if public._interdit(n) or public._interdit(d) then return jsonb_build_object('ok', false, 'erreur', 'mot_interdit'); end if;
  if coalesce(p_ouvert, false) and (public._coordonnees(n) or public._coordonnees(d)) then return jsonb_build_object('ok', false, 'erreur', 'coordonnees'); end if;
  select * into av from public.groupes where id = p_groupe and supprime_le is null;
  update public.groupes set nom = n, description = d, ouvert = coalesce(p_ouvert, ouvert),
         teinte = greatest(0, least(7, coalesce(p_teinte, teinte))),
         logo = greatest(0, least(63, coalesce(p_logo, logo))) where id = p_groupe and supprime_le is null;
  -- (v424) CE QUI CHANGE SE DIT DANS LA DISCUSSION : le nom, la
  -- description, public ou privé — ce qui change ce que le groupe est. La
  -- couleur et le logo, non : ils se voient. Un modérateur qui n'est ni
  -- propriétaire ni admin du groupe agit au nom de la modération.
  if av.id is not null then
    qui := case when public._moderateur(moi) and coalesce(public._role(p_groupe, moi), '') not in ('proprietaire','admin')
                then jsonb_build_object('moderation', true)
                else jsonb_build_object('par', moi, 'nom', public._nom(moi)) end;
    if av.nom is distinct from n then
      perform public._annoncer(p_groupe, 'renomme', qui || jsonb_build_object('nouveau', n)); end if;
    if av.description is distinct from d then
      perform public._annoncer(p_groupe, 'description', qui); end if;
    if p_ouvert is not null and av.ouvert is distinct from p_ouvert then
      perform public._annoncer(p_groupe, case when p_ouvert then 'public' else 'prive' end, qui); end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.nouveau_code(p_groupe uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c text;
begin
  if not (public._role(p_groupe, auth.uid()) in ('proprietaire','admin') or public._moderateur(auth.uid())) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  c := public._code();
  update public.groupes set code = c where id = p_groupe;
  return jsonb_build_object('ok', true, 'code', c);
end $$;

create or replace function public.supprimer_groupe(p_groupe uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not (public._role(p_groupe, auth.uid()) = 'proprietaire' or public._moderateur(auth.uid())) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  update public.groupes set supprime_le = now(), photo = null where id = p_groupe;
  delete from public.membres where groupe = p_groupe;
  return jsonb_build_object('ok', true);
end $$;

-- LES CHIFFRES D'UN JOUEUR (v356).
-- « Quand tu cliques sur le profil, tu vois le profil avec les différentes
--   statistiques au niveau des testaments, des succès de la personne. »
-- Un RÉSUMÉ, que le jeu de chacun pose lui-même à la fin de ses parties :
-- livres maîtrisés (en tout, dans l'Ancien et dans le Nouveau Testament),
-- bonnes réponses, meilleure série, et les objectifs débloqués. Les membres
-- d'un groupe partagé le lisent comme le reste du profil (même règle
-- d'accès : « son profil et ceux de ses groupes »).
-- Le serveur n'en garde que des NOMBRES BORNÉS et des NOMS D'OBJECTIFS :
-- une clé inconnue, un nombre négatif ou démesuré, un texte à la place d'un
-- nombre, un objectif au nom étrange — rien de tout cela ne passe. Il ne
-- garde rien d'autre de la progression : elle reste dans le téléphone (et
-- dans la sauvegarde du compte, qui n'est lisible que par son propriétaire).
create or replace function public._borne(v jsonb, plafond bigint) returns bigint
language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = 'number'
              then greatest(0::bigint, least(plafond, floor(least((v #>> '{}')::numeric, plafond::numeric))::bigint))
              else 0::bigint end
$$;

create or replace function public.poser_stats(p_stats jsonb) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  objectifs jsonb := '[]'::jsonb;
  x jsonb;
begin
  if moi is null then return jsonb_build_object('ok', false, 'erreur', 'non_connecte'); end if;
  if p_stats is null or jsonb_typeof(p_stats) <> 'object' or octet_length(p_stats::text) > 4000 then
    return jsonb_build_object('ok', false, 'erreur', 'stats'); end if;
  if jsonb_typeof(p_stats -> 'succes') = 'array' then
    for x in select e from jsonb_array_elements(p_stats -> 'succes') as t(e) limit 40 loop
      if jsonb_typeof(x) = 'string' and (x #>> '{}') ~ '^[a-z0-9-]{1,24}$' and not (objectifs @> jsonb_build_array(x)) then
        objectifs := objectifs || jsonb_build_array(x);
      end if;
    end loop;
  end if;
  -- (v379) LA FLAMME, sur la page d'un joueur. Trois choses, toutes bornées :
  -- le nombre de jours (comme les autres compteurs), le JOUR du dernier défi
  -- (une date, et rien d'autre), et s'il lui reste un gel. Avec les deux
  -- dernières, la page sait si la flamme brûle encore aujourd'hui sans que
  -- le joueur ait eu à rouvrir son jeu. Un jeu d'avant la v379 n'envoie
  -- rien de tout cela : la page dit alors un tiret, pas un zéro.
  update public.profils set
    stats = jsonb_strip_nulls(jsonb_build_object(
      'v', 1,
      'livres', public._borne(p_stats -> 'livres', 66),
      'at',     public._borne(p_stats -> 'at', 39),
      'nt',     public._borne(p_stats -> 'nt', 27),
      'bonnes', public._borne(p_stats -> 'bonnes', 10000000),
      'serie',  public._borne(p_stats -> 'serie', 100000),
      'succes', objectifs,
      'flamme', case when p_stats ? 'flamme' then public._borne(p_stats -> 'flamme', 100000) end,
      'flamme_le', case when jsonb_typeof(p_stats -> 'flamme_le') = 'string'
                         and (p_stats ->> 'flamme_le') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then p_stats -> 'flamme_le' end,
      'gel', case when p_stats ? 'gel' then least(1, public._borne(p_stats -> 'gel', 1)) end)),
    stats_maj = now()
  where id = moi;
  if not found then return jsonb_build_object('ok', false, 'erreur', 'sans_profil'); end if;
  return jsonb_build_object('ok', true);
end $$;

-- MA PHOTO, celle que voient les membres de mes groupes. null = la retirer.
-- Le jeu l'envoie quand elle change, et la retire quand on la retire.
create or replace function public.poser_photo(p_photo text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  p public.profils;
  t bigint;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  if p_photo is not null and not public._photo_valide(p_photo) then return jsonb_build_object('ok', false, 'erreur', 'photo'); end if;
  select * into p from public.profils where id = moi;
  if p_photo is null and p.photo is null then return jsonb_build_object('ok', true, 'photo_maj', p.photo_maj); end if;
  if p_photo is not null and p.photo_retiree_le > now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'erreur', 'photo_retiree'); end if;
  t := public._maintenant_ms();
  if p.photo_maj > t - 3000 then return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
  update public.profils set photo = p_photo, photo_maj = t, maj = now() where id = moi;
  return jsonb_build_object('ok', true, 'photo_maj', t);
end $$;

-- LA PHOTO D'UN GROUPE : le propriétaire et les admins. Dans un groupe où
-- l'on n'est pas seul, un mot du jeu le dit à tout le monde — et c'est lui qui
-- prévient les téléphones ouverts de relire la photo.
create or replace function public.poser_photo_groupe(p_groupe uuid, p_photo text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  moi uuid := auth.uid();
  etat text := public._peut_participer(moi);
  g public.groupes;
  t bigint;
begin
  if etat <> 'ok' then return jsonb_build_object('ok', false, 'erreur', etat); end if;
  select * into g from public.groupes where id = p_groupe and supprime_le is null;
  if g.id is null then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if not (public._moderateur(moi) or coalesce(public._role(p_groupe, moi), '') in ('proprietaire','admin')) then
    return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if p_photo is not null and not public._photo_valide(p_photo) then return jsonb_build_object('ok', false, 'erreur', 'photo'); end if;
  if p_photo is null and g.photo is null then return jsonb_build_object('ok', true, 'photo_maj', g.photo_maj); end if;
  if p_photo is not null and g.photo_retiree_le > now() - interval '7 days' then
    return jsonb_build_object('ok', false, 'erreur', 'photo_retiree'); end if;
  t := public._maintenant_ms();
  if g.photo_maj > t - 3000 then return jsonb_build_object('ok', false, 'erreur', 'trop_vite'); end if;
  update public.groupes set photo = p_photo, photo_maj = t where id = p_groupe;
  if g.nb_membres > 1 then
    -- (v336) La modération qui change la photo d'un groupe où elle n'a pas de
    -- rôle le fait en son nom à elle, pas en celui de la personne.
    perform public._annoncer(p_groupe, case when p_photo is null then 'photo_retiree' else 'photo' end,
                             case when coalesce(public._role(p_groupe, moi), '') in ('proprietaire','admin')
                                  then jsonb_build_object('nom', public._nom(moi))
                                  else jsonb_build_object('moderation', true) end);
  end if;
  return jsonb_build_object('ok', true, 'photo_maj', t);
end $$;

-- LES GROUPES PUBLICS À DÉCOUVRIR : par langue, les plus vivants d'abord,
-- avec une recherche sur le nom.
create or replace function public.groupes_publics(p_recherche text, p_langue text, p_limite int) returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'nom', g.nom, 'description', g.description, 'nb_membres', g.nb_membres,
                            'teinte', g.teinte, 'logo', g.logo, 'langue', g.langue, 'dernier_message', g.dernier_message,
                            'membre', public._membre(g.id, auth.uid()), 'photo_maj', g.photo_maj)
    from public.groupes g
   where g.ouvert and g.supprime_le is null and auth.uid() is not null
     and (p_langue is null or g.langue = p_langue)
     and (coalesce(p_recherche, '') = '' or public._normaliser(g.nom) like '%' || public._normaliser(p_recherche) || '%')
   order by g.dernier_message desc nulls last, g.nb_membres desc
   limit greatest(1, least(50, coalesce(p_limite, 30)))
$$;

-- MES GROUPES, avec le nombre de non-lus et le dernier message visible.
create or replace function public.mes_groupes() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'id', g.id, 'nom', g.nom, 'ouvert', g.ouvert, 'teinte', g.teinte, 'logo', g.logo, 'code', g.code,
           'nb_membres', g.nb_membres, 'role', mb.role, 'muet_jusqu', mb.muet_jusqu, 'photo_maj', g.photo_maj,
           'dernier_message', g.dernier_message,
           -- v317 : ce que je veux entendre de ce groupe, et combien de
           -- messages non lus me nomment (ou nomment tout le monde).
           'notifs', mb.notifs,
           'mentions', (select count(*) from public.messages x
                         where x.groupe = g.id and x.id > mb.lu_jusqu and x.auteur is distinct from mb.membre
                           and x.supprime_le is null and not x.masque and not public._bloque(mb.membre, x.auteur)
                           and x.genre = 'texte'
                           and ((x.donnees->'mentions') ? mb.membre::text or x.donnees->'tous' = 'true'::jsonb)),
           'non_lus', (select count(*) from public.messages x
                        where x.groupe = g.id and x.id > mb.lu_jusqu and x.auteur is distinct from mb.membre
                          and x.supprime_le is null and not public._bloque(mb.membre, x.auteur) and x.genre <> 'systeme'),
           'apercu', (select jsonb_build_object('id', x.id, 'auteur', x.auteur, 'genre', x.genre, 'texte', x.texte,
                                                'donnees', x.donnees,
                                                'masque', x.masque, 'supprime', x.supprime_le is not null, 'le', x.cree_le,
                                                -- (v334) La modération n'a pas de nom dans un groupe : le
                                                -- jeu la signe « La modération ».
                                                'nom', case when x.donnees->>'moderation' = 'true' then null
                                                            else (select p.nom from public.profils p where p.id = x.auteur) end)
                        from public.messages x
                       -- Un message supprimé n'est plus l'aperçu de rien (v311) : on montre
                       -- celui d'avant, comme si l'autre n'avait jamais existé.
                       where x.groupe = g.id and x.supprime_le is null and not public._bloque(mb.membre, x.auteur)
                       order by x.id desc limit 1))
    from public.membres mb join public.groupes g on g.id = mb.groupe
   where mb.membre = auth.uid() and g.supprime_le is null
   order by g.dernier_message desc nulls last
$$;


-- ============================================================================
-- 5. LA MODÉRATION DU JEU (Taylor)
-- ============================================================================
-- UNE CARTE PAR CHOSE À DÉCIDER. Trois personnes qui signalent le même
-- message faisaient trois cartes identiques ; la décision, elle, les règle
-- toutes d'un coup (voir traiter_signalement, qui regroupe par le même
-- triplet message · personne · groupe). On montre donc le premier
-- signalement de chaque objet, le nombre de personnes qui l'ont fait, et
-- leurs précisions (trois au plus).
-- ===== (v336) LES PERSONNES BANNIES D'UN GROUPE =====
-- Bannir sans pouvoir revenir sur sa décision n'était pas cohérent : le
-- propriétaire, les admins et la modération voient qui est banni, et lèvent
-- un bannissement (moderer_membre, « debannir »). Le nom vient d'ici : un
-- banni ne partage plus de groupe avec eux, son profil ne se lirait plus.
create or replace function public.bannis_du_groupe(p_groupe uuid) returns setof jsonb
language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := auth.uid();
begin
  if moi is null or not (public._moderateur(moi) or coalesce(public._role(p_groupe, moi), '') in ('proprietaire','admin')) then
    return; end if;
  return query
    select jsonb_build_object('id', b.membre, 'nom', coalesce(p.nom, ''), 'couleur', coalesce(p.couleur, '#8A8F98'), 'le', b.le)
      from public.bannis b left join public.profils p on p.id = b.membre
     where b.groupe = p_groupe
     order by b.le desc
     limit 200;
end $$;

create or replace function public.moderation_ouverte() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select x.j from (
    select distinct on (s.message, s.cible, s.groupe) s.cree_le as le,
           jsonb_build_object(
           'id', s.id, 'raison', s.raison, 'le', s.cree_le,
           'details', coalesce((select string_agg(d.details, ' · ') from (
                         select distinct t.details from public.signalements t
                          where t.traite_le is null and t.details <> ''
                            and t.message is not distinct from s.message
                            and t.cible is not distinct from s.cible
                            and t.groupe is not distinct from s.groupe
                          limit 3) d), ''),
           'groupe', s.groupe, 'groupe_nom', (select nom from public.groupes where id = s.groupe),
           'message', s.message,
           'texte', coalesce((select texte from public.messages_caches where message = s.message),
                             (select texte from public.messages where id = s.message)),
           'cible', s.cible, 'cible_nom', (select nom from public.profils where id = s.cible),
           -- Les versions des photos en cause (0 : pas de photo) : le jeu les
           -- montre sur la carte, et propose alors « Retirer la photo ».
           'cible_photo_maj', coalesce((select case when photo is null then 0 else photo_maj end
                                          from public.profils where id = s.cible), 0),
           'groupe_photo_maj', coalesce((select case when photo is null then 0 else photo_maj end
                                           from public.groupes where id = s.groupe), 0),
           'par_nom', (select nom from public.profils where id = s.par),
           'nb', (select count(distinct t.par) from public.signalements t
                   where t.traite_le is null and t.message is not distinct from s.message
                     and t.cible is not distinct from s.cible and t.groupe is not distinct from s.groupe)) as j
      from public.signalements s
     where s.traite_le is null and public._moderateur(auth.uid())
     order by s.message, s.cible, s.groupe, s.cree_le asc, s.id asc
  ) x
  order by x.le asc
  limit 100
$$;

-- ============================================================================
-- (v424) LA PERSONNE EST PRÉVENUE, ET ON PEUT ÉCRIRE À LA MODÉRATION
-- ============================================================================
-- « Si on décide de retirer une photo de profil, il faut que la personne en
-- question ait l'info comme quoi la modération a retiré sa photo. » Chaque
-- décision qui touche quelqu'un laisse un AVIS à son compte (photo retirée,
-- message masqué, accès suspendu, groupe fermé, photo du groupe retirée) ; le
-- jeu le lui montre à sa prochaine visite, puis le marque lu. Personne d'autre
-- ne lit ses avis.
-- « Un onglet pour contacter la modération, pour pouvoir résoudre les
-- problèmes. » Un joueur connecté écrit à la modération (trois messages en
-- attente au plus) ; la modération les lit, peut répondre — la réponse
-- arrive au joueur comme un avis — et les range.
create table if not exists public.avis_moderation (
  id      bigint generated always as identity primary key,
  compte  uuid not null references auth.users(id) on delete cascade,
  genre   text not null check (genre in ('photo','photo_groupe','message','banni','groupe_ferme','reponse','flammes')),
  donnees jsonb not null default '{}'::jsonb,
  le      timestamptz not null default now(),
  lu_le   timestamptz
);
-- (v435) « flammes » : une série rendue par le support (voir rendre_flammes).
alter table public.avis_moderation drop constraint if exists avis_moderation_genre_check;
alter table public.avis_moderation add constraint avis_moderation_genre_check
  check (genre in ('photo','photo_groupe','message','banni','groupe_ferme','reponse','flammes'));
create index if not exists avis_moderation_a_lire on public.avis_moderation (compte) where lu_le is null;
alter table public.avis_moderation enable row level security;
drop policy if exists "ses propres avis" on public.avis_moderation;
create policy "ses propres avis" on public.avis_moderation for select using (compte = auth.uid());
revoke insert, update, delete, truncate, references, trigger on public.avis_moderation from anon, authenticated;
-- (02/01/2027, accord de Taylor) Même chose : sans ce droit, le joueur ne recevait jamais ses propres avis.
grant select on public.avis_moderation to authenticated;

create table if not exists public.contacts_moderation (
  id         bigint generated always as identity primary key,
  compte     uuid not null references auth.users(id) on delete cascade,
  texte      text not null check (char_length(texte) between 3 and 1000),
  le         timestamptz not null default now(),
  traite_le  timestamptz,
  traite_par uuid
);
-- ===== (v435) AIDE ET SUPPORT =====
-- « Que les gens, lorsqu'ils ont un problème sur leur compte, me contactent
--   directement, pour qu'on puisse leur régler le problème : récupérer leurs
--   flammes, leur partie perdue, un bug. » Une demande porte maintenant son
--   SUJET, et l'ÉTAT de l'appareil au moment où elle part (la version du jeu,
--   le téléphone, la série qu'il montre, celle que le joueur dit avoir eue) :
--   rien d'autre, et chaque champ est choisi un à un par le serveur. La
--   réponse reste sur la demande : le joueur peut la relire (mes_contacts).
alter table public.contacts_moderation add column if not exists sujet   text not null default 'groupe';
alter table public.contacts_moderation add column if not exists etat    jsonb;
alter table public.contacts_moderation add column if not exists reponse text;
alter table public.contacts_moderation drop constraint if exists contacts_moderation_sujet_check;
alter table public.contacts_moderation add constraint contacts_moderation_sujet_check
  check (sujet in ('flammes','partie','compte','bug','groupe','autre'));
create index if not exists contacts_moderation_ouverts on public.contacts_moderation (le) where traite_le is null;
alter table public.contacts_moderation enable row level security;
-- Aucune lecture directe : la modération passe par contacts_ouverts().
revoke all on public.contacts_moderation from anon, authenticated;

-- Un avis, laissé par une décision de la modération (fonction interne).
create or replace function public._aviser(u uuid, g text, d jsonb) returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.avis_moderation (compte, genre, donnees) select u, g, coalesce(d, '{}'::jsonb) where u is not null;
$$;

-- Les avis lus : le jeu les a montrés.
create or replace function public.avis_lus(p_ids bigint[]) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'erreur', 'compte'); end if;
  update public.avis_moderation set lu_le = now() where compte = auth.uid() and lu_le is null and id = any(coalesce(p_ids, '{}'));
  return jsonb_build_object('ok', true);
end $$;

-- L'ancienne signature part : deux fonctions du même nom, et PostgREST ne
-- saurait plus laquelle appeler. Un jeu d'avant la v435, qui n'envoie que le
-- texte, tombe sur celle-ci.
drop function if exists public.contacter_moderation(text);
create or replace function public.contacter_moderation(p_texte text, p_sujet text default null, p_etat jsonb default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare t text := btrim(coalesce(p_texte, '')); n int; s text := coalesce(p_sujet, 'groupe'); e jsonb := '{}'::jsonb; k text; v text;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'erreur', 'compte'); end if;
  if char_length(t) < 3 or char_length(t) > 1000 then return jsonb_build_object('ok', false, 'erreur', 'texte'); end if;
  if s not in ('flammes','partie','compte','bug','groupe','autre') then s := 'autre'; end if;
  select count(*) into n from public.contacts_moderation where compte = auth.uid() and traite_le is null;
  if n >= 3 then return jsonb_build_object('ok', false, 'erreur', 'trop'); end if;
  -- L'état : des mots courts et des nombres, sous des noms connus. Le reste
  -- de ce qu'un appareil enverrait est ignoré.
  if jsonb_typeof(p_etat) = 'object' then
    foreach k in array array['version','appareil','langue'] loop
      v := left(btrim(coalesce(p_etat->>k, '')), 40);
      if v <> '' then e := e || jsonb_build_object(k, v); end if;
    end loop;
    foreach k in array array['serie','avait','jours','dec','sauve'] loop
      v := p_etat->>k;
      if v ~ '^-?[0-9]{1,14}$' then e := e || jsonb_build_object(k, v::bigint); end if;
    end loop;
  end if;
  insert into public.contacts_moderation (compte, texte, sujet, etat) values (auth.uid(), t, s, e);
  return jsonb_build_object('ok', true);
end $$;

-- LES JOURS D'UNE FLAMME, lus dans une sauvegarde : des dates, rien que des
-- dates (une liste abîmée ne fait tomber personne).
create or replace function public._jours(j jsonb) returns date[]
language plpgsql immutable set search_path = '' as $$
declare x text; r date[] := '{}';
begin
  if jsonb_typeof(j) is distinct from 'array' then return r; end if;
  for x in select distinct y from jsonb_array_elements_text(j) y where y ~ '^\d{4}-\d{2}-\d{2}$' order by y loop
    begin r := r || x::date; exception when others then null; end;
  end loop;
  return r;
end $$;
-- Une sauvegarde d'avant les gels ne porte pas ses jours, seulement « dernier
-- jour + série » : on les redéploie, comme le jeu (joursDeLaFlamme).
create or replace function public._jours_joues(f jsonb) returns date[]
language plpgsql immutable set search_path = '' as $$
declare r date[] := public._jours(f->'jours'); d date; n int;
begin
  if cardinality(r) > 0 then return r; end if;
  if coalesce(f->>'last', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(f->>'streak', '') !~ '^\d{1,4}$' then return r; end if;
  begin d := (f->>'last')::date; exception when others then return r; end;
  n := least((f->>'streak')::int, 400);
  select coalesce(array_agg(d - i order by i desc), '{}') into r from generate_series(0, n - 1) i;
  return r;
end $$;
-- LA PLUS LONGUE SÉRIE QUE LA SAUVEGARDE PROUVE : des jours joués, d'un seul
-- tenant (un jour gelé relie, il ne compte pas — comme dans le jeu). C'est
-- elle qui dit au support si la demande tient debout.
create or replace function public._serie_record(f jsonb) returns int
language sql immutable set search_path = '' as $$
  select coalesce(max(n), 0)::int from (
    select count(*) filter (where joue) as n from (
      select j, joue, j - (row_number() over (order by j))::int as ilot from (
        select j, bool_or(joue) as joue from (
          select unnest(public._jours_joues(f)) as j, true as joue
          union all select unnest(public._jours(f->'geles')), false) a
        group by j) b) c
    group by ilot) d
$$;

create or replace function public.contacts_ouverts() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public._moderateur(auth.uid()) then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  return jsonb_build_object('ok', true, 'contacts', coalesce((
    select jsonb_agg(jsonb_build_object('id', c.id, 'compte', c.compte, 'nom', coalesce(nullif(p.nom, ''), s.donnees->'profil'->>'name', ''),
                                        'texte', c.texte, 'le', c.le, 'sujet', c.sujet, 'etat', coalesce(c.etat, '{}'::jsonb),
                                        -- Ce que le serveur garde de sa partie, à l'instant : la série et son
                                        -- dernier jour, la plus longue que les jours prouvent, l'heure.
                                        'sauvegarde', case when s.id is null then null else jsonb_build_object(
                                          'maj', s.maj, 'serie', s.donnees->'flamme'->'streak', 'dernier', s.donnees->'flamme'->>'last',
                                          'record', public._serie_record(s.donnees->'flamme')) end) order by c.le)
      from public.contacts_moderation c left join public.profils p on p.id = c.compte
           left join public.sauvegardes s on s.id = c.compte
     where c.traite_le is null), '[]'::jsonb));
end $$;

-- Ses propres demandes, avec la réponse : les cinq dernières, deux mois.
create or replace function public.mes_contacts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ok', auth.uid() is not null, 'contacts', coalesce((
    select jsonb_agg(to_jsonb(x) order by x.le desc) from (
      select id, sujet, texte, le, traite_le is not null as traite, coalesce(reponse, '') as reponse, (etat->>'rendu')::int as rendu
        from public.contacts_moderation
       where compte = auth.uid() and le > now() - interval '60 days'
       order by le desc limit 5) x), '[]'::jsonb))
$$;

-- Ranger un message reçu, avec (ou sans) une réponse : elle arrive au joueur
-- comme un avis.
create or replace function public.traiter_contact(p_id bigint, p_reponse text default null) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c public.contacts_moderation; r text := btrim(coalesce(p_reponse, ''));
begin
  if not public._moderateur(auth.uid()) then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  select * into c from public.contacts_moderation where id = p_id;
  if c.id is null then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if char_length(r) > 1000 then return jsonb_build_object('ok', false, 'erreur', 'texte'); end if;
  update public.contacts_moderation set traite_le = now(), traite_par = auth.uid(), reponse = nullif(r, '') where id = p_id and traite_le is null;
  if char_length(r) > 0 then perform public._aviser(c.compte, 'reponse', jsonb_build_object('texte', r, 'sujet', c.sujet)); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ===== (v435) RENDRE SES FLAMMES À UN JOUEUR =====
-- La série ne se stocke pas, elle se RECALCULE des jours joués (voir
-- serieDepuisLesJours dans le jeu) : rendre une série, c'est donc rendre des
-- jours. On remonte depuis son dernier jour de jeu (ou hier, si la flamme
-- s'est éteinte) et l'on comble les trous, jusqu'à atteindre la série
-- demandée. RIEN NE S'ENLÈVE : des jours s'ajoutent, aucun autre chiffre de
-- la partie ne bouge, et le jeu du joueur les reçoit par sa fusion ordinaire.
-- Seulement par la modération, seulement en réponse à une demande, et ce
-- qu'il y avait avant est gardé (flammes_rendues).
create table if not exists public.flammes_rendues (
  id     bigint generated always as identity primary key,
  compte uuid not null references auth.users(id) on delete cascade,
  par    uuid,
  le     timestamptz not null default now(),
  serie  int not null,
  avant  jsonb
);
alter table public.flammes_rendues enable row level security;
revoke all on public.flammes_rendues from anon, authenticated;

create or replace function public.rendre_flammes(p_contact bigint, p_serie int) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare c public.contacts_moderation; sv public.sauvegardes; f jsonb; joues date[]; geles date[];
        auj date; k date; depart date; n int := 0; i int; serie int; dec int;
begin
  if not public._moderateur(auth.uid()) then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  if p_serie is null or p_serie < 1 or p_serie > 3000 then return jsonb_build_object('ok', false, 'erreur', 'serie'); end if;
  select * into c from public.contacts_moderation where id = p_contact for update;
  if c.id is null or c.traite_le is not null then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  select * into sv from public.sauvegardes where id = c.compte for update;
  f := case when jsonb_typeof(sv.donnees->'flamme') = 'object' then sv.donnees->'flamme' else '{}'::jsonb end;
  joues := public._jours_joues(f); geles := public._jours(f->'geles');
  -- Le jour qu'il est CHEZ LUI (son décalage est parti avec sa demande).
  dec := greatest(-840, least(840, coalesce((c.etat->>'dec')::int, 60)));
  auj := ((now() at time zone 'utc') + make_interval(mins => dec))::date;
  select max(j) into depart from unnest(joues) j where j <= auj;
  if depart is null or depart < auj - 1 then depart := auj - 1; end if;
  k := depart;
  for i in 1..1200 loop
    if k = any(joues) then n := n + 1;
    elsif k = any(geles) then null;
    elsif n < least(p_serie, 400) then joues := joues || k; n := n + 1;   -- 400 : la mémoire du jeu (FLAMME_MEMOIRE)
    else exit; end if;
    k := k - 1;
  end loop;
  serie := case when p_serie > 400 then greatest(n, p_serie) else n end;
  insert into public.flammes_rendues (compte, par, serie, avant) values (c.compte, auth.uid(), serie, f);
  f := f || jsonb_build_object(
    'jours', (select jsonb_agg(to_char(j, 'YYYY-MM-DD') order by j) from (select distinct unnest(joues) as j) x),
    'last', to_char((select max(j) from unnest(joues) j where j <= auj), 'YYYY-MM-DD'),
    'streak', serie,
    -- Les paliers des gels déjà passés : la série rendue n'en offre pas un de plus.
    'palier', greatest(coalesce(nullif(f->>'palier', '')::numeric, 0), (serie / 10) * 10));
  if sv.id is null then
    insert into public.sauvegardes (id, donnees, revision, maj) values (c.compte, jsonb_build_object('v', 1, 'flamme', f), 1, now());
  else
    update public.sauvegardes set donnees = jsonb_set(donnees, '{flamme}', f, true), revision = revision + 1, maj = now() where id = c.compte;
  end if;
  update public.contacts_moderation set traite_le = now(), traite_par = auth.uid(), etat = coalesce(etat, '{}'::jsonb) || jsonb_build_object('rendu', serie) where id = c.id;
  perform public._aviser(c.compte, 'flammes', jsonb_build_object('n', serie));
  return jsonb_build_object('ok', true, 'serie', serie);
end $$;

-- ===== (v435) UNE DEMANDE PRÉVIENT LE SUPPORT, UNE RÉPONSE PRÉVIENT LE JOUEUR =====
-- Comme un signalement (voir plus haut) : pg_net, en arrière-plan, et rien
-- ici ne peut faire échouer la demande ni la réponse. Ni l'une ni l'autre ne
-- voyage : la notification dit seulement qu'il y a quelque chose à lire.
create or replace function public._support_a_prevenir() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if to_regnamespace('net') is not null and to_regclass('public.rappels_reglage') is not null then
    begin
      perform net.http_post(
        url     := 'https://chyuckryusxzssezesuw.supabase.co/functions/v1/rappels',
        headers := jsonb_build_object('Content-Type', 'application/json',
                                      'x-rappels', (select cle from public.rappels_reglage where id = 1)),
        body    := jsonb_build_object(tg_argv[0], new.id),
        timeout_milliseconds := 25000);
    exception when others then
      null;   -- une notification ne vaut pas une demande perdue
    end;
  end if;
  return new;
end $$;
revoke all on function public._support_a_prevenir() from public, anon, authenticated;
drop trigger if exists contact_a_prevenir on public.contacts_moderation;
create trigger contact_a_prevenir after insert on public.contacts_moderation
  for each row execute function public._support_a_prevenir('contact');
drop trigger if exists avis_a_prevenir on public.avis_moderation;
create trigger avis_a_prevenir after insert on public.avis_moderation
  for each row when (new.genre in ('reponse', 'flammes')) execute function public._support_a_prevenir('avis');
-- La fonction « rappels » lit la demande et l'avis avec service_role.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select on public.contacts_moderation, public.avis_moderation to service_role;
  end if;
end $$;

create or replace function public.traiter_signalement(p_id bigint, p_decision text) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare s public.signalements; moi uuid := auth.uid();
begin
  if not public._moderateur(moi) then return jsonb_build_object('ok', false, 'erreur', 'interdit'); end if;
  select * into s from public.signalements where id = p_id;
  if s.id is null then return jsonb_build_object('ok', false, 'erreur', 'introuvable'); end if;
  if p_decision = 'rejeter' then
    -- Rien de mal : un message masqué par les signalements revient.
    if s.message is not null then
      update public.messages m set masque = false, texte = c.texte
        from public.messages_caches c where c.message = m.id and m.id = s.message and m.supprime_le is null;
      delete from public.messages_caches where message = s.message;
    end if;
  elsif p_decision = 'masquer' then
    if s.message is not null then
      perform public._masquer(s.message);
      -- (v424) L'auteur du message l'apprend.
      perform public._aviser(m.auteur, 'message', jsonb_build_object('groupe', g.nom))
         from public.messages m join public.groupes g on g.id = m.groupe where m.id = s.message;
    end if;
  elsif p_decision = 'bannir' then
    if s.message is not null then perform public._masquer(s.message); end if;
    if s.cible is not null then
      update public.profils set banni_le = now(), photo = null, photo_maj = public._maintenant_ms() where id = s.cible;
      perform public._aviser(s.cible, 'banni', '{}'::jsonb);   -- (v424)
    end if;
  elsif p_decision = 'fermer_groupe' then
    if s.groupe is not null then
      update public.groupes set supprime_le = now(), photo = null where id = s.groupe;
      -- (v424) Son propriétaire l'apprend.
      perform public._aviser(mb.membre, 'groupe_ferme', jsonb_build_object('groupe', g.nom))
         from public.membres mb join public.groupes g on g.id = mb.groupe where mb.groupe = s.groupe and mb.role = 'proprietaire';
    end if;
  elsif p_decision = 'retirer_photo' then
    -- La photo de la personne visée — ou, sans personne, celle du groupe. Pas
    -- de nouvelle photo pendant sept jours (voir poser_photo).
    if s.cible is not null then
      update public.profils set photo = null, photo_maj = public._maintenant_ms(), photo_retiree_le = now() where id = s.cible;
      perform public._aviser(s.cible, 'photo', '{}'::jsonb);   -- (v424)
    elsif s.groupe is not null then
      update public.groupes set photo = null, photo_maj = public._maintenant_ms(), photo_retiree_le = now() where id = s.groupe;
      -- (v424) Ceux qui choisissent la photo du groupe l'apprennent.
      perform public._aviser(mb.membre, 'photo_groupe', jsonb_build_object('groupe', g.nom))
         from public.membres mb join public.groupes g on g.id = mb.groupe where mb.groupe = s.groupe and mb.role in ('proprietaire', 'admin');
    end if;
  else
    return jsonb_build_object('ok', false, 'erreur', 'decision');
  end if;
  -- Tous les signalements du même objet sont réglés d'un coup.
  update public.signalements set traite_le = now(), decision = p_decision
   where traite_le is null and message is not distinct from s.message
     and cible is not distinct from s.cible and groupe is not distinct from s.groupe;
  return jsonb_build_object('ok', true);
end $$;


-- ============================================================================
-- 6. QUAND UN COMPTE PART (Apple 5.1.1(v))
-- ============================================================================
-- La suppression du compte elle-même vit dans comptes/table.sql
-- (supprimer_mon_compte) : elle doit exister même là où les groupes ne sont
-- pas installés. Elle appelle cette fonction-ci si elle la trouve, AVANT
-- d'effacer le compte : les groupes dont on était propriétaire passent au
-- suivant (voir _passer_la_main), et chaque groupe compte un membre de moins.
-- Tout le reste — profil, adhésions, messages, signalements faits, blocages —
-- part tout seul avec le compte (on delete cascade).
create or replace function public._quitter_tout(u uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare g record;
begin
  for g in select groupe from public.membres where membre = u and role = 'proprietaire' loop
    perform public._passer_la_main(g.groupe, u);
    perform public._annoncer_proprietaire(g.groupe, u);   -- (v336)
  end loop;
  update public.groupes x set nb_membres = greatest(0, nb_membres - 1)
    from public.membres m where m.groupe = x.id and m.membre = u;
end $$;


-- ============================================================================
-- 7. QUI A LE DROIT D'APPELER QUOI
-- ============================================================================
-- PostgreSQL ouvre l'exécution à tout le monde par défaut : on referme tout,
-- puis on rouvre aux connectés ce qui leur est destiné. Les fonctions
-- internes (_…) ne sont rouvertes à personne.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proname
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public'
              and p.proname in ('_moderateur','_role','_membre','_partage_un_groupe','_bloque','_normaliser','_interdit',
                                '_coordonnees','_code','_peut_participer','_annoncer','_passer_la_main','_masquer','_quitter_tout','_nom',
                                '_absent','_successeur','_veiller_absences','_annoncer_proprietaire',
                                '_maintenant_ms','_photo_valide','poser_photo','poser_photo_groupe','_borne','poser_stats',
                                'mon_etat_groupes','poser_profil','accepter_regles','creer_groupe','groupe_par_code',
                                'rejoindre_groupe','quitter_groupe','envoyer_message','fermer_partie','marquer_lu','marquer_recu','marquer_recus',
                                'regler_notifs','supprimer_message','voter_sondage',
                                'signaler','bloquer','debloquer','moderer_membre','modifier_groupe','nouveau_code',
                                'supprimer_groupe','groupes_publics','mes_groupes','moderation_ouverte',
                                'traiter_signalement','bannis_du_groupe','venir_partie','commencer_partie','resultat_partie',
                                '_aviser','avis_lus','contacter_moderation','contacts_ouverts','traiter_contact',
                                'mes_contacts','rendre_flammes','_jours','_jours_joues','_serie_record')
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if left(f.proname, 1) <> '_' then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
-- Les règles d'accès appellent les fonctions internes AU NOM du joueur : il
-- doit pouvoir les exécuter là, et seulement là. Elles ne rendent qu'un vrai
-- ou faux, et ne lisent que ce que leur nom dit.
grant execute on function public._moderateur(uuid), public._role(uuid, uuid), public._membre(uuid, uuid),
  public._partage_un_groupe(uuid, uuid), public._bloque(uuid, uuid) to authenticated;


-- ============================================================================
-- 8. LE DIRECT : les nouveaux messages arrivent sans recharger
-- ============================================================================
-- Supabase diffuse les changements des tables de cette publication — en
-- appliquant les règles d'accès ci-dessus à CHAQUE destinataire : un message
-- d'un groupe dont on n'est pas membre, ou d'une personne qu'on a bloquée,
-- n'arrive jamais sur le téléphone.
-- LES MESSAGES SEULEMENT. Une table dont on SUPPRIME des lignes ne doit pas y
-- être : Supabase ne peut pas appliquer les règles d'accès à une ligne qui
-- n'existe plus, et enverrait la suppression à tous les abonnés. Les messages
-- ne sont jamais supprimés (on les vide) ; les adhésions, si — le jeu relit
-- donc « mes groupes » au lieu de les écouter.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
  end if;
end $$;


-- ============================================================================
-- 9. LA LISTE DE DÉPART DU FILTRE
-- ============================================================================
-- Des mots ENTIERS (« con » ne bloque pas « conduire »), après normalisation
-- (minuscules, sans accents, chiffres remis en lettres). Les insultes et le
-- vocabulaire sexuel les plus courants, en français, en anglais et en
-- espagnol. Elle n'a pas à être complète : la modération la complète au fil
-- des signalements (insert into public.mots_interdits values ('…');).
-- CE QUI N'Y EST PAS, EXPRÈS : des mots que la Bible emploie et dont on
-- parle dans un jeu biblique — « baiser » (le baiser de Judas), « cock » (le
-- coq du reniement de Pierre), « crever » (les yeux de Samson), « suicide »
-- (Judas) — et « bite », qui est l'anglais de « mordre ».
insert into public.mots_interdits (mot) values
  -- français
  ('connard'),('connarde'),('connasse'),('conasse'),('encule'),('enculee'),('enculer'),('salope'),('salaud'),('pute'),('putain'),
  ('ptn'),('fdp'),('ntm'),('nique'),('niquer'),('batard'),('batarde'),('pd'),('pede'),('tapette'),('gouine'),
  ('negro'),('negre'),('bougnoule'),('youpin'),('chinetoque'),('couille'),('couilles'),('chatte'),
  ('branleur'),('branler'),('sucer'),('suceur'),('suceuse'),('porno'),('baise'),('cul'),('merde'),
  ('emmerde'),('abruti'),('debile'),('mongol'),('attarde'),
  -- anglais
  ('fuck'),('fucking'),('fucker'),('motherfucker'),('shit'),('bitch'),('bastard'),('asshole'),('dick'),
  ('pussy'),('cunt'),('whore'),('slut'),('nigger'),('nigga'),('faggot'),('fag'),('retard'),('porn'),('sex'),
  ('kys'),('wanker'),('twat'),
  -- espagnol
  ('puta'),('puto'),('cabron'),('cabrona'),('pendejo'),('pendeja'),('mierda'),('joder'),('cono'),
  ('maricon'),('marica'),('verga'),('polla'),('gilipollas'),('chinga'),('chingar'),('culero'),('zorra'),('hijueputa')
on conflict (mot) do nothing;
