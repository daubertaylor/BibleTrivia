/* ====== L'HUMEUR DE YADA (v437) ======
   « Intégrer un système : le petit caméléon là, il sera fâché, il sera en train
     de pleurer… directement en voyant l'icône sur le menu du jeu. » (Taylor)
     1. la règle, jour par jour : joué aujourd'hui, content ; pas encore, neutre
        (triste à partir de 18 h) ; un ou deux jours manqués, il pleure ; trois à
        sept, il se fâche ; au-delà, il pâlit ; un jour gelé n'est pas manqué ;
        qui arrive, ou une mémoire illisible : neutre ;
     2. l'accueil la montre : la couleur de la peau, la bonne bouche et elle
        seule, les larmes seulement quand il pleure ou qu'il est triste ;
     3. l'écran de chargement, lui, garde l'image d'origine, neutre et verte, de
        la première image à la dernière, quelle que soit l'humeur (« je pense que
        ça doit être l'image originale tout le temps ») ;
     4. une partie finie, et l'accueil redevient content sans recharger ;
     5. lire l'humeur n'écrit rien dans la mémoire du joueur ;
     6. aucune erreur.
   Usage : node banc-essai/humeurs.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const { HUMEURS, PAL } = require('../contenu/cameleon.js');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + d + ')' : '')); };
const cle = (t) => t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0');
const MIDI = new Date(2027, 2, 10, 12, 0, 0), SOIR = new Date(2027, 2, 10, 20, 30, 0);
const ilya = (n) => { const t = new Date(MIDI); t.setDate(t.getDate() - n); return cle(t); };
const rgb = (h) => 'rgb(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(', ') + ')';
const CAS = [
  ['qui arrive', MIDI, null, 'neutre'], ['une mémoire illisible', MIDI, '{{', 'neutre'],
  ['joué aujourd\'hui', MIDI, { last: ilya(0), streak: 5 }, 'content'], ['joué aujourd\'hui, le soir', SOIR, { last: ilya(0), streak: 5 }, 'content'],
  ['joué hier, à midi', MIDI, { last: ilya(1), streak: 4 }, 'neutre'], ['joué hier, le soir', SOIR, { last: ilya(1), streak: 4 }, 'triste'],
  ['un jour manqué', MIDI, { last: ilya(2), streak: 4 }, 'pleure'], ['deux jours manqués', MIDI, { last: ilya(3), streak: 4 }, 'pleure'],
  ['un jour manqué, gelé', MIDI, { last: ilya(2), streak: 4, geles: [ilya(1)], jours: [ilya(2), ilya(3)] }, 'neutre'],
  ['trois jours manqués', MIDI, { last: ilya(4), streak: 4 }, 'fache'], ['sept jours manqués', MIDI, { last: ilya(8), streak: 4 }, 'fache'],
  ['dix jours manqués', MIDI, { last: ilya(11), streak: 4 }, 'oublie'], ['un an', MIDI, { last: '2026-03-01', streak: 1 }, 'oublie'],
];
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  const ouvrir = async (quand, daily, avant) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.clock.install({ time: quand });
    await p.addInitScript((d) => { if (sessionStorage.getItem('pose')) return; sessionStorage.setItem('pose', '1'); localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); if (d) localStorage.setItem('bt_daily', typeof d === 'string' ? d : JSON.stringify(d)); }, daily);
    if (avant) await p.addInitScript(avant);
    await p.goto(URL); return { ctx, p };
  };
  const accueil = (p) => p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart') && !!document.querySelector('.hero-icon'); } catch (e) { return false; } }, null, { timeout: 25000 });
  const lire = (p, sel) => p.evaluate((sel) => { const h = document.querySelector(sel); if (!h) return null; const q = s => h.querySelector(s), c = e => getComputedStyle(e);
    return { hum: (/hum-(\w+)/.exec(h.className) || [])[1] || '', peau: c(q('.h1')).fill, bouches: [...h.querySelectorAll('.h4 > *')].filter(e => +c(e).opacity > 0.5).map(e => e.getAttribute('class')).join(), larmes: [...h.querySelectorAll('.dp-tete > u')].filter(e => c(e).display !== 'none').length, eau: +getComputedStyle(q('.dp-oeil'), '::after').opacity }; }, sel);
  try {
    /* 1 et 5 : la règle, sur une seule page dont on change l'heure et la mémoire */
    const { ctx, p } = await ouvrir(MIDI, { last: ilya(0), streak: 5 }); await accueil(p);
    const faux = [], ecrit = [], peints = [];
    for (const [nom, t, d, att] of CAS) {
      await p.clock.setSystemTime(t);
      const r = await p.evaluate((d) => { if (d) localStorage.setItem('bt_daily', typeof d === 'string' ? d : JSON.stringify(d)); else localStorage.removeItem('bt_daily'); const a = localStorage.getItem('bt_daily'); const h = humeurYada(); return [h, a === localStorage.getItem('bt_daily')]; }, d);
      if (r[0] !== att) faux.push(nom + ' : ' + r[0] + ' au lieu de ' + att); if (!r[1]) ecrit.push(nom);
    }
    dit('1. l\'humeur suit la journée et les jours manqués, gels compris (' + CAS.length + ' cas)', !faux.length, faux.join(' | '));
    /* 2 : peinte à l'accueil */
    for (const [nom, t, d, att] of [CAS[2], CAS[4], CAS[5], CAS[6], CAS[9], CAS[11]]) {
      await p.clock.setSystemTime(t);
      await p.evaluate((d) => { localStorage.setItem('bt_daily', JSON.stringify(d)); state.screen = 'mode'; render(); }, d);
      await p.waitForTimeout(60);
      const v = await lire(p, '.hero-icon'), u = HUMEURS[att];
      const bon = v && v.hum === att && v.peau === rgb(PAL[u.pal].tete) && v.bouches === 'b-' + u.bouche && v.larmes === (u.larme ? (u.larme > 1 ? 4 : 1) : 0) && v.eau === (u.larme ? 1 : 0);
      if (!bon) peints.push(att + ' ' + JSON.stringify(v));
    }
    dit('2. l\'accueil la montre : la couleur, une seule bouche, les larmes seulement s\'il est triste', !peints.length, peints.join(' | '));
    /* 4 : une partie, et il est content */
    await p.clock.setSystemTime(MIDI);
    const apres = await p.evaluate((d) => { localStorage.setItem('bt_daily', JSON.stringify(d)); state.screen = 'mode'; render(); const a = document.querySelector('.hero-icon').className; saveDaily({ last: dayKey(0) }); render(); return [a, document.querySelector('.hero-icon').className]; }, { last: ilya(3), streak: 4 });
    dit('4. une partie finie, l\'accueil redevient content sans recharger', /hum-pleure/.test(apres[0]) && /hum-content/.test(apres[1]), apres.join(' → '));
    await ctx.close();
    /* 3 : l'écran de chargement */
    const b = await ouvrir(MIDI, { last: ilya(2), streak: 4 }, () => { window.__vu = []; const pas = () => { const d = document.getElementById('depart'); if (d) { const h = d.querySelector('.h1'); if (h) window.__vu.push([getComputedStyle(h).fill, d.className]); } requestAnimationFrame(pas); }; requestAnimationFrame(pas); });
    await accueil(b.p);
    const vu = await b.p.evaluate(() => window.__vu);
    const couleurs = [...new Set(vu.map(x => x[0]))], humeurs = vu.filter(x => /hum-/.test(x[1])).length, acc = await lire(b.p, '.hero-icon');
    dit('3. chargement : l\'image d\'origine, neutre et verte, du début à la fin ; l\'humeur attend l\'accueil', vu.length > 20 && couleurs.length === 1 && couleurs[0] === rgb('#6FE05A') && !humeurs && acc.hum === 'pleure', JSON.stringify({ couleurs, humeurs, images: vu.length, accueil: acc.hum }));
    await b.ctx.close();
    dit('5. lire l\'humeur n\'écrit rien dans la mémoire du joueur', !ecrit.length, ecrit.join(' | '));
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 300)); }
  dit('6. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — son visage dit où l\'on en est');
  process.exit(ko ? 1 : 0);
})();
