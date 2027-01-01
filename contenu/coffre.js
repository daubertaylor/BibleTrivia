/* ====== LE COFFRE DU PARCOURS, DE FACE (v432) ======
   « Il faudrait faire un coffre cohérent, de face, dans la DA, mais sans
     prendre en compte l'arrière-plan pour le design du coffre. » Puis, d'un
     premier dessin trop plat : « tu peux faire beaucoup mieux ».
   Il est dessiné comme le caméléon de l'icône : des volumes dodus, chacun en
   trois tons francs (lumière, couleur, ombre), sans aucun contour. Une caisse
   évasée en planches, un couvercle bombé dont les ferrures suivent la courbe,
   de grosses équerres, une grosse serrure. Et le rebord de la DA en bas de
   chaque pièce.

   Ce fichier écrit les dessins (img/coffre/*.svg) :
     ferme · pret · ouvert        les trois états sur le chemin ;
     s-fond · s-gemmes · s-bombe · s-barre · s-caisse
                                  les pièces de la scène d'ouverture, au même
                                  cadre : superposées, elles font « ouvert » ;
                                  la caisse, le bombé et sa barre font le coffre fermé.
   Usage : node contenu/coffre.js [dossier de sortie] [palette] */
const fs = require('fs'), path = require('path');
const SORTIE = process.argv[2] || path.join(__dirname, '..', 'img', 'coffre');

const OR = { or:['#FFDB6E', '#F6A81F'], orC:['#FFF0AE', '#FFC53D'], orO:'#C9760A', trou:'#5A2A0C' };
const PALETTES = {
  corail:{ ...OR, bois:['#F0583A', '#CF3A22'], dome:['#FF8160', '#E8472B'], joint:'#8E1F12', dedans:['#5E140E', '#8F2A1C'] },
  bleu:{ ...OR, bois:['#3F74F2', '#2450CE'], dome:['#72A2FF', '#3766E8'], joint:'#14307F', dedans:['#101F5C', '#1F3A96'] },
  miel:{ ...OR, bois:['#C97A3E', '#9F5526'], dome:['#E59A58', '#B96A31'], joint:'#62300F', dedans:['#3B1A09', '#6A3414'] },
  jade:{ ...OR, bois:['#14B8A0', '#078573'], dome:['#4FDCC2', '#12A38D'], joint:'#04554A', dedans:['#05352F', '#0A5F54'] },
  eteint:{ or:['#D3D5DF', '#B4B7C5'], orC:['#E6E7EE', '#C6C9D5'], orO:'#8E92A3', trou:'#7A7E90', bois:['#F4F5F9', '#DFE1E9'], dome:['#FFFFFF', '#E9EAF0'], joint:'#9CA0B2', dedans:['#9CA0B2', '#B4B7C5'] }
};
/* Les gemmes sont celles du jeu : leurs trois bleus sont lus dans index.html
   (SAPHIRS), pour qu'un coffre ne montre jamais une autre pierre que le compteur. */
const SAPHIRS = new Function('return ' + fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').match(/const SAPHIRS = (\[[\s\S]*?\n\]);/)[1])();

const CAISSE = 'M46 172H386L375 290A31 31 0 0 1 344 319H88A31 31 0 0 1 57 290Z';
const DOME = 'M34 166V140C34 82 78 50 138 50H294C354 50 398 82 398 140V166Z';
const miroir = (d) => `<g>${d}</g><g transform="matrix(-1 0 0 1 432 0)">${d}</g>`;
const grad = (id, [a, b], dir) => `<linearGradient id="${id}" ${dir || 'x1="0" y1="0" x2="0" y2="1"'}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const defs = (c) => `<defs>${['bois', 'dome', 'or', 'orC', 'dedans'].map(k => grad(k, c[k])).join('')}<radialGradient id="lueur" cx="0.5" cy="1" r="0.8"><stop stop-color="#FFE48A" stop-opacity="0.95"/><stop offset="0.5" stop-color="#FFB93D" stop-opacity="0.45"/><stop offset="1" stop-color="#FFB93D" stop-opacity="0"/></radialGradient><clipPath id="cc"><path d="${CAISSE}"/></clipPath><clipPath id="cd"><path d="${DOME}"/></clipPath></defs>`;
/* Une barre d'or : son ombre en bas (le rebord), sa couleur, son arête de lumière. */
const barre = (c, x, y, w, h, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c.orO}"/><rect x="${x}" y="${y}" width="${w}" height="${h - 9}" rx="${r}" fill="url(#or)"/><rect x="${x + 12}" y="${y + 5}" width="${w - 24}" height="5" rx="2.5" fill="#fff" fill-opacity="0.5"/>`;
const rivet = (c, x, y) => `<circle cx="${x}" cy="${y + 2.5}" r="8" fill="${c.orO}"/><circle cx="${x}" cy="${y}" r="8" fill="url(#orC)"/>`;

function caisse(c){
  const equerre = `<path d="M46 172H100L106 268A14 14 0 0 0 120 281H142A10 10 0 0 1 152 291V319H88A31 31 0 0 1 57 290Z" fill="url(#or)"/><path d="M100 172L106 268A14 14 0 0 0 120 281H142A10 10 0 0 1 152 291V296A10 10 0 0 0 142 287H116A16 16 0 0 1 100 272L93 172Z" fill="${c.orO}" fill-opacity="0.55"/><path d="M57 196L65 284" stroke="#fff" stroke-opacity="0.45" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M46 172H100L102.600 210H49Z" fill="${c.orO}" fill-opacity="0.5"/>${rivet(c, 79, 232)}${rivet(c, 84, 278)}${rivet(c, 128, 300)}`;
  return `<path d="${CAISSE}" fill="url(#bois)"/><g clip-path="url(#cc)">
<path d="M40 226H392V232H40ZM40 275H392V281H40Z" fill="${c.joint}" fill-opacity="0.55"/><path d="M40 232H392V236H40ZM40 281H392V285H40Z" fill="#fff" fill-opacity="0.16"/>
<path d="M40 172H392V214H40Z" fill="${c.joint}" fill-opacity="0.4"/>
${miroir(equerre)}
<path d="M40 270V330H392V270H386L375 276A31 31 0 0 1 344 305H88A31 31 0 0 1 57 276L46 270Z" fill="#000" fill-opacity="0.15"/></g>
${barre(c, 36, 166, 360, 32, 12)}
<path d="M168 190H264V238A48 48 0 0 1 168 238Z" fill="${c.joint}" fill-opacity="0.32" transform="translate(0 8)"/>
<path d="M170 176H262V232A46 46 0 0 1 170 232Z" fill="${c.orO}"/><path d="M170 172H262V222A46 46 0 0 1 170 222Z" fill="url(#or)"/><path d="M181 172H251V221A35 35 0 0 1 181 221Z" fill="url(#orC)"/>
<path d="M216 203a14 14 0 0 1 7.500 25.800l4.500 15a4 4 0 0 1-3.800 5.200h-16.400a4 4 0 0 1-3.800-5.200l4.500-15A14 14 0 0 1 216 203Z" fill="${c.trou}"/>`;
}
/* Le couvercle en deux pièces : le bombé, et sa barre d'or avec le moraillon.
   À l'ouverture, la barre monte et le bombé s'efface derrière elle. */
function bombe(c){
  const bande = `<path d="M34 166V140C34 82 78 50 138 50H168C122 62 98 92 98 142V166Z" fill="url(#or)"/><path d="M168 50C122 62 98 92 98 142V166H90V142C90 90 112 62 154 50Z" fill="${c.orO}" fill-opacity="0.6"/><path d="M48 138C49 100 72 74 108 64" stroke="#fff" stroke-opacity="0.55" stroke-width="7" stroke-linecap="round" fill="none"/>${rivet(c, 66, 122)}${rivet(c, 110, 72)}`;
  return `<path d="${DOME}" fill="url(#dome)"/><g clip-path="url(#cd)">
<path d="M30 84C140 78 292 78 402 84V90C292 84 140 84 30 90ZM30 120C140 115 292 115 402 120V126C292 121 140 121 30 126Z" fill="${c.joint}" fill-opacity="0.5"/>
<path d="M176 60H262C282 60 290 64 292 70C262 66 196 66 166 70C168 64 170 60 176 60Z" fill="#fff" fill-opacity="0.5"/>
<path d="M30 128C140 122 292 122 402 128V170H30Z" fill="${c.joint}" fill-opacity="0.2"/>
${miroir(bande)}</g>`;
}
const barreCouvercle = (c) => `${barre(c, 24, 140, 384, 38, 15)}
<path d="M184 132H248A12 12 0 0 1 260 144V179A20 20 0 0 1 240 199H192A20 20 0 0 1 172 179V144A12 12 0 0 1 184 132Z" fill="${c.orO}"/><path d="M184 132H248A12 12 0 0 1 260 144V170A20 20 0 0 1 240 190H192A20 20 0 0 1 172 170V144A12 12 0 0 1 184 132Z" fill="url(#orC)"/>`;
const couvercle = (c) => bombe(c) + barreCouvercle(c);
/* Ouvert, on voit le dedans du couvercle : son cadre d'or, ses planches à
   contre-jour, et la lumière du trésor qui monte. */
const fond = (c) => `<path d="M36 184V78C36 42 60 20 100 20H332C372 20 396 42 396 78V184Z" fill="url(#or)"/><path d="M50 88C51 54 70 36 104 34" stroke="#fff" stroke-opacity="0.6" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M64 184V86C64 60 78 48 106 48H326C354 48 368 60 368 86V184Z" fill="url(#dedans)"/><path d="M64 88H368V93H64ZM64 130H368V135H64Z" fill="#000" fill-opacity="0.2"/><path d="M64 98V86C64 60 78 48 106 48H326C354 48 368 60 368 86V98C368 72 354 61 326 61H106C78 61 64 72 64 98Z" fill="${c.orO}"/><path d="M64 184V62H368V184Z" fill="url(#lueur)"/>`;
function gemme(x, y, t, r, k){
  const f = SAPHIRS[k], P = [[8, 2.5], [16, 2.5], [21.5, 8], [21.5, 16], [16, 21.5], [8, 21.5], [2.5, 16], [2.5, 8]], T = [[9.6, 6.8], [14.4, 6.8], [17.2, 9.6], [17.2, 14.4], [14.4, 17.2], [9.6, 17.2], [6.8, 14.4], [6.8, 9.6]];
  const poly = (l) => 'M' + l.map(p => p.join(' ')).join('L') + 'Z';
  /* la taille tourne avec la pierre, pas la lumière : on décale les tons d'un
     huitième de tour par 45° */
  const d = Math.round(-r / 45);
  return `<g transform="translate(${x} ${y}) rotate(${r}) scale(${t / 19}) translate(-12 -12)"><path d="${poly(P)}" fill="${f[5]}" stroke="${f[5]}" stroke-width="1.1" stroke-linejoin="round"/>${P.map((p, i) => `<path d="${poly([p, P[(i + 1) % 8], T[(i + 1) % 8], T[i]])}" fill="${f[(((i - d) % 8) + 8) % 8]}"/>`).join('')}<path d="${poly(T)}" fill="url(#t${k})"/><path d="M7.600 12.900L12.900 7.600H14.400L16 9.200L9.200 16L7.600 14.400Z" fill="#fff" fill-opacity="0.34"/><path d="M8.600 3.700H13" stroke="#fff" stroke-opacity="0.85" stroke-width="1" stroke-linecap="round"/></g>`;
}
const defsGemmes = SAPHIRS.map((f, k) => grad('t' + k, [f[8], f[9]], 'x1="0.1" y1="0" x2="0.9" y2="1"')).join('');
/* Un tas, pas une rangée : deux pierres au fond, à contre-jour, puis les
   grosses, de travers, qui s'appuient les unes sur les autres. Chacune pose
   son ombre sur celles de derrière. */
const pose = (x, y, t, r, k) => `<ellipse cx="${x + 3}" cy="${y + 5}" rx="${t * 0.56}" ry="${t * 0.56}" fill="#06123F" fill-opacity="0.34"/>` + gemme(x, y, t, r, k);
const gemmes = () => `<defs>${defsGemmes}</defs>` + pose(176, 104, 50, 20, 2) + pose(276, 108, 54, -24, 1) + pose(104, 158, 62, -18, 1) + pose(334, 160, 60, 26, 2) + pose(152, 148, 74, 12, 0) + pose(292, 150, 78, -14, 0) + pose(220, 132, 92, -6, 1) + etoileB(244, 92, 13) + etoileB(128, 118, 8);
const etoileB = (x, y, r) => etoile(x, y, r).replace('#FFF6D2', '#FFFFFF');
const etoile = (x, y, r) => `<path d="M${x} ${y - r}Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y}Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r}Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y}Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r}Z" fill="#FFF6D2"/>`;
const svg = (c, d) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 334" width="432" height="334">${defs(c)}${d.replace(/\n/g, '')}</svg>\n`.replace(/(\.\d*?[1-9])0+(?=\D)/g, '$1');

const C = PALETTES[process.argv[3] || 'corail'], E = PALETTES.eteint;
const DESSINS = {
  ferme: svg(E, caisse(E) + couvercle(E)),
  pret: svg(C, caisse(C) + `<rect x="46" y="146" width="340" height="26" rx="8" fill="#FFF8D8"/><g transform="translate(0 -14)">${couvercle(C)}</g>` + etoile(30, 62, 20) + etoile(404, 46, 25) + etoile(414, 92, 11)),
  ouvert: svg(C, fond(C) + gemmes() + caisse(C)),
  's-fond': svg(C, fond(C)), 's-gemmes': svg(C, gemmes()), 's-caisse': svg(C, caisse(C)), 's-bombe': svg(C, bombe(C)), 's-barre': svg(C, barreCouvercle(C))
};
fs.mkdirSync(SORTIE, { recursive:true });
let total = 0;
for(const [nom, s] of Object.entries(DESSINS)){ fs.writeFileSync(path.join(SORTIE, nom + '.svg'), s); total += Buffer.byteLength(s); }
console.log(Object.keys(DESSINS).length + ' dessins, ' + total + ' octets');
