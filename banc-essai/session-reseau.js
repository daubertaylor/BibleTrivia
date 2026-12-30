/* ====== BANC « UNE MAUVAISE CONNEXION NE FERME PAS LA SESSION » (v424) ======
   « Lorsqu'on a une mauvaise connexion ou pas de connexion, ça ne doit pas
     déconnecter la session (éviter d'avoir à chaque fois "session
     déconnectée"). » Supabase rend une session vide quand il n'a pas pu
   renouveler un jeton expiré ; il ne l'efface du téléphone que si le
   serveur l'a refusée. Le banc joue un joueur connecté dont le jeton a
   expiré pendant que le jeu dormait :
     1. le renouvellement n'aboutit pas (réseau) : pas de « Ta session s'est
        fermée », une ligne calme sur la carte, et le jeu attend le réseau ;
     2. le réseau revient (« online ») : la session revient toute seule, la
        ligne s'efface ;
     3. le serveur a vraiment refusé la session (elle a disparu du
        téléphone) : là, et là seulement, on dit qu'elle s'est fermée ;
     4. on attendait le réseau, et le serveur finit par la refuser
        (SIGNED_OUT) : on le dit ;
     5. aucune erreur.
   Usage : node banc-essai/session-reseau.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko = 0;
const dire = (bon, txt) => { if (!bon) ko++; console.log('  ' + (bon ? 'OK  ' : 'KO  ') + txt); };
const FERMEE = "Ta session s'est fermée. Reconnecte-toi : ta progression est intacte.";

async function telephone(nav, o) {
  const ctx = await nav.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/supabase-js@2*', (route) => route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  await p.route('**/*.supabase.co/**', (r) => r.abort());
  await p.addInitScript((o) => {
    localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
    localStorage.setItem('bt_fs_hint', '1');
    localStorage.setItem('sb-banc-auth-token', JSON.stringify({ access_token: 'ancien', refresh_token: 'r', expires_at: 1 }));
    const SESSION = { access_token: 'neuf', user: { id: 'a1b2c3d4-9e8f-4a2b-8c7d-112233445566', email: 'joueur@exemple.fr' } };
    window.__banc = { reseau: false, ecouteurs: [] };
    window.supabase = { createClient(){
      const table = () => {
        const q = { select: () => q, eq: () => q, in: () => q, order: () => q, limit: () => q, maybeSingle: () => Promise.resolve({ data: null, error: null }), single: () => Promise.resolve({ data: null, error: { code: 'PGRST116' } }),
          upsert(){ return Promise.resolve({ error: null }); }, update(){ return q; }, insert(){ return Promise.resolve({ error: null }); },
          then: (r) => Promise.resolve({ data: [], error: null }).then(r) };
        return q;
      };
      return { from: table,
        rpc(){ return Promise.resolve({ data: null, error: null }); },
        channel(){ const a = { on: () => a, subscribe(){ return a; }, track(){ return Promise.resolve('ok'); }, untrack(){ return Promise.resolve('ok'); },
          send(){ return Promise.resolve('ok'); }, presenceState(){ return {}; }, unsubscribe(){ return Promise.resolve('ok'); } }; return a; },
        removeChannel(){ return Promise.resolve('ok'); },
        auth: {
          getSession(){
            if (window.__banc.reseau) return Promise.resolve({ data: { session: SESSION }, error: null });
            /* Le renouvellement du jeton : sans réseau, la requête n'aboutit pas
               (statut 0) ; refusée par le serveur, Supabase efface la session. */
            try { suiviJeton = o.refus ? { quand: Date.now(), statut: 400, code: 'refresh_token_not_found' } : { quand: Date.now(), statut: 0, code: 'reseau' }; } catch (e) {}
            if (o.refus) localStorage.removeItem('sb-banc-auth-token');
            return Promise.resolve({ data: { session: null }, error: { name: o.refus ? 'AuthApiError' : 'AuthRetryableFetchError' } });
          },
          onAuthStateChange(f){ window.__banc.ecouteurs.push(f); return { data: { subscription: { unsubscribe(){} } } }; },
          signOut(){ return Promise.resolve({ error: null }); },
        } };
    } };
  }, o);
  await p.goto(URL);
  await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
  await p.evaluate(() => { window.__toasts = []; const o = showMiniToast; showMiniToast = function(m){ window.__toasts.push(String(m)); return o.apply(this, arguments); }; });
  /* Le compte se réveille trois secondes après le lancement (compteDemarrer). */
  await p.waitForTimeout(4200);
  return { ctx, p, errs };
}
const lire = (p) => p.evaluate(() => ({ toasts: window.__toasts.slice(), message: compte.message, attente: !!compte.attenteReseau, connecte: compteConnecte() }));

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    let t = await telephone(nav, {});
    let r = await lire(t.p);
    dire(!r.toasts.some(x => x === FERMEE) && r.message !== FERMEE, '1. pas de réseau pour le jeton : pas de « session fermée » (bandeaux : ' + (r.toasts.join(' / ') || 'aucun') + ')');
    dire(r.attente && /reconnectera tout seul/.test(r.message || ''), '   une ligne calme sur la carte : « ' + r.message + ' »');
    await t.p.evaluate(() => { window.__banc.reseau = true; window.dispatchEvent(new Event('online')); });
    await t.p.waitForTimeout(800);
    r = await lire(t.p);
    dire(r.connecte && !r.attente && !r.message && !r.toasts.some(x => x === FERMEE), '2. le réseau revient : la session revient toute seule, la ligne s\'efface (connecté : ' + r.connecte + ')');
    errs.push(...t.errs);
    await t.ctx.close();

    t = await telephone(nav, { refus: true });
    r = await lire(t.p);
    dire(r.toasts.some(x => x === FERMEE) && !r.attente, '3. refusée par le serveur : « Ta session s\'est fermée » est dit');
    errs.push(...t.errs);
    await t.ctx.close();

    t = await telephone(nav, {});
    await t.p.evaluate(() => { localStorage.removeItem('sb-banc-auth-token'); window.__banc.ecouteurs.forEach(f => { try { f('SIGNED_OUT', null); } catch (e) {} }); });
    await t.p.waitForTimeout(500);
    r = await lire(t.p);
    dire(r.toasts.some(x => x === FERMEE) && !r.attente, '4. on attendait le réseau, le serveur la refuse ensuite : on le dit');
    errs.push(...t.errs);
    await t.ctx.close();
  } catch (e) { ko++; console.log('  KO  le banc a planté : ' + (e && e.message)); }
  dire(!errs.length, '5. aucune erreur' + (errs.length ? ' : ' + errs.slice(0, 3).join(' | ') : ''));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' DÉFAUT(S)' : '\n  OK — une mauvaise connexion ne ferme plus la session');
  process.exit(ko ? 1 : 0);
})();
