/* ====== YADA, DANS LA NOTIFICATION D'ABSENCE (v437) ======
   « Le petit caméléon là, il sera fâché, il sera en train de pleurer… directement
     sur l'écran d'accueil de leur téléphone. » (Taylor) L'icône d'un jeu installé
   ne peut pas changer d'elle-même (ni l'iPhone ni Android ne le permettent à un
   site) ; la notification, elle, arrive sur l'écran d'accueil. Sur Android, sa
   grande image est donc le visage de Yada, selon l'absence : il pleure (3 jours),
   il se fâche (7), il a pâli (30). Le même dessin et les mêmes humeurs que dans
   le jeu (contenu/depart.js). 168 px, fond transparent ; un iPhone montre
   toujours l'icône de l'app.
   Usage : node notifications/icones/humeurs.js */
const path = require('path');
const { chromium } = require('playwright');
const D = require('../../contenu/depart.js');
const PX = 168, HUMEURS = ['pleure', 'fache', 'oublie'];
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: PX / 4, height: PX / 4 }, deviceScaleFactor: 4 });
  for (const h of HUMEURS) {
    const tete = D.html.replace(/<svg class="dp-mot".*$/, '');
    await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}${D.css} .dp-tete{left:4px;top:5px;width:34px;margin:0}</style><div class="hum-${h}">${tete}</div>`);
    await p.screenshot({ path: path.join(__dirname, 'yada-' + h + '.png'), omitBackground: true });
    console.log('  yada-' + h + '.png');
  }
  await b.close();
})();
