/* ====== UN BOUTON QUI S'ENFONCE NE SE GRISE JAMAIS, QUEL QUE SOIT LE GESTE (v438) ======
   « Des fois, lorsque je sélectionne un bouton d'une certaine manière, il y a
     l'effet grisé qui réapparaît, alors qu'on l'avait retiré sur les boutons
     qui s'enfoncent. » (Taylor)
   enfoncement.js regardait UN toucher, tout seul. Ici, sur chaque bouton à
   rebord de chaque écran, les gestes qui s'enchaînent comme dans la vraie vie :
     A. un toucher bref, puis aussitôt un appui qui dure plus d'une seconde ;
     B. un toucher bref, un souffle, puis un appui long ;
     C. trois touchers rapides ;
     D. un toucher sur un bouton, puis un appui long sur son voisin, puis retour.
   Et la règle qui va avec : ce qui a un relief se touche, ce qui se lit n'en a
   pas (« Découvrir » avait l'air d'un bouton) ; le drapeau de la langue, lui,
   en est un : même hauteur et même rebord que la flèche d'en face.
   À chaque image : aucun voile visible posé dessus, et ni sa couleur, ni sa
   pleine opacité, ni ses filtres ne changent. Les clics sont retenus : on juge
   le toucher, pas ce qu'il ouvre.
   Usage : node banc-essai/gris.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 900) + ')' : '')); };
const GRP = "compte.dispo=true; compte.session={ user:{ id:'moi-0', email:'j@e.net' } }; compte.etape='connecte'; grp.installe=true; grp.ouverts=true; grp.message=''; grp.etat={ participe:'ok', moderateur:false, ouverts:true }; grp.liste=[{ id:'g-1', nom:'Famille', teinte:2, ouvert:false, code:'ABC23456', nb_membres:2, non_lus:0, dernier_message:new Date().toISOString(), apercu:null }]; grp.publics=[]; ";
const ECRANS = [
  ['accueil', "state.screen='mode'; render();"], ['solo', "state.mode='solo'; state.revision=false; state.screen='setup'; render();"],
  ['mode groupe', "state.mode='group'; state.teams=[{name:'Taylor'},{name:'Léa'}]; state.screen='setup'; render();"], ['une question', "state.mode='solo'; startGame();"],
  ['la réponse', "state.mode='solo'; startGame(); state.soloSelected=state.questions[0].answer; state.revealed=true; render();"], ['la réponse à plusieurs', "state.mode='group'; state.teams=[{name:'Taylor'},{name:'Léa'}]; startGame(); state.revealed=true; render();"],
  ['fin de partie', "state.mode='solo'; startGame(); state.screen='end'; state.soloScore=80; state.soloCorrect=3; state.soloBestStreak=2; state.soloMissed=[]; render();"],
  ['quitter', "state.mode='solo'; startGame(); confirmLeaveGame();"], ['progression', "state.screen='parcours'; render();"],
  ['profil', "state.screen='profile'; render();"], ['en ligne', "state.screen='online'; render();"],
  ['salon', "net.isHost=true; net.code='42CJ'; net.joueurs={}; majAdversaire(); state.screen='online-room'; render();"],
  ['parcours', "allerOnglet('parcours');"], ['la flèche du parcours', "allerOnglet('parcours'); setTimeout(()=>{ document.getElementById('app').scrollTop = 2400; }, 700);"],
  ['jeux', "state.screen='jeux'; render(); majBarre();"], ['un jeu', "lancerJeu('livres');"], ['qui ? où ?', "lancerJeu('quiou');"], ['fin de jeu', "lancerJeu('livres'); jeu.pct=60; jeu.bons=3; jeu.points=60; state.screen='jeu-fin'; render();"],
  ['groupes', GRP + "state.screen='groupes'; render(); majBarre();"], ['une discussion', GRP + "grp.courant='g-1'; state.screen='groupe'; render(); majCompo();"],
  ['réglages', "state.screen='mode'; render(); openSettings();"], ['bibles', "state.screen='mode'; render(); openSettings(); setTimeout(()=>openBibles(),300);"], ['langues', "state.screen='mode'; render(); openLangues();"],
];
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [], vus = new Map(), fautes = [], titres = [], VOIES = 4; let drapeau = false;
  const voie = async (v) => {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
      localStorage.setItem('bt_progress', JSON.stringify({ books: { 'Genèse': 14 }, totalCorrect: 205, bestStreak: 13 }));
      window.addEventListener('click', e => { if (window.__retenir) { e.stopImmediatePropagation(); e.preventDefault(); } }, true); });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode' && !document.getElementById('depart'); } catch (e) { return false; } }, null, { timeout: 30000 });
    for (let i = v; i < ECRANS.length; i += VOIES) {
      const [nom, aller] = ECRANS[i];
      try { await p.evaluate(q => { window.__retenir = false; document.querySelectorAll('.modal-veil, .sheet-veil').forEach(x => x.remove()); new Function(q)(); }, aller); } catch (e) { errs.push(nom + ' : ' + e.message.split('\n')[0]); continue; }
      await p.waitForTimeout(1500);
      const t = await p.evaluate(() => { const o = []; document.querySelectorAll('.grp-h, .jx-tete, .award-label > span, .parcours-h > *').forEach(e => { const c = getComputedStyle(e); if (e.offsetWidth && (c.boxShadow !== 'none' || !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor))) o.push('le titre « ' + e.textContent.trim() + ' » a l\'air d\'un bouton'); });
        const l = document.querySelector('.page-tete .lang-btn'); if (l) { const f = l.closest('.page-tete').querySelector('.sheet-grab'), a = l.getBoundingClientRect(), b = f.getBoundingClientRect(); if (Math.abs(a.height - b.height) > 0.5 || Math.abs(a.top - b.top) > 0.5 || rebordDe(getComputedStyle(l)) !== rebordDe(getComputedStyle(f))) o.push('le drapeau n\'est pas le jumeau de la flèche'); else window.__drapeau = true; } return { o, drapeau: !!l }; });
      titres.push(...t.o.map(x => nom + ' : ' + x)); if (t.drapeau) drapeau = true;
      const deja = [...vus.keys()];
      const r = await p.evaluate(async ({ deja }) => {
        window.__retenir = true; const d = (ms) => new Promise(r => setTimeout(r, ms)), out = [], pris = [];
        const nomDe = (b) => (b.id ? '#' + b.id : '') + '.' + [...b.classList].filter(c => !/^(onde|onde-part|has-gs|gs-on|vu)$/.test(c)).slice(0, 3).join('.');
        for (const b of document.querySelectorAll('button, .mode-card')) {
          const q = b.getBoundingClientRect(); if (b.disabled || q.width < 8 || q.height < 8 || q.bottom < 4 || q.top > innerHeight - 4 || q.right < 4 || q.left > innerWidth - 4) continue;
          const cs = getComputedStyle(b); if (cs.visibility === 'hidden' || +cs.opacity < 0.9 || rebordDe(cs) < 2 || b.matches(SANS_ENFONCER)) continue;
          const x = Math.max(2, Math.min(innerWidth - 2, q.left + q.width / 2)), y = Math.max(2, Math.min(innerHeight - 2, q.top + q.height / 2)), dessus = document.elementFromPoint(x, y);
          if (!dessus || dessus.closest('button, .mode-card') !== b) continue;
          const n = nomDe(b); if (deja.includes(n) || pris.some(k => k.n === n)) continue; pris.push({ n, b, x, y });
        }
        const env = (k, t) => { const c = document.elementFromPoint(k.x, k.y) || k.b, cible = k.b.contains(c) ? c : k.b; cible.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, composed: true, pointerId: 7, pointerType: 'touch', isPrimary: true, button: 0, clientX: k.x, clientY: k.y })); };
        const etat = (b) => { const a = getComputedStyle(b, '::before'), cs = getComputedStyle(b), m = /rgba?\(([^)]+)\)/.exec(a.backgroundColor), al = m ? (m[1].split(/[, /]+/).length > 3 ? +m[1].split(/[, /]+/)[3] : 1) : 0;
          const nul = a.content === 'none' || a.display === 'none' || /matrix\(0\.00/.test(a.transform); return { voile: nul ? 0 : al * +a.opacity, fond: cs.backgroundColor + cs.backgroundImage.slice(0, 200), op: +cs.opacity, f: cs.filter }; };
        for (let i = 0; i < pris.length; i++) {
          const k = pris[i], voisin = pris[i + 1] || pris[i - 1], avant = etat(k.b); let pire = 0, quand = '', autre = '', fin = false, geste = '';
          (function pas() { const e = etat(k.b); if (e.voile > pire) { pire = e.voile; quand = geste; } if (e.fond !== avant.fond) autre = autre || geste + ' fond'; if (Math.abs(e.op - avant.op) > 0.02) autre = autre || geste + ' opacité ' + e.op; if (e.f !== avant.f) autre = autre || geste + ' filtre ' + e.f; if (!fin) requestAnimationFrame(pas); })();
          const bref = async (z, t) => { env(z, 'pointerdown'); await d(40); env(z, 'pointerup'); await d(t); };
          const long = async (z, t) => { env(z, 'pointerdown'); await d(t); env(z, 'pointerup'); };
          geste = 'A'; await bref(k, 90); await long(k, 1050); await d(120);
          geste = 'B'; await bref(k, 420); await long(k, 650); await d(60);
          geste = 'C'; await bref(k, 60); await bref(k, 60); await bref(k, 200);
          if (voisin) { geste = 'D'; await bref(k, 60); await long(voisin, 300); await long(k, 700); }
          await d(160); fin = true; out.push({ n: k.n, pire: +pire.toFixed(3), quand, autre });
        }
        window.__retenir = false; return out;
      }, { deja });
      for (const x of r) { if (!vus.has(x.n)) vus.set(x.n, nom); if (x.pire > 0.012 || x.autre) fautes.push(nom + ' ' + x.n + ' : ' + (x.pire > 0.012 ? 'voile ' + x.pire + ' (' + x.quand + ')' : '') + ' ' + x.autre); }
    }
    await ctx.close();
  };
  try { await Promise.all([0, 1, 2, 3].map(voie)); } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('1. quel que soit le geste, aucun bouton à rebord ne se grise', vus.size >= 20 && !fautes.length, vus.size + ' sortes de boutons ; ' + (fautes.length + ' grisés : ' + fautes.join(' | ')));
  dit('2. un titre ne ressemble pas à un bouton, et le drapeau de la langue en est un', drapeau && !titres.length, titres.slice(0, 5).join(' | '));
  dit('3. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — ce qui s\'enfonce garde sa couleur');
  process.exit(ko ? 1 : 0);
})();
