/* ====== BANC « UN RÔLE, UNE TAILLE » (v396) ======
   « Vérifie la taille des barres d'écriture pour avoir une cohérence dans le
   jeu, et aussi au niveau des affichages : lorsque je vais dans le Mode
   Groupe, l'affichage est beaucoup plus petit, et à certains endroits
   beaucoup plus gros. Fais en sorte d'avoir une très bonne cohérence
   générale. » « Vérifie aussi l'écran Version de la Bible. » (Taylor,
   30/11/2026.) Relevé sur dix écrans avant la v396 : le titre d'un élément
   allait de 12,8 px (les noms des joueurs) à 16,1 px (l'accueil), le plus
   petit texte descendait à 9,9 px, et les barres d'écriture avaient deux
   hauteurs, deux fonds d'exemple et deux tailles de code.
   Ce que ce banc exige, sur un iPhone de 393 × 852 :
     1. L'ÉCHELLE EST DÉCLARÉE une fois (--t-page, --t-element, --t-choix,
        --t-sous, --t-mini, --t-saisie) ;
     2. LE TITRE D'UN ÉLÉMENT a la même taille sur tous les écrans : jeux,
        groupes, En ligne, lignes des Réglages, testaments de la Progression,
        versions de la Bible ; (v432) les grandes cartes de l'accueil, elles,
        sont d'un cran au-dessus (1 px à 1,5 px), toutes pareilles ;
     3. LES PUCES DE CHOIX ET LES NOMS DES JOUEURS ont une seule taille (Mode
        Groupe, Solo), et la ligne sous un titre une seule aussi (l'accueil,
        un cran au-dessus) ;
     4. RIEN DE PLUS PETIT que le plancher du jeu (--t-mini), sur dix écrans
        (seule exception : la référence du verset, en capitales, qui suit le
        corps du verset) ;
     5. LES BARRES D'ÉCRITURE : les onze champs de texte ont la même hauteur,
        la même taille de texte et le même exemple ; la barre des discussions
        écrit à la même taille ; les trois champs de code sont identiques ;
     6. LA PAGE DES VERSIONS À LA MESURE DES RÉGLAGES : son sigle a la hauteur
        des pastilles des Réglages, ses lignes leur arrondi de carte, et son
        titre l'icône de la ligne qui y mène ;
     7. aucune erreur.
   Usage : node banc-essai/tailles.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d !== undefined && d !== '' ? '   (' + String(d).slice(0, 600) + ')' : '')); };
const errs = [];
const GRP = `compte.dispo = true; compte.session = { user: { id: 'moi-0', email: 'j@e.net' } }; compte.etape = 'connecte';
  grp.installe = true; grp.ouverts = true; grp.etat = { participe: 'ok', moderateur: false }; grp.publics = []; grp.membres = grp.membres || {}; grp.fils = grp.fils || {};
  grp.liste = [0,1,2].map(i => ({ id:'g-'+i, nom:'Groupe '+(i+1), teinte:i, logo:i+1, ouvert:false, code:'ABC2'+i, nb_membres:3, non_lus:0, dernier_message:new Date(Date.now()-(i+1)*3600e3).toISOString(), apercu:null }));`;
/* [écran, ouverture, { rôle: sélecteur }] */
const ECRANS = [
  ['Accueil', `state.screen='mode'; render();`, { element: '.mode-title', sous: '.mode-desc' }],
  ['Mode Groupe', `state.mode='group'; state.teams=['Taylor','Marie','Paul'].map(n=>({name:n})); state.screen='setup'; render();`, { choix: '.chip, .pl-nom', sous: '.chip .sub' }],
  ['Mode Solo', `state.mode='solo'; state.screen='setup'; render();`, { choix: '.chip', sous: '.chip .sub' }],
  ['En ligne', `window.onlineConfigured=()=>true; state.screen='online'; render();`, { element: '.oa-txt b, .me-name', sous: '.oa-txt small' }],
  ['Jeux', `allerOnglet('jeux');`, { element: '.jx-tuile .jx-nom', sous: '.jx-desc' }],
  ['Groupes', GRP + `state.screen='groupes'; render();`, { element: '.grp-txt b' }],
  ['Progression', `openParcours();`, { element: '.tst-name' }],
  ['Réglages', `openSettings();`, { element: '.set-txt b', sous: '.set-txt small' }],
  ['Versions', `openSettings(); setTimeout(()=>openBibles(), 120);`, { element: '.bible-txt b' }],
  ['Parcours', `allerOnglet('parcours');`, {}],
];
const CHAMPS = [
  ['premier nom', `profile.name=''; state.screen='online-name'; render();`, '#nameInput'],
  ['nom du profil', `state.screen='profile'; render();`, '#profileName'],
  ['nom d\'un joueur', `state.mode='group'; state.teams=['Taylor','Joueur 2','Joueur 3'].map(n=>({name:n})); state.screen='setup'; render(); setTimeout(()=>document.querySelectorAll('#teamCard .pl-joueur')[1].click(), 500);`, '#joueurNom'],
  ['recherche de groupe', GRP + `state.screen='groupes'; render();`, '.grp-cherche'],
  ['nom d\'un groupe', GRP + `state.screen='groupes'; render(); ouvrirCreation();`, '#grpNom'],
  ['description d\'un groupe', GRP + `state.screen='groupes'; render(); ouvrirCreation();`, '#grpDesc'],
  ['adresse e-mail', `compte.dispo = true; compte.etape = 'choix'; state.screen='profile'; render();`, '#compteMail'],
];
const CODES = [
  ['code d\'une partie', `state.screen='online-join'; render();`, '#joinCode'],
  ['code d\'un groupe', GRP + `state.screen='groupes'; render(); ouvrirCode();`, '#grpCode'],
  ['code reçu par e-mail', `compte.dispo = true; compte.etape = 'code'; compte.saisie = 'j@e.net'; state.screen='profile'; render();`, '#compteCode'],
];
const DISCUSSION = GRP + `grp.liste=[{ id:'g1', nom:'Les amis', teinte:2, nb_membres:3, notifs:'tout', non_lus:0, mentions:0 }]; grp.membres.g1=[]; grp.fils.g1={ charge:true, tout:true, lu:0, messages:[] }; grp.courant='g1'; state.screen='groupe'; render();`;

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = async (ouvrir, attente) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication|googletagmanager|fundingchoices|doubleclick/, r => r.abort());
    await p.addInitScript(() => { try { if (self !== top) return; } catch (e) { return; }
      localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1');
      localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false })); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.evaluate(() => document.documentElement.classList.add('is-standalone'));
    await p.evaluate((o) => { new Function(o)(); }, ouvrir);
    await p.waitForTimeout(attente || 1500);
    return { p, ctx };
  };
  try {
    /* 1 */
    {
      const { p, ctx } = await page(`state.screen='mode'; render();`, 600);
      const t = await p.evaluate(() => { const c = getComputedStyle(document.documentElement);
        return ['--t-page', '--t-element', '--t-choix', '--t-sous', '--t-mini', '--t-saisie'].map(k => k + '=' + c.getPropertyValue(k).trim()); });
      dit('1. l\'échelle est déclarée une fois (page, élément, choix, sous-titre, mini, saisie)', t.every(x => !/=$/.test(x)), t.join(' · '));
      await ctx.close();
    }
    /* 2, 3, 4 */
    const parRole = { element: [], choix: [], sous: [] }; const petits = []; let mini = 0, rem = 0;
    for (const [nom, ouvrir, roles] of ECRANS) {
      const { p, ctx } = await page(ouvrir, 1700);
      const r = await p.evaluate((roles) => {
        const vis = (e) => { const b = e.getBoundingClientRect(); if (b.width < 1 || b.height < 1 || b.bottom < 0 || b.top > innerHeight) return false;
          for (let o = e; o; o = o.parentElement) { const s = getComputedStyle(o); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return false; } return true; };
        const out = {};
        for (const [role, sel] of Object.entries(roles)) out[role] = [...document.querySelectorAll(sel)].filter(vis).map(e => [e.textContent.trim().slice(0, 22), +parseFloat(getComputedStyle(e).fontSize).toFixed(2)]);
        const ra = getComputedStyle(document.documentElement);
        const petit = [];
        const m = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = m.nextNode())) {
          const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t.length < 2) continue;
          const e = n.parentElement; if (!e || !vis(e)) continue;
          if (e.closest('.hv-ref')) continue;
          petit.push([t.slice(0, 22), +parseFloat(getComputedStyle(e).fontSize).toFixed(2), String(e.className || e.tagName).slice(0, 24)]);
        }
        /* Le plancher, c'est --t-mini (le texte de la barre du bas, lui, a grandi avec la v432). */
        const mini = parseFloat(ra.getPropertyValue('--t-mini')) * parseFloat(ra.fontSize);
        return { out, petit, mini, rem: parseFloat(ra.fontSize) };
      }, roles);
      if (!mini && r.mini) mini = r.mini; rem = r.rem;
      for (const [role, l] of Object.entries(r.out)) l.forEach(([t, px]) => parRole[role].push([nom, t, px]));
      r.petit.forEach(([t, px, c]) => petits.push([nom, t, px, c]));
      await ctx.close();
    }
    const resume = (l) => { const v = [...new Set(l.map(x => x[2]))].sort((a, b) => a - b); return v; };
    const detail = (l) => { const g = {}; l.forEach(([e, t, px]) => { (g[px] = g[px] || new Set()).add(e); }); return Object.entries(g).map(([px, e]) => px + ' px : ' + [...e].join(', ')).join(' | '); };
    /* (v432) L'accueil et ses grandes cartes : un cran au-dessus, entre elles d'une seule taille. */
    const chez = (l) => l.filter(x => x[0] === 'Accueil'), ailleurs = (l) => l.filter(x => x[0] !== 'Accueil');
    const cran = (l) => { const a = resume(chez(l)), b = resume(ailleurs(l)); return a.length === 1 && b.length === 1 && a[0] >= b[0] && a[0] - b[0] <= 1.5; };
    const el = resume(ailleurs(parRole.element));
    const ecransEl = new Set(parRole.element.map(x => x[0]));
    dit('2. le titre d\'un élément a la même taille sur les sept écrans qui en montrent', el.length === 1 && cran(parRole.element) && ecransEl.size === 7, detail(parRole.element));
    const ch = resume(parRole.choix), so = resume(ailleurs(parRole.sous));
    dit('3. une taille pour les puces de choix et les noms des joueurs, une pour la ligne sous un titre', ch.length === 1 && so.length === 1 && cran(parRole.sous) && parRole.choix.length >= 12,
      'choix : ' + detail(parRole.choix) + ' — sous-titres : ' + detail(parRole.sous));
    const sous = petits.filter(([, , px]) => px < mini - 0.05).map(([nom, t, px, c]) => nom + ' « ' + t + ' » ' + px + ' px (' + c + ')');
    dit('4. rien de plus petit que le plancher du jeu (' + mini.toFixed(2) + ' px), sur dix écrans', !sous.length && mini > 0,
      sous.length ? sous.slice(0, 8).join(' · ') + (sous.length > 8 ? ' … (' + sous.length + ')' : '') : petits.length + ' textes relus · racine ' + rem.toFixed(2) + ' px');

    /* 5 */
    const lire = async (ouvrir, sel, attente) => {
      const { p, ctx } = await page(ouvrir, attente || 1500);
      const m = await p.evaluate((s) => { const e = document.querySelector(s); if (!e) return null;
        const c = getComputedStyle(e), ph = getComputedStyle(e, '::placeholder'), r = e.getBoundingClientRect();
        return { h: +r.height.toFixed(1), px: +parseFloat(c.fontSize).toFixed(2), ex: ph.color }; }, sel);
      await ctx.close(); return m;
    };
    const champs = []; for (const [n, o, s] of CHAMPS) champs.push([n, await lire(o, s)]);
    const codes = []; for (const [n, o, s] of CODES) codes.push([n, await lire(o, s)]);
    const compo = await lire(DISCUSSION, '#compoTexte');
    const vus = champs.filter(([, m]) => m);
    const hs = [...new Set(vus.map(([, m]) => m.h))], ps = [...new Set(vus.map(([, m]) => m.px))], exs = [...new Set(vus.map(([, m]) => m.ex))];
    const cs = [...new Set(codes.filter(([, m]) => m).map(([, m]) => m.h + '/' + m.px))];
    const absents = champs.concat(codes).filter(([, m]) => !m).map(([n]) => n);
    dit('5. les barres d\'écriture : même hauteur, même texte, même exemple ; la discussion écrit pareil ; trois codes identiques',
      !absents.length && hs.length === 1 && ps.length === 1 && exs.length === 1 && compo && compo.px === ps[0] && ps[0] >= 16 && cs.length === 1,
      (absents.length ? 'absents : ' + absents.join(', ') + ' · ' : '') + 'hauteurs ' + hs.join('/') + ' · textes ' + ps.join('/') + ' px · exemples ' + exs.join(' / ')
      + ' · discussion ' + (compo ? compo.px + ' px' : 'absente') + ' · codes ' + cs.join(' | '));

    /* 6 */
    {
      const { p, ctx } = await page(`openSettings(); setTimeout(()=>openBibles(), 120);`, 1700);
      const r = await p.evaluate(() => {
        const ico = document.querySelector('#settingsVeil .set-ico'), sig = document.querySelector('#biblesVeil .bible-sig');
        const ligne = document.querySelector('#biblesVeil .bible-item'), carte = document.querySelector('#settingsVeil .set-groupe');
        const tete = document.querySelector('#biblesVeil .sheet-title .st-ico svg'), mene = document.querySelector('#bibleGo .set-ico svg');
        const nu = (s) => s ? s.innerHTML.replace(/\s+/g, ' ') : null;
        return { ico: ico && +ico.getBoundingClientRect().height.toFixed(1), sig: sig && +sig.getBoundingClientRect().height.toFixed(1),
          rl: ligne && getComputedStyle(ligne).borderTopLeftRadius, rc: carte && getComputedStyle(carte).borderTopLeftRadius,
          h: ligne && +ligne.getBoundingClientRect().height.toFixed(1), icone: !!tete && nu(tete) === nu(mene) };
      });
      dit('6. la page des versions à la mesure des Réglages : sigle à la hauteur des pastilles, arrondi des cartes, icône de la ligne qui y mène',
        r.ico && Math.abs(r.ico - r.sig) < 0.6 && r.rl === r.rc && r.icone && r.h >= 54,
        'pastille ' + r.ico + ' / sigle ' + r.sig + ' px · arrondi carte ' + r.rc + ' / ligne ' + r.rl + ' · ligne ' + r.h + ' px · icône ' + (r.icone ? 'la même' : 'différente'));
      await ctx.close();
    }
  } catch (e) { console.error(e); ko++; }
  finally { await nav.close(); }
  dit('7. aucune erreur', !errs.length, [...new Set(errs)].slice(0, 3).join(' | '));
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — un rôle, une taille, sur tous les écrans');
  process.exit(ko ? 1 : 0);
})();
