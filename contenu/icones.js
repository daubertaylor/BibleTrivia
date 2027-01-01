/* TOUTES LES IMAGES DE L'IDENTITÉ (v436), à partir d'un seul dessin : contenu/cameleon.js.
   — icon-192, icon-512, apple-touch-icon : le visage en gros plan, sans bord ni décor ;
   — icon-maskable-192 et -512 : le même, un cran plus petit, pour qu'un rond ou un carré arrondi (Android)
     ne coupe jamais un œil ;
   — site/depart/ : les images de lancement de l'iPhone et de l'iPad, c'est-à-dire l'écran de chargement,
     pixel pour pixel ;
   — site/cameleon.svg : la tête seule, pour le bandeau des pages du site ;
   — site/partage-yada.jpg : l'image des liens partagés, 1200 × 630, avec le nom (v439). Chaque application la coupe à sa façon,
     et l'iPhone n'en garde que le carré du milieu : la tête y tient entière, et rien n'est coupé ailleurs.
     Un nouveau nom, parce que les messageries gardent longtemps une image qu'elles connaissent.
   Usage : node contenu/icones.js   puis, pour alléger les PNG : python3 contenu/alleger.py */
const fs = require("fs"), path = require("path"), { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const { cameleon } = require("./cameleon.js"), { css, html, tete, TAILLES } = require("./depart.js"), { NOM } = require("./nom.js");
const R = path.resolve(__dirname, ".."), base = "*{margin:0;box-sizing:border-box}";
(async ()=>{
  const nav = await chromium.launch();
  const prise = async (w, h, d, corps, fichier, o)=>{ const p = await nav.newPage({ viewport:{ width:w, height:h }, deviceScaleFactor:d }); await p.setContent("<!doctype html><style>" + base + "</style>" + corps); await p.screenshot(Object.assign({ path:path.join(R, fichier) }, o)); await p.close(); };
  const plein = cameleon("neutre"), centre = '<g transform="translate(512 560) scale(1.07) translate(-512 -560)">';
  if(!plein.includes(centre)) throw new Error("le cadrage de l'icône a changé : revoir la version masquable");
  const masque = plein.replace(centre, centre.replace("1.07", "0.92"));
  const carre = (svg, t) => "<style>svg{display:block;width:" + t + "px;height:" + t + "px}</style>" + svg;
  for(const [f, t, s] of [["icon-512.png", 512, plein], ["icon-192.png", 192, plein], ["apple-touch-icon.png", 180, plein], ["icon-maskable-512.png", 512, masque], ["icon-maskable-192.png", 192, masque]]) await prise(t, t, 1, carre(s, t), f);
  /* La tête, et le nom dessous, l'un sur l'autre dans le carré du milieu. */
  await prise(1200, 630, 1, '<body style="background:#0FA968"><style>svg{position:absolute;left:50%;display:block}.t{width:420px;top:54px;margin-left:-210px}.n{width:300px;top:478px;margin-left:-150px;fill:#FFF9EC}</style>' + tete({ attr:'class="t"' }) + `<svg class="n" viewBox="${NOM.vb}"><path d="${NOM.d}"/></svg>`, "site/partage-yada.jpg", { type:"jpeg", quality:90 });
  /* (v441) Ce qu'Android montre tout seul au lancement, avant la première image du jeu : l'icône « any » du
     manifeste, au milieu, sur la couleur du manifeste. Le gros plan de l'icône y faisait un carré, coupé net aux
     joues. C'est donc la tête entière, sans aucun fond, à la taille et à la hauteur qu'elle a dans l'écran de
     chargement (l'icône y prend 61 % de la largeur ; la tête, 46 % ; et elle est un peu plus haut que le milieu). */
  for(const t of [192, 512, 1024]) await prise(t, t, 1, `<style>body{background:transparent}svg{position:absolute;left:50%;top:38.9%;width:75.4%;transform:translate(-50%,-50%)}</style>` + tete({ attr:"" }), "site/tete-" + t + ".png", { omitBackground:true });
  fs.writeFileSync(path.join(R, "site/cameleon.svg"), tete({ attr:"" }).replace(/\n\s*/g, "") + "\n");   // le bandeau du site
  fs.mkdirSync(path.join(R, "site/depart"), { recursive:true });
  for(const [w, h, d] of TAILLES) await prise(w, h, d, "<style>" + css + '</style><div id="depart">' + html + "</div>", "site/depart/" + w * d + "-" + h * d + ".png");
  await nav.close();
})();
