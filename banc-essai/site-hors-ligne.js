/* ====== BANC « LE SITE HORS LIGNE, DANS LE JEU » (v424) ======
   « Lorsqu'on n'a pas de connexion, si on clique sur À propos ou sur les
     versets, ça lance une page de navigateur bizarre : mieux vaut afficher
     un message "pas de connexion". » Une page du site jamais ouverte n'est
   pas rangée par le service worker ; hors ligne, son secours rendait la page
   du JEU dans le cadre du site. Le banc joue le jeu installé avec son VRAI
   service worker :
     1. hors ligne, « À propos » jamais ouvert : pas le jeu dans le cadre,
        mais la carte « Pas de connexion », avec « Réessayer » ;
     2. le réseau revient : la page se recharge toute seule et s'affiche ;
     3. une page déjà ouverte une fois s'affiche hors ligne, comme avant
        (pas de carte) ;
     4. aucune erreur.
   Usage : node banc-essai/site-hors-ligne.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dire = (bon, txt) => { if (!bon) ko++; console.log('  ' + (bon ? 'OK  ' : 'KO  ') + txt); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await ctx.route('**/supabase-js@2*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await ctx.route('**/*.supabase.co/**', (r) => r.abort());
  await ctx.route('**/googlesyndication.com/**', (r) => r.abort());
  await p.addInitScript(() => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    localStorage.setItem('bt_fs_hint', '1');
  });
  const pret = async () => {
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
    await p.waitForTimeout(500);
  };
  const etatCadre = () => p.evaluate(() => {
    const v = document.getElementById('siteVeil');
    const f = v && v.querySelector('.site-cadre');
    let jeuDedans = false, titre = '';
    try { const d = f.contentDocument; jeuDedans = !!(d && d.getElementById('app')); titre = d ? d.title : ''; } catch (e) {}
    const carte = v && v.querySelector('.site-hors-ligne');
    return { ouvert: !!v, carte: !!(carte && carte.isConnected), texte: carte ? carte.innerText.replace(/\s+/g, ' ') : '', jeuDedans, titre };
  });
  try {
    await p.goto(URL);
    await pret();
    /* le service worker prend la main (installé, actif, il contrôle la page) */
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload(); await pret();
    const controle = await p.evaluate(() => !!navigator.serviceWorker.controller);
    dire(controle, '   le vrai service worker contrôle la page');

    /* 3 d'abord : la FAQ, ouverte une fois en ligne, puis fermée */
    await p.evaluate(() => ouvrirSite('faq/'));
    await p.waitForFunction(() => { const v = document.getElementById('siteVeil'); return v && v.classList.contains('site-pret'); }, null, { timeout: 15000 });
    await p.waitForTimeout(1500);
    await p.evaluate(() => fermerFeuilleGroupe('siteVeil'));
    await p.waitForTimeout(900);

    await ctx.setOffline(true);
    await p.evaluate(() => ouvrirSite('mentions-legales/', 'Mentions légales'));
    await p.waitForTimeout(2500);
    let r = await etatCadre();
    dire(r.ouvert && r.carte && !r.jeuDedans && /Pas de connexion/.test(r.texte) && /Réessayer/.test(r.texte),
      '1. hors ligne, page jamais ouverte : la carte « ' + r.texte + ' » (le jeu dans le cadre : ' + r.jeuDedans + ')');

    await ctx.setOffline(false);
    await p.evaluate(() => window.dispatchEvent(new Event('online')));
    await p.waitForTimeout(3000);
    r = await etatCadre();
    dire(!r.carte && /Mentions/i.test(r.titre), '2. le réseau revient : la page se recharge seule — « ' + r.titre + ' »');
    await p.evaluate(() => fermerFeuilleGroupe('siteVeil'));
    await p.waitForTimeout(900);

    await ctx.setOffline(true);
    await p.evaluate(() => ouvrirSite('faq/'));
    await p.waitForTimeout(2500);
    r = await etatCadre();
    dire(!r.carte && !r.jeuDedans && /FAQ|Questions/i.test(r.titre), '3. hors ligne, page déjà ouverte : elle s\'affiche (« ' + r.titre + ' »), pas de carte');
    await ctx.setOffline(false);
  } catch (e) { ko++; console.log('  KO  le banc a planté : ' + (e && e.message)); }
  dire(!errs.length, '4. aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' DÉFAUT(S)' : '\n  OK — hors ligne, le site dit « Pas de connexion » au lieu de montrer le jeu dans le jeu');
  process.exit(ko ? 1 : 0);
})();
