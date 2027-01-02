/* ====== UNE PAGE NE SE RANGE QUE SOUS SON PROPRE NUMÉRO (v447) ======
   Une publication n'arrive pas partout au même instant : à la v446, sw.js était déjà le neuf pendant que
   l'hébergeur servait encore l'ancienne page. Un téléphone qui se mettait à jour à ce moment-là rangeait
   l'ancienne page sous le nouveau numéro, et s'y croyait à jour. Le banc rejoue ce passage, avec son propre
   petit serveur :
     1. la version d'avant est installée et s'ouvre hors ligne ;
     2. pendant la publication (sw.js neuf, page ancienne) : rien ne s'installe, l'ancienne version reste
        entière et s'ouvre hors ligne ;
     3. la page arrive : la nouvelle version s'installe, et la page rangée porte bien son numéro ;
     4. elle s'ouvre hors ligne ;
     5. aucune erreur.
   Usage : node banc-essai/sw-meme-version.js [url, ignorée] [dossier du jeu] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const RACINE = path.resolve(process.argv[3] || path.join(__dirname, '..'));
let ko = 0; const dit = (q, b, d) => { if (!b) ko++; console.log('  ' + (b ? 'OK  ' : 'KO  ') + q + (d ? '   (' + String(d).slice(0, 420) + ')' : '')); };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const page = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(RACINE, 'sw.js'), 'utf8');
const V = /VERSION_JEU\s*=\s*["'`]v(\d+)/.exec(page)[1], AVANT = 'v' + (V - 1), NEUVE = 'v' + V;
const pageA = page.replace(/(VERSION_JEU\s*=\s*["'`])v\d+/, '$1' + AVANT), swA = sw.replace('yada-' + NEUVE, 'yada-' + AVANT);
let servi = { page: pageA, sw: swA };
(async () => {
  const serveur = http.createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0]), ecrire = (b, t) => { res.writeHead(200, { 'content-type': t, 'cache-control': 'no-cache' }); res.end(b); };
    if (p === '/' || p === '/index.html') return ecrire(servi.page, TYPES['.html']); if (p === '/sw.js') return ecrire(servi.sw, TYPES['.js']);
    fs.readFile(path.join(RACINE, path.normalize(p)), (err, b) => { if (err || p.includes('..')) { res.writeHead(404); return res.end('404'); } ecrire(b, TYPES[path.extname(p)] || 'application/octet-stream'); });
  });
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok)); const BASE = 'http://127.0.0.1:' + serveur.address().port + '/';
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, serviceWorkers: 'allow' });
    await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' })); await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
    await ctx.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    let p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    const ouvrir = async () => { await p.goto(BASE).catch(() => {}); return p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 }).then(() => p.evaluate(() => VERSION_JEU)).catch(() => 'ne s\'ouvre pas'); };
    const etat = () => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(), c = (await caches.keys()).filter(k => /^yada-v/.test(k)), l = {}; for (const k of c) { const h = await (await caches.open(k)).match(location.origin + '/index.html'); l[k] = h ? (/VERSION_JEU\s*=\s*["'`]([^"'`]+)/.exec(await h.text()) || [])[1] : null; } return { l, attente: !!(r && (r.waiting || r.installing)) }; });
    const maj = () => p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); try { await r.update(); } catch (e) {} const n = r.installing || r.waiting; if (!n) return 'rien'; for (let i = 0; i < 150 && !/^(activated|redundant)$/.test(n.state); i++) await new Promise(f => setTimeout(f, 100)); return n.state; });
    const horsLigne = async () => { await ctx.setOffline(true); const v = await ouvrir(); await ctx.setOffline(false); return v; };
    await ouvrir(); const pret = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => 'prêt'), new Promise(f => setTimeout(() => f('pas installé'), 20000))])); if (pret !== 'prêt') console.log('  (premier passage : ' + pret + ')'); await p.waitForTimeout(600); await ouvrir();
    const e1 = await etat(), h1 = await horsLigne(); dit('1. la version d\'avant est installée, et s\'ouvre hors ligne', e1.l['yada-' + AVANT] === AVANT && h1 === AVANT, JSON.stringify({ e1, h1 }));
    servi = { page: pageA, sw }; await ouvrir(); await p.waitForTimeout(3000); const m2 = await maj(), e2 = await etat(), h2 = await horsLigne();
    dit('2. sw.js neuf, page ancienne : rien ne s\'installe, l\'ancienne reste entière', JSON.stringify(e2.l) === JSON.stringify({ ['yada-' + AVANT]: AVANT }) && h2 === AVANT, JSON.stringify({ m2, e2, h2 }));
    servi = { page, sw }; await ouvrir(); await p.waitForTimeout(500); const m3 = await maj(); await p.waitForTimeout(800); let e3 = await etat();
    /* Chrome laisse parfois la nouvelle version attendre que l'ancienne ait fini ses requêtes (après un passage hors ligne, avec ou sans ce contrôle) : la visite suivante la met en place. */
    if (e3.attente) { await p.close(); p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.waitForTimeout(500); await ouvrir(); await p.waitForTimeout(800); e3 = await etat(); e3.visiteSuivante = true; }
    dit('3. la page arrive : la nouvelle version s\'installe, sous son numéro', JSON.stringify(e3.l) === JSON.stringify({ ['yada-' + NEUVE]: NEUVE }), JSON.stringify({ m3, e3 }));
    const h4 = await horsLigne(); dit('4. elle s\'ouvre hors ligne', h4 === NEUVE, h4); await ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a échoué : ' + e.message.slice(0, 400)); }
  dit('5. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close(); serveur.close(); console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — une page ne se range que sous son propre numéro'); process.exit(ko ? 1 : 0);
})();
