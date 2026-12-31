/* La révision espacée, de bout en bout.
   Usage : node banc-essai/revoir.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
let ko=0;
function v(nom, a, b){ const bon=JSON.stringify(a)===JSON.stringify(b); if(!bon) ko++;
  console.log('  '+(bon?'OK ':'KO ')+nom.padEnd(54)+(bon?'':'  obtenu '+JSON.stringify(a)+', attendu '+JSON.stringify(b))); }
(async()=>{
  const b = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
  const ctx = await b.newContext({ viewport:{width:393,height:852}, deviceScaleFactor:2, isMobile:true, hasTouch:true, serviceWorkers:'block' });
  const p = await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{ localStorage.setItem('bt_profile',JSON.stringify({name:'Taylor',color:'#4C86E8'})); localStorage.setItem('bt_fs_hint','1'); });
  await p.goto(URL);
  await p.waitForFunction(()=>{ try{ return state.screen==='mode'; }catch(e){ return false; } }, null, {timeout:20000});
  const ev=(f,...a)=>p.evaluate(f,...a);
  await ev(()=>{ window.__q = BANK.facile[0]; localStorage.setItem('bt_errbook','[]'); });

  await ev(()=>{ errbookAdd(__q); });
  v("une erreur : palier 0, à revoir demain", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(1)]; }), [0, true]);
  v("elle n'est PAS à revoir aujourd'hui", await ev(()=>aRevoir().length), 0);
  await ev(()=>{ const a=loadErrbook(); a[0].du=dayKey(0); saveErrbook(a); });
  v("le lendemain, elle revient", await ev(()=>aRevoir().length), 1);
  /* (v429) LA MÉMOIRE SE PROUVE SUR PLUSIEURS JOURS : ratée aujourd'hui, elle
     ne monte pas aujourd'hui ; une seule marche par jour ; une réponse
     hésitante ne monte pas. Pour monter l'échelle, le banc fait donc passer
     les jours (jourSuivant : la dernière erreur recule de trois jours, la
     dernière montée devient celle d'hier). */
  const jourSuivant = ()=> ev(()=>{ const a=loadErrbook(); a.forEach(e=>{ e.rate = Date.now() - 3*86400000; e.jp = dayKey(-1); }); saveErrbook(a); });
  await ev(()=>{ errbookRemove(__q); });
  v("ratée aujourd'hui, sue aujourd'hui : elle revient demain", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(1)]; }), [0, true]);
  await jourSuivant(); await ev(()=>{ errbookRemove(__q); });
  v("bonne réponse : promue au palier 1, dans 3 jours", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(3)]; }), [1, true]);
  await ev(()=>{ errbookRemove(__q); });
  v("sue deux fois le même jour : une seule marche", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(3)]; }), [1, true]);
  await jourSuivant(); await ev(()=>{ errbookRemove(__q); });
  v("puis palier 2, dans 7 jours", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(7)]; }), [2, true]);
  await jourSuivant(); await ev(()=>{ errbookRemove(__q); });
  v("puis palier 3, dans 16 jours", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(16)]; }), [3, true]);
  await jourSuivant(); await ev(()=>{ errbookRemove(__q, true); });
  v("une réponse hésitante ne monte pas : même palier, même intervalle", await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(16)]; }), [3, true]);
  await jourSuivant(); await ev(()=>{ errbookRemove(__q); });
  v("au bout de l'échelle : acquise, elle quitte le carnet", await ev(()=>loadErrbook().length), 0);

  /* une erreur au palier 2 ramène tout en bas */
  await ev(()=>{ errbookAdd(__q); const a=loadErrbook(); a[0].p=2; a[0].du=dayKey(7); saveErrbook(a); errbookAdd(__q); });
  v("se tromper à nouveau ramène au palier 0, dès demain",
    await ev(()=>{ const e=loadErrbook()[0]; return [e.p, e.du===dayKey(1), e.n]; }), [0, true, 2]);

  /* une entrée d'AVANT l'échelle est à revoir tout de suite */
  await ev(()=>{ localStorage.setItem('bt_errbook', JSON.stringify([{k:'vieux', n:1, q:'Q ?', options:['a','b'], correct:'a', fact:'F', tier:'moyen'}])); });
  v("une entrée d'avant la mise à jour est à revoir tout de suite", await ev(()=>aRevoir().length), 1);

  /* la carte de l'accueil — LA SECONDE CHANCE (v316) : elle compte les
     erreurs RÉCENTES pas encore sues, plus ce dont l'échelle dit que le jour
     est venu. L'entrée d'avant l'échelle ci-dessus n'a ni « rate » ni
     « maj » : elle est à revoir pour l'échelle (les parties Solo la
     ressortent), mais elle n'a pas d'âge, donc pas de seconde chance. Une
     erreur d'aujourd'hui, si. */
  /* (v429) La révision du jour joue ce dont le jour est venu : une erreur
     d'aujourd'hui revient demain. On la rend due. */
  await ev(()=>{ localStorage.setItem('bt_errbook','[]'); errbookAdd(__q); const a=loadErrbook(); a[0].du=dayKey(0); saveErrbook(a); state.screen='mode'; render(); });
  await p.waitForTimeout(600);
  v("la carte « À revoir » apparaît", await ev(()=>!!document.querySelector('.revoir-card')), true);
  /* LA PASTILLE DIT LA SÉANCE, jamais la dette : cinq au plus, et exactement
     le nombre que l'écran suivant affichera. */
  v("et elle dit la séance qui attend", await ev(()=>{ const e=document.querySelector('.rv-n'); return e?e.textContent:''; }), "1");
  v("  jamais plus que le lot", await ev(()=>{
    const d = seededDeck(777, '9', null); d.forEach(q=>errbookAdd(q));
    saveErrbook(loadErrbook().map(x=>Object.assign(x, { du:dayKey(0) })));
    state.screen='mode'; render();
    const e = document.querySelector('.rv-n');
    return [loadErrbook().length > SEANCE_MAX, SEANCE_MAX, e ? +e.textContent : -1];
  }), [true, 10, 10]);
  /* ===== LA CARTE NE PART PLUS, MÊME À VIDE (v219) =====
     Le banc exigeait ici l'inverse : « rien à revoir, pas de carte ». C'était
     la règle jusqu'à ce que Taylor demande le contraire, et pour une raison de
     fond — « je veux qu'il reste en continu, je ne veux pas qu'il disparaisse
     même si j'ai rempli toutes mes erreurs ». Un accueil dont les cartes vont
     et viennent n'a pas de forme : on apprend où sont les choses en les
     retrouvant à la même place, et une porte qui n'est là qu'un jour sur trois
     ne s'apprend pas.
     Ce qui change alors, c'est le SOUS-TITRE, pas la présence — exactement
     comme la carte du Défi, qui reste qu'on ait joué ou non. Trois états, et
     le banc les vérifie tous les trois. */
  /* (v429) « Vide », c'est un joueur neuf : ni carnet ni question acquise
     (une question acquise dit qu'il a déjà travaillé — l'écran dirait alors
     « Tout est à jour », ce qui est vrai). */
  await ev(()=>{ localStorage.setItem('bt_errbook','[]'); localStorage.removeItem('bt_acquises'); state.screen='mode'; render(); });
  await p.waitForTimeout(500);
  v("carnet vide : la carte reste", await ev(()=>!!document.querySelector('.revoir-card')), true);
  v("  et elle le dit", await ev(()=>{ const e=document.querySelector('.revoir-card .dc-txt small'); return e?e.textContent:''; }), "Tes erreurs reviendront ici");
  v("  sans pastille", await ev(()=>!!document.querySelector('.revoir-card .rv-n')), false);
  /* Troisième état (v316) : tout ce qui a été raté cette semaine a été su
     depuis. La carte le fête. */
  await ev(()=>{ localStorage.setItem('bt_errbook', JSON.stringify([
    {k:'plustard', n:1, p:1, du:dayKey(3), rate:Date.now() - 3600000, maj:Date.now(), q:'Q ?', options:['a','b'], correct:'a', fact:'F', tier:'moyen'}]));
    state.screen='mode'; render(); });
  await p.waitForTimeout(500);
  v("tout est à jour aujourd'hui", await ev(()=>{ const e=document.querySelector('.revoir-card .dc-txt small'); return e?e.textContent:''; }), "Tout est à jour");
  /* ET PLUS AUCUNE PASTILLE CE JOUR-LÀ. Il y avait ici une pastille grise qui
     disait la taille du carnet les jours sans échéance — 143, 209, 356.
     « Il ne faut pas submerger le joueur avec un tas énorme de choses à
     revoir. » Un grand nombre sur une carte d'accueil n'est pas une
     information, c'est un verdict. Le sous-titre suffit à dire qu'il n'y a
     rien pour aujourd'hui, et la dette vit désormais dans la jauge de l'écran,
     en part franchie, là où elle encourage au lieu d'écraser. */
  v("  et aucune pastille : on ne montre pas la dette", await ev(()=>!!document.querySelector('.revoir-card .rv-n')), false);
  /* ===== ET L'ÉCRAN S'OUVRE DANS TOUS LES CAS =====
     La v221 a remplacé la feuille glissante par un ÉCRAN — « je parle de toute
     la page entière qui doit être ici ». Carnet vide, on doit quand même
     pouvoir y aller : le joueur doit LIRE qu'il n'a rien à réviser, pas tomber
     sur une page qui a l'air cassée. */
  await ev(()=>{ localStorage.setItem('bt_errbook','[]'); localStorage.removeItem('bt_acquises'); state.screen='mode'; render(); });
  await p.waitForTimeout(400);
  await ev(()=>document.querySelector('.revoir-card').click());
  await p.waitForTimeout(900);
  v("carnet vide : l'écran « À revoir » s'ouvre quand même", await ev(()=>state.screen), "revoir");
  v("  aucune feuille glissante sur ce chemin", await ev(()=>!!document.querySelector('.sheet-veil')), false);
  /* CE QUE CE BANC A EXIGÉ TROIS FOIS DE SUITE, ET POURQUOI IL CHANGE ENCORE.
     D'abord « exactement trois portes ». Puis « au moins trois, toutes
     éteintes ». Les deux nommaient un DESSIN, et les deux ont refusé le jour
     où le dessin a changé. La propriété de fond n'a jamais bougé : un carnet
     vide ne casse pas l'écran, il le DIT. On la nomme donc enfin pour ce
     qu'elle est — un zéro qu'on peut lire, un bouton qui refuse de partir pour
     rien — et plus par le nombre de rangées qui l'entourent. */
  /* v316 : un carnet vide ne montre plus un zéro et un bouton éteint — il dit
     « Rien à rattraper », et le bouton mène à une partie Solo, là où les
     erreurs naissent. */
  v("  carnet vide : l'écran le dit", await ev(()=>{ const e=document.querySelector('.rv-titre'); return e?e.textContent:''; }), "Rien à revoir pour l'instant");
  v("  et le bouton mène au Solo", await ev(()=>{ const b=document.querySelector('.rv-go'); return !!b && !b.disabled && /jouerSoloDepuisRevoir/.test(b.getAttribute('onclick')||''); }), true);
  v("  ni portes ni grille de livres", await ev(()=>document.querySelectorAll('.rv-choix, .rvl-card .bk').length), 0);
  await ev(()=>{ state.screen='mode'; render(); });
  await p.waitForTimeout(500);

  // ---------- DE BOUT EN BOUT : UNE VRAIE PARTIE ----------
  /* On joue pour de vrai : deux mauvaises réponses, une bonne. On vérifie
     ensuite les CINQ sorties du système — le carnet, la feuille « Revoir mes
     erreurs », le bouton « Réviser la dernière partie », la carte « À revoir »
     et la promotion en révision. */
  const partie = await ev(()=> new Promise(res=>{
    localStorage.setItem('bt_errbook','[]');
    localStorage.removeItem('bt_lastmiss');
    state.mode='solo'; state.daily=false; startGame();
    const faux = [];
    /* trois questions : on rate les deux premières, on réussit la troisième */
    for(let i=0;i<3;i++){
      state.currentIndex = i;
      const q = state.questions[i];
      const bonIdx = q.shuffledOptions.indexOf(q.correct);
      const idx = (i < 2) ? (bonIdx === 0 ? 1 : 0) : bonIdx;
      if(i < 2) faux.push(qKey(q));
      state.revealed = false; state.soloSelected = null;
      soloAnswer(idx);
    }
    /* fin de partie : c'est nextQuestion qui écrit bt_lastmiss */
    state.currentIndex = state.questions.length - 1; state.revealed = true;
    nextQuestion();
    setTimeout(()=>res({ faux, carnet: loadErrbook().map(x=>x.k),
      rates: state.soloMissed.length,
      lastmiss: JSON.parse(localStorage.getItem('bt_lastmiss')||'[]'),
      derniere: lastMissEntries().length }), 60);
  }));
  v("les deux ratées sont au carnet", partie.carnet.length >= 2, true);
  v("et la bonne n'y est pas", partie.carnet.indexOf(partie.faux[0]) >= 0 && partie.carnet.length === 2, true);
  v("la feuille « Revoir mes erreurs » a de quoi montrer", partie.rates >= 2, true);
  v("« Réviser la dernière partie » retrouve les mêmes", partie.derniere, 2);

  /* la révision les rejoue, et une bonne réponse promeut */
  const rev = await ev(()=> new Promise(res=>{
    startRevision();
    const n = state.questions.length;
    const q = state.questions[0];
    const bonIdx = q.shuffledOptions.indexOf(q.correct);
    state.currentIndex = 0; state.revealed = false; state.soloSelected = null;
    soloAnswer(bonIdx);
    setTimeout(()=>res({ n, revision: state.revision,
      promue: (loadErrbook().find(x=>x.k===qKey(q))||{}).p,
      duDemain: (loadErrbook().find(x=>x.k===qKey(q))||{}).du === dayKey(1),
      reste: lastMissEntries().length }), 60);
  }));
  v("la révision rejoue les erreurs", rev.n, 2);
  v("elle est bien marquée « révision »", rev.revision, true);
  /* (v429) Ratée tout à l'heure, sue maintenant : rattrapée pour la dernière
     partie, mais elle ne monte pas aujourd'hui — c'est demain qu'on verra. */
  v("sue en révision le jour même : rattrapée, elle revient demain", [rev.promue, rev.duDemain, rev.reste], [0, true, 1]);

  /* et une mauvaise, en révision, ramène tout en bas */
  const rechute = await ev(()=> new Promise(res=>{
    const q = state.questions[0];
    const bonIdx = q.shuffledOptions.indexOf(q.correct);
    state.currentIndex = 0; state.revealed = false; state.soloSelected = null;
    soloAnswer(bonIdx === 0 ? 1 : 0);
    setTimeout(()=>res((loadErrbook().find(x=>x.k===qKey(q))||{})), 60);
  }));
  v("se retromper en révision ramène au palier 0, dès demain",
    [rechute.p, rechute.du === await ev(()=>dayKey(1))], [0, true]);

  /* (« Où en sont tes erreurs » et ses cinq marches sont partis avec l'écran
     d'avant la v316 : voir revision-du-jour.js pour l'écran d'aujourd'hui (v429).) */

  if(errs.length){ ko++; console.log('  erreurs : '+[...new Set(errs)].slice(0,3).join(' | ')); }
  await b.close();
  console.log(ko===0 ? '\n  OK' : '\n  '+ko+' défaut(s)');
  process.exit(ko===0?0:1);
})();
