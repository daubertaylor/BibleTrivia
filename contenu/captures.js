/* ====== LES CAPTURES DU GUIDE, DANS CHAQUE LANGUE (v425) ======
   Le guide du site montre de vraies captures du jeu. Elles étaient faites à
   la main, en français seulement, et vieillissaient avec le jeu (la flamme
   peinte d'avant la v424). Ce script les refait, les mêmes huit écrans dans
   chaque langue, avec les mêmes données : un joueur qui a six jours de
   flamme, dix livres maîtrisés, quelques leçons du Parcours, et une erreur à
   rattraper.
     site/captures/<écran>.webp       (français, la langue du site)
     site/captures/en/<écran>.webp    (anglais)
     site/captures/es/<écran>.webp    (espagnol)
   Chaque capture fait 560 × 1 212 : l'écran d'un iPhone (390 × 844), pris
   à la densité 2 puis réduit, comme les premières.
   Usage : node contenu/captures.js [url] [langues]
     url      le jeu servi en local (par défaut http://127.0.0.1:8181/index.html)
     langues  fr,en,es (par défaut)
   Il faut Pillow (python3 -c "import PIL") pour la réduction en WebP. */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
const RACINE = path.resolve(__dirname, '..');
const url = process.argv[2] || 'http://127.0.0.1:8181/index.html';
const langues = (process.argv[3] || 'fr,en,es').split(',');
const attendre = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'captures-'));
  try {
    for (const lg of langues) {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: IOS, serviceWorkers: 'block' });
      await ctx.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
      await ctx.route(/supabase\.co|googlesyndication/, r => r.abort());
      await ctx.addInitScript((lg) => {
        const jour = (k) => { const d = new Date(Date.now() - k * 86400000); const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
        localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' }));
        localStorage.setItem('bt_fs_hint', '1');
        localStorage.setItem('bt_langue', lg);
        localStorage.setItem('bt_settings', JSON.stringify({ sfx: false, music: false }));
        localStorage.setItem('bt_daily', JSON.stringify({ last: jour(1), streak: 6, score: 0, total: 0, jours: [6, 5, 4, 3, 2, 1].map(jour), geles: [], gels: 1, palier: 0, parties: 14, palierParties: 0 }));
        const faites = {};
        ['genese:1', 'genese:2', 'genese:3', 'genese:4', 'genese:5', 'exode:1', 'exode:2'].forEach(k => { faites[k] = jour(2); });
        localStorage.setItem('bt_parcours', JSON.stringify({ v: 1, faites }));
        /* Les gemmes de ces leçons, déjà reçues : sans elles, le jeu les
           rattrape et son bandeau « Des gemmes pour tes leçons » couvrirait
           le haut des captures. */
        const gains = {};
        Object.keys(faites).forEach(k => { gains['lecon:' + k] = { n: 10, t: faites[k] }; });
        localStorage.setItem('bt_tresor', JSON.stringify({ v: 1, gains, depenses: {} }));
      }, lg);
      const p = await ctx.newPage();
      const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
      await p.goto(url + (url.includes('?') ? '&' : '?') + 'lang=' + lg);
      await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 30000 });
      /* La progression : dix livres maîtrisés, deux cent trente-sept bonnes
         réponses — posée par les fonctions du jeu, telle qu'il la garde. */
      await p.evaluate(() => {
        const pr = loadProgress();
        ['Genèse', 'Exode', 'Ruth', 'Jonas', 'Esther', 'Matthieu', 'Marc', 'Luc', 'Jean', 'Actes'].forEach(b => { pr.books[b] = Math.max(pr.books[b] || 0, bookTarget(b)); });
        ['Psaumes', 'Proverbes', 'Daniel', 'Romains'].forEach(b => { pr.books[b] = Math.max(1, bookTarget(b) - 1); });
        pr.totalCorrect = 237; pr.bestStreak = 14; pr.flawless = 1;
        saveProgress(pr);
        /* (v439) Yada content, quelle que soit l'heure où l'on refait les captures (le soir, il serait triste). */
        window.humeurYada = () => 'content';
        state.screen = 'mode'; render();
      });
      await attendre(2600);
      const prendre = async (nom) => {
        await attendre(900);
        const f = path.join(tmp, lg + '-' + nom + '.png');
        await p.screenshot({ path: f });
        return f;
      };
      const pris = {};
      pris.accueil = await prendre('accueil');
      await p.evaluate(() => selectMode('solo')); pris.solo = await prendre('solo');
      await p.evaluate(() => { startGame(); });
      await attendre(1200);
      await p.evaluate(() => { const q = currentQ(); soloAnswer(q.shuffledOptions.findIndex(o => o !== q.correct)); });
      pris.reponse = await prendre('reponse');
      await p.evaluate(() => { state.screen = 'mode'; render(); });
      await attendre(800);
      await p.evaluate(() => allerOnglet('parcours')); await attendre(900);
      /* (v432) Un peu plus haut que la leçon du jour : le coffre de l'unité d'avant est dans l'image. */
      await p.evaluate(() => { const c = [...document.querySelectorAll('.ch-coffre, .ch-tresor, [class*="coffre"]')].filter(e => e.offsetWidth > 40)[0], a = document.getElementById('app');
        if (c) a.scrollTop += c.getBoundingClientRect().top - 110; }); await attendre(500);
      pris.parcours = await prendre('parcours');
      await p.evaluate(() => allerOnglet('jeux')); pris.jeux = await prendre('jeux');
      await p.evaluate(() => allerOnglet('accueil')); await attendre(700);
      await p.evaluate(() => selectMode('group')); pris.groupe = await prendre('groupe');
      await p.evaluate(() => { state.screen = 'mode'; render(); }); await attendre(700);
      /* (v431) À revoir est une révision du jour : on lui donne un carnet
         vraisemblable (des questions ratées ces derniers jours, plusieurs dans
         les mêmes livres, quelques-unes déjà acquises), posé par les fonctions
         du jeu, pour que l'écran montre ce qu'il montre à un vrai joueur. */
      await p.evaluate(() => {
        const t = Date.now(), auj = dayKey(0), a = loadErrbook(), vus = new Set(a.map(x => x.k));
        ['Juges', 'Juges', 'Juges', 'Lévitique', 'Lévitique', 'Nombres', 'Nombres', 'Jonas', 'Psaumes', 'Esther'].forEach((l, i) => {
          const q = questionsDuLivre(l).find(q => !vus.has(qKey(q))); if (!q) return; vus.add(qKey(q));
          a.push({ k: qKey(q), n: i % 3 === 0 ? 2 : 1, p: i < 6 ? 0 : 1, du: i < 7 ? auj : dayKey(2), maj: t, rate: t - (i + 1) * 86400000,
                   q: q.q, options: q.options, correct: q.correct, fact: q.fact, tier: 'moyen' });
        });
        saveErrbook(a);
        const acq = loadAcquises(); for (let i = 0; i < 5; i++) acq['capture-' + i] = t; saveAcquises(acq);
      });
      await p.evaluate(() => ouvrirRevoir()); pris.revoir = await prendre('revoir');
      await p.evaluate(() => { state.screen = 'mode'; render(); }); await attendre(700);
      await p.evaluate(() => openParcours()); pris.progression = await prendre('progression');
      if (erreurs.length) console.log('  ' + lg + ' : erreurs dans la page — ' + erreurs.join(' | '));
      const dossier = path.join(RACINE, 'site', 'captures', lg === 'fr' ? '' : lg);
      fs.mkdirSync(dossier, { recursive: true });
      for (const [nom, f] of Object.entries(pris)) {
        const sortie = path.join(dossier, nom + '.webp');
        execFileSync('python3', ['-c', 'import sys; from PIL import Image; im = Image.open(sys.argv[1]).convert("RGB"); im = im.resize((560, 1212), Image.LANCZOS); im.save(sys.argv[2], "WEBP", quality=80, method=6)', f, sortie]);
      }
      console.log('  ' + lg + ' : ' + Object.keys(pris).length + ' captures dans ' + (path.relative(RACINE, dossier) || '.') + '/');
      await ctx.close();
    }
  } finally {
    await nav.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
})();
