/* LE NOM « YADA » (v439, choix de Taylor : « la queue »). Des lettres taillées pour le jeu, pas une police :
   un même rond pour a, d, a, fondu dans sa tige ; des angles tous adoucis pareil ; une seule couleur ; et un
   seul détail qu'on retient, la jambe du Y qui s'enroule comme la queue du caméléon.
   Un seul tracé plein (aucun contour), donc net à toute taille, et coloré par « fill ». Il sert à l'accueil,
   à l'écran de chargement (voir depart.js), aux images de lancement, à l'image des liens partagés et au
   bandeau du site. La ligne de base est à y = 0 ; la queue descend dessous.
   Usage : node contenu/nom.js   écrit site/nom.svg (lu par genere.py pour le bandeau du site) et donne le
   tracé, à reporter dans index.html (NOM_TRACE) */
const X = 160, GRAS = 43, K = 13, CAP = 216, MONTE = 228, ENTRE = 13, LARGEUR_Y = 192, PLI = 0.41, BRAS = 1.14, SOUS = 24;
const n = (v)=> { const s = (Math.round(v * 10) / 10).toString(); return s === "-0" ? "0" : s; }, pt = (p)=> n(p[0]) + " " + n(p[1]);
/* Un polygone dont les angles sortants s'arrondissent de K (sens des aiguilles d'une montre). */
function taille(P, droits){
  const d = [];
  P.forEach((b, i)=>{
    const a = P[(i + P.length - 1) % P.length], c = P[(i + 1) % P.length];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    const sortant = u[0] * v[1] - u[1] * v[0] < 0;
    if(!sortant || (droits || []).includes(i)){ d.push((i ? "L" : "M") + pt(b)); return; }
    const t = K / Math.tan(Math.acos((u[0] * v[0] + u[1] * v[1]) / lu / lv) / 2);
    d.push((i ? "L" : "M") + pt([b[0] + u[0] / lu * t, b[1] + u[1] / lu * t]) + "A" + K + " " + K + " 0 0 1 " + pt([b[0] + v[0] / lv * t, b[1] + v[1] / lv * t]));
  });
  return d.join("") + "Z";
}
/* Une courbe douce qui passe par tous ses points. */
const courbe = (Q)=> Q.slice(1).map((q, i)=>{ const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[Math.min(Q.length - 1, i + 2)]; return "C" + pt([b[0] + (q[0] - a[0]) / 6, b[1] + (q[1] - a[1]) / 6]) + " " + pt([q[0] - (c[0] - b[0]) / 6, q[1] - (c[1] - b[1]) / 6]) + " " + pt(q); }).join("");
const tracé = [], R = X / 2, creux = R - GRAS, xm = LARGEUR_Y / 2, j = -CAP * PLI, pente = (xm - GRAS / 2) / (CAP + j), bras = GRAS * BRAS;
/* Le Y et sa queue, d'un seul tenant. */
{
  const ROND = 55, FIN = 18, MINCE = 15, TOUR = 0.97, cx = xm - ROND, cy = -8, pas = 24, ext = [], int = [];
  const axe = (t)=>{ const a = TOUR * 2 * Math.PI * t, r = ROND + (FIN - ROND) * Math.pow(t, 1.45); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  for(let i = 0; i <= pas; i++){ const t = i / pas, p = axe(t), a = axe(Math.max(0, t - 0.004)), b = axe(Math.min(1, t + 0.004)); let dx = b[0] - a[0], dy = b[1] - a[1]; if(!i){ dx = 0; dy = 1; }
    const l = Math.hypot(dx, dy), e = (GRAS + (MINCE - GRAS) * Math.pow(t, 1.35)) / 2; ext.push([p[0] + dy / l * e, p[1] - dx / l * e]); int.push([p[0] - dy / l * e, p[1] + dx / l * e]); }
  const Y = [[0, -CAP], [bras, -CAP], [xm, -CAP + (xm - bras) / pente], [LARGEUR_Y - bras, -CAP], [LARGEUR_Y, -CAP], [xm + GRAS / 2, j], [xm + GRAS / 2, cy], [xm - GRAS / 2, cy], [xm - GRAS / 2, j]];
  const haut = taille(Y, [6, 7]), coupe = "L" + pt(Y[6]) + "L" + pt(Y[7]);
  if(!haut.includes(coupe)) throw new Error("la jambe du Y a changé");
  const bout = int.slice().reverse();
  tracé.push(haut.replace(coupe, "L" + pt(ext[0]) + courbe(ext) + "A" + MINCE / 2 + " " + MINCE / 2 + " 0 0 1 " + pt(bout[0]) + courbe(bout)));
}
/* a, d, a. */
let x = LARGEUR_Y - SOUS;
for(const h of [X, MONTE, X]){
  const cx = x + R, d = x + X;
  const P = h > X ? [[cx, -X], [d - GRAS, -X], [d - GRAS, -h], [d, -h], [d, 0], [cx, 0]] : [[cx, -X], [d, -X], [d, 0], [cx, 0]];
  tracé.push(taille(P, [0, P.length - 1]).replace(/Z$/, "A" + R + " " + R + " 0 0 1 " + pt([cx, -X]) + "Z")
    + "M" + pt([cx - creux, -R]) + "A" + n(creux) + " " + n(creux) + " 0 1 0 " + pt([cx + creux, -R]) + "A" + n(creux) + " " + n(creux) + " 0 1 0 " + pt([cx - creux, -R]) + "Z");
  x = d + ENTRE;
}
const NOM = { d:tracé.join(""), x:-17, y:-MONTE, l:x - ENTRE + 17, h:MONTE + 62, cap:CAP, sous:62 };
NOM.vb = [NOM.x, NOM.y, NOM.l, NOM.h].join(" ");
module.exports = { NOM };
if(require.main === module){
  require("fs").writeFileSync(require("path").resolve(__dirname, "../site/nom.svg"), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + NOM.vb + '" fill="#0FA968"><path d="' + NOM.d + '"/></svg>\n');
  console.log(JSON.stringify(NOM, null, 1));
}
