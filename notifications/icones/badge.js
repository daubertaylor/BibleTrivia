/* ====== LE PETIT PICTOGRAMME DES NOTIFICATIONS (v335, v432, v436) ======
   Android ne garde que la FORME de cette image : Chrome la peint en blanc
   (NotificationBuilderBase.applyWhiteOverlay) et la pose dans la barre d'état
   et, sur la plupart des Android, dans le rond de la notification. C'est la
   tête du caméléon de face (contenu/depart.js), en blanc sur transparent : le
   tour des yeux, les pupilles et la bouche restent des trous, sans quoi il ne
   resterait qu'une tache à trois bosses. Sur 20 dp des 24 du pictogramme (les
   deux dp de marge d'Android), centrée.
   (Avant : badge.py la découpait dans icon-512.png ; l'icône de face remplit
   tout son carré, il n'y a plus de silhouette à y découper.)
   Usage : node notifications/icones/badge.js */
const path = require('path');
const { chromium } = require('playwright');
const COTE = 96;               // 24 dp sur l'écran le plus dense (4x)
const LARGE = COTE * 20 / 24;  // la tête, sur 20 dp
const X0 = -6, X1 = 1030, Y0 = 34, Y1 = 1010;
const TETE = `<path d="M512 34C592 34 640 110 684 210C730 314 760 420 760 660H264C264 420 294 314 340 210C384 110 432 34 512 34Z"/><circle cx="248" cy="500" r="254"/><circle cx="776" cy="500" r="254"/><path d="M-6 500C-6 640 30 770 130 870C230 965 370 1010 512 1010S794 965 894 870C994 770 1030 640 1030 500Z"/>`;
const oeil = (x, s) => `<circle cx="${x}" cy="520" r="182" fill="none" stroke="#000" stroke-width="52"/><ellipse cx="${x + s * 34}" cy="528" rx="78" ry="84" fill="#000"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COTE}" height="${COTE}" viewBox="0 0 ${COTE} ${COTE}"><defs><mask id="m" maskUnits="userSpaceOnUse" x="-40" y="0" width="1110" height="1050">
  <g fill="#fff">${TETE}</g>${oeil(262, 1)}${oeil(762, -1)}<path d="M352 838C408 868 456 858 512 858S616 868 672 838" fill="none" stroke="#000" stroke-width="54" stroke-linecap="round"/></mask></defs>
  <g transform="translate(${COTE / 2} ${COTE / 2}) scale(${LARGE / (X1 - X0)}) translate(${-(X0 + X1) / 2} ${-(Y0 + Y1) / 2})"><rect x="-40" y="0" width="1110" height="1050" fill="#fff" mask="url(#m)"/></g></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: COTE, height: COTE } });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block}</style>${svg}`);
  await p.screenshot({ path: path.join(__dirname, 'badge.png'), omitBackground: true });
  await b.close();
  console.log('  badge.png', COTE + 'x' + COTE);
})();
