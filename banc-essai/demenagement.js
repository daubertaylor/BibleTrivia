/* ====== BANC « L'ANCIENNE ADRESSE CONDUIT À YADAQUIZ.APP, AVEC LA PARTIE » (v436) ======
   « Je vois daubertaylor.github.io quand des gens veulent installer le jeu. Je
     préfère qu'il soit écrit yadaquiz.app, pas mon nom. » (IMG_5479)
   Et la règle absolue : jamais la progression d'un joueur remise à zéro. Les
   trois adresses sont jouées par le banc, avec les vrais fichiers.
     1. un visiteur sans partie : à yadaquiz.app tout de suite, ses paramètres
        (une invitation) avec lui ;
     2. un joueur (flamme, livres, carnet, gemmes, leçons, records, réglages,
        photo) : sa partie arrive ENTIÈRE, au caractère près ; l'adresse est
        propre ; le jeu le lui dit ; rien n'est effacé à l'ancienne adresse ;
     3. s'il avait un compte : on lui propose de se reconnecter, et rien de sa
        session ne voyage ;
     4. un téléphone qui a déjà une partie à yadaquiz.app : les deux se
        réunissent, rien ne baisse d'aucun côté ; revenir une deuxième fois
        ne change plus rien ;
     5. un lien fabriqué ailleurs demande d'abord ; « Non merci » ne touche
        à rien ;
     6. le jeu INSTALLÉ depuis l'ancienne adresse ne bouge pas ;
     7. yadaquiz.app injoignable : on reste, et l'on joue ;
     8. un contenu abîmé ne casse rien ;
     9. aucune erreur.
   Usage : node banc-essai/demenagement.js */
const fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const RACINE = path.resolve(__dirname, '..');
const VIEUX = 'https://daubertaylor.github.io/BibleTrivia/', NEUF = 'https://yadaquiz.app/';
const AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/152.0.0.0 Mobile Safari/537.36';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let ko = 0;
const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const erreurs = [];
  const telephone = async (opts) => {
    const o = opts || {};
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: AND, serviceWorkers: 'block' });
    await ctx.route(/^https:\/\//, async (r) => {
      const u = new URL(r.request().url());
      if (u.hostname === 'ailleurs.exemple') return r.fulfill({ status: 200, contentType: 'text/html', body: '<a id="l" href="' + (o.lien || '') + '">lien</a>' });
      if (!['daubertaylor.github.io', 'yadaquiz.app'].includes(u.hostname)) return /supabase-js@2/.test(u.href) ? r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }) : r.abort();
      if (o.coupe && u.hostname === 'yadaquiz.app') return r.abort();
      let p = decodeURIComponent(u.pathname); if (u.hostname !== 'yadaquiz.app') p = p.replace(/^\/BibleTrivia(?=\/|$)/, '');
      p = p.replace(/^\/+/, ''); if (p === '' || p.endsWith('/')) p += 'index.html';
      const f = path.join(RACINE, p); if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ status: 200, contentType: TYPES[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
    });
    if (o.installe) await ctx.addInitScript(() => { const m = window.matchMedia.bind(window); window.matchMedia = (q) => /display-mode: standalone/.test(q) ? { matches: true, addEventListener() {}, addListener() {} } : m(q); });
    const p = await ctx.newPage(); p.on('pageerror', e => erreurs.push(e.message)); p._ctx = ctx; return p;
  };
  const pret = (p) => p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
  const modale = (p, re, ms) => p.waitForFunction((re) => { const v = document.getElementById('modalVeil'); return !!v && new RegExp(re).test(v.textContent); }, re, { timeout: ms || 9000 }).then(() => true).catch(() => false);
  /* Poser une partie à une adresse, sans que le jeu s'en mêle (une page vide de la même adresse). */
  const semer = async (p, adresse, quoi) => { await p._ctx.route(adresse + 'vide', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>' })); await p.goto(adresse + 'vide'); await p.evaluate((q) => { for (const k in q) localStorage.setItem(k, q[k]); }, quoi); };
  const jour = (n) => { const d = new Date(Date.now() + n * 86400000); return d.toISOString().slice(0, 10); };
  const serie = (a, b) => { const l = []; for (let i = a; i >= b; i--) l.push(jour(-i)); return l; };
  const carnet = (n, x) => Array.from({ length: n }, (_, i) => ({ k: x + i, q: 'Question ' + x + i + ' « où ? » ' + 'é'.repeat(40), c: 'Oui', o: ['Oui', 'Non', 'Peut-être', 'Jamais'], p: 0, n: 1, maj: 1000 + i }));
  const PARTIE = { bt_profile: JSON.stringify({ name: 'Élise', color: '#7BC86B', photoMaj: 5 }), bt_photo: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(9000),
    bt_daily: JSON.stringify({ last: jour(0), streak: 61, score: 9, total: 10, jours: serie(60, 0), geles: [], gels: 2, palier: 60, parties: 88, palierParties: 60 }),
    bt_progress: JSON.stringify({ books: { 'Genèse': 14, 'Jonas': 9 }, totalCorrect: 905, bestStreak: 23, flawless: 4, ach: {} }), bt_stats: JSON.stringify({ bestScore: 900, bestPct: 97, games: 88 }),
    bt_parcours: JSON.stringify({ faites: {} }), bt_tresor: JSON.stringify({ gains: {}, depenses: {} }), bt_errbook: JSON.stringify(carnet(300, 'e')), bt_seen: JSON.stringify(Array.from({ length: 400 }, (_, i) => 'vue-' + i)),
    bt_jeux: JSON.stringify({ livres: { record: 12 } }), bt_settings: JSON.stringify({ sfx: false, music: false, volume: 0.3, bible: 'lsg', scene: 'canyon', majGout: 7 }), bt_langue: 'fr', bt_fs_hint: '1' };
  try {
    /* 1, 6, 7, en même temps */
    const un = (async () => { const p = await telephone(); await p.goto(VIEUX + '?groupe=ABCD'); await pret(p); await p.waitForTimeout(900); const u = p.url(); await p._ctx.close(); return u; })();
    const six = (async () => { const p = await telephone({ installe: true }); await semer(p, VIEUX, PARTIE); await p.goto(VIEUX); await pret(p); await p.waitForTimeout(900); const r = [p.url(), await p.evaluate(() => loadDaily().streak)]; await p._ctx.close(); return r; })();
    const sept = (async () => { const p = await telephone({ coupe: true }); await semer(p, VIEUX, PARTIE); await p.goto(VIEUX); await pret(p); await p.waitForTimeout(900); const r = [p.url(), await p.evaluate(() => loadDaily().streak)]; await p._ctx.close(); return r; })();
    const [u1, e6, e7] = await Promise.all([un, six, sept]);
    dit('1. un visiteur sans partie arrive à yadaquiz.app, son invitation avec lui', new URL(u1).hostname === 'yadaquiz.app', u1);
    /* 2 */
    const p = await telephone(); await semer(p, VIEUX, PARTIE); await p.goto(VIEUX); await p.waitForURL(/yadaquiz\.app/, { timeout: 15000 }); await pret(p);
    const mot2 = await modale(p, "Ta partie t'a suivi");
    const e2 = await p.evaluate(() => ({ url: location.href, mot: document.querySelector('#modalVeil .modal-msg, #modalVeil p') ? document.getElementById('modalVeil').textContent : document.getElementById('modalVeil').textContent, serie: loadDaily().streak, vivante: flammeVivante(), gels: loadDaily().gels, nom: profile.name, photo: photoProfil().length, genese: loadProgress().books['Genèse'], carnet: loadErrbook().length, vues: loadSeen().size, volume: settings.volume, jeux: localStorage.getItem('bt_jeux'), reste: sessionStorage.getItem('bt_arrivee') }));
    const brut2 = await p.evaluate((ks) => { const o = {}; ks.forEach(k => { o[k] = localStorage.getItem(k); }); return o; }, ['bt_photo', 'bt_errbook', 'bt_seen', 'bt_jeux', 'bt_tresor']);
    dit('2. sa partie arrive entière, l\'adresse est propre, le jeu le dit', mot2 && e2.url === NEUF && e2.serie === 61 && e2.vivante && e2.gels === 2 && e2.nom === 'Élise' && e2.genese === 14 && e2.carnet === 300 && e2.vues === 400 && e2.volume === 0.3 && e2.reste === null && /61 jours d'affilée/.test(e2.mot) && /yadaquiz\.app/.test(e2.mot)
      && ['bt_photo', 'bt_errbook', 'bt_seen', 'bt_jeux'].every(k => brut2[k] === PARTIE[k]), JSON.stringify(Object.assign({}, e2, { mot: e2.mot.replace(/\s+/g, ' ').slice(0, 190) })));
    await p.goto(VIEUX + 'vide'); const reste = await p.evaluate((q) => Object.keys(q).filter(k => localStorage.getItem(k) !== q[k]), PARTIE);
    dit('   … et rien n\'est effacé à l\'ancienne adresse', reste.length === 0, reste.join());
    /* 4b : revenir une deuxième fois */
    const avant = await (async () => { await p.goto(NEUF); await pret(p); return p.evaluate(() => sauvegardeCanonique(sauvegardeIci())); })();
    await p.goto(VIEUX); await p.waitForURL(/yadaquiz\.app/, { timeout: 15000 }); await pret(p); await modale(p, "Ta partie t'a suivi");
    const apres = await p.evaluate(() => sauvegardeCanonique(sauvegardeIci())); await p._ctx.close();
    /* 3 */
    const c = await telephone(); await semer(c, VIEUX, Object.assign({}, PARTIE, { 'sb-essai-auth-token': JSON.stringify({ access_token: 'SECRET' }) }));
    let fragment = ''; c.on('framenavigated', f => { if (/#partie=/.test(f.url())) fragment = f.url(); });
    await c.goto(VIEUX); await c.waitForURL(/yadaquiz\.app/, { timeout: 15000 }); await pret(c); const mot3 = await modale(c, 'Reconnecte-toi');
    const e3 = await c.evaluate(() => ({ jeton: Object.keys(localStorage).filter(k => /^sb-/.test(k)), b: [...document.querySelectorAll('#modalVeil button')].map(b => b.textContent.trim()), tout: JSON.stringify(Object.assign({}, localStorage)).includes('SECRET') }));
    dit('3. avec un compte : on lui propose de se reconnecter, sa session ne voyage pas', mot3 && !e3.jeton.length && !e3.tout && e3.b.includes('Se connecter') && e3.b.includes('Plus tard'), JSON.stringify(e3)); await c._ctx.close();
    /* 4 */
    const d = await telephone(); await semer(d, NEUF, { bt_profile: JSON.stringify({ name: 'Élise M.', color: '#4C86E8', photoMaj: 1 }), bt_daily: JSON.stringify({ last: jour(0), streak: 2, jours: serie(1, 0).concat(serie(80, 75)).sort(), geles: [], gels: 0, palier: 0, parties: 9, palierParties: 0 }),
      bt_progress: JSON.stringify({ books: { 'Genèse': 3, 'Matthieu': 11 }, totalCorrect: 40, bestStreak: 30, flawless: 0, ach: {} }), bt_errbook: JSON.stringify(carnet(20, 'z')), bt_fs_hint: '1', bt_langue: 'fr' });
    await semer(d, VIEUX, PARTIE); await d.goto(VIEUX); await d.waitForURL(/yadaquiz\.app/, { timeout: 15000 }); await pret(d); const mot4 = await modale(d, "Ta partie t'a suivi");
    const e4 = await d.evaluate(() => ({ nom: profile.name, serie: loadDaily().streak, jours: joursFaits().size, parties: loadDaily().parties, l: loadProgress().books, best: loadProgress().bestStreak, carnet: loadErrbook().length, jeux: localStorage.getItem('bt_jeux') }));
    dit('4. une partie des deux côtés : réunies, rien ne baisse', mot4 && e4.nom === 'Élise M.' && e4.serie === 61 && e4.jours === 67 && e4.parties === 88 && e4.l['Genèse'] === 14 && e4.l['Matthieu'] === 11 && e4.l['Jonas'] === 9 && e4.best === 30 && e4.carnet === 320 && e4.jeux === PARTIE.bt_jeux, JSON.stringify(e4));
    dit('   … revenir une deuxième fois ne change plus rien', avant === apres, avant === apres ? '' : 'différent'); await d._ctx.close();
    /* 5 et 8 */
    const e = await telephone({ lien: NEUF + '#partie=0' + Buffer.from(JSON.stringify({ v: 1, brut: PARTIE })).toString('base64url') });
    await e.goto('https://ailleurs.exemple/'); await e.click('#l'); await e.waitForURL(/yadaquiz\.app/); await pret(e); const mot5 = await modale(e, "Une partie t'attend");
    const e5 = await e.evaluate(() => { const r = { serie: loadDaily().streak, nom: profile.name }; const b = [...document.querySelectorAll('#modalVeil button')].find(b => b.textContent.trim() === 'Non merci'); r.b = !!b; if (b) b.click(); return r; });
    await e.waitForTimeout(700); const f5 = await e.evaluate(() => [loadDaily().streak, profile.name]);
    dit('5. un lien fabriqué ailleurs demande d\'abord ; « Non merci » ne touche à rien', mot5 && e5.serie === 0 && e5.b && f5[0] === 0 && !f5[1], JSON.stringify({ mot5, e5, f5 }));
    dit('6. le jeu installé depuis l\'ancienne adresse ne bouge pas', e6[0] === VIEUX && e6[1] === 61, e6.join(' '));
    dit('7. yadaquiz.app injoignable : on reste, et l\'on joue', e7[0] === VIEUX && e7[1] === 61, e7.join(' '));
    await e.goto('about:blank'); await e.goto(NEUF + '#partie=1AAAAzzz'); await pret(e); await e.waitForTimeout(900);
    dit('8. un contenu abîmé ne casse rien', await e.evaluate(() => state.screen === 'mode' && !document.getElementById('modalVeil') && !sessionStorage.getItem('bt_arrivee')));
    dit('9. aucune erreur', !erreurs.length, erreurs.slice(0, 3).join(' | '));
  } catch (err) { dit('le banc s\'est arrêté : ' + String(err && err.message).split('\n')[0], false); }
  finally { await nav.close().catch(() => {}); }
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — on arrive toujours à yadaquiz.app, et personne n\'y perd rien');
  process.exit(ko ? 1 : 0);
})();
