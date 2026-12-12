/* Minification de index.html (Yada) — html-minifier-terser.
   Script de construction du modèle B (GitHub Action) : la source lisible
   reste index.html dans le dépôt, ce script ne produit que le fichier
   servi aux joueurs. Il est lancé par .github/workflows/minifier.yml.
   Choix de sécurité (mesurés, voir le rapport de préparation) :
   - mangle: false, et PAS d'option pour le réactiver : le fichier contient
     230 attributs onclick="nomFonction(...)" qui appellent des globales
     par leur nom en chaîne ; renommer casserait le jeu.
   - compress.reduce_vars: false : sans ça, terser « inline » les
     constantes et la déclaration const VERSION_JEU = "v411" disparaît
     (convertie en simple affectation).
   - clean-css niveau 1 seulement (pas de restructuration de règles).
   - pas de suppression des balises optionnelles, pas de retrait des
     guillemets d'attributs, pas de décodage d'entités.
   Gardes en sortie (le workflow échoue si l'une d'elles tombe) :
   - la sortie doit porter VERSION_JEU (la version traverse la construction) ;
   - la sortie doit être plus petite que l'entrée.
   Usage : node tools/minifier.js <entree> <sortie>
*/
const fs = require('fs');
const { minify } = require('html-minifier-terser');

const entree = process.argv[2];
const sortie = process.argv[3];
if (!entree || !sortie) {
  console.error('Usage : node tools/minifier.js <entree> <sortie>');
  process.exit(2);
}

const options = {
  collapseWhitespace: true,
  removeComments: true,
  minifyCSS: { level: 1 },
  minifyJS: {
    compress: { reduce_vars: false },
    mangle: false,
  },
  removeAttributeQuotes: false,
  removeEmptyAttributes: false,
  removeOptionalTags: false,
  removeRedundantAttributes: false,
  removeScriptTypeAttributes: false,
  removeStyleLinkTypeAttributes: false,
  useShortDoctype: true,
  keepClosingSlash: true,
  decodeEntities: false,
  minifyURLs: false,
  sortAttributes: false,
  sortClassName: false,
  collapseBooleanAttributes: false,
};

(async () => {
  const src = fs.readFileSync(entree, 'utf8');
  const t0 = Date.now();
  const out = await minify(src, options);
  if (!/VERSION_JEU\s*=\s*"v\d+"/.test(out)) {
    console.error('ERREUR MINIFICATION : VERSION_JEU absente de la sortie');
    process.exit(1);
  }
  if (out.length >= src.length) {
    console.error('ERREUR MINIFICATION : la sortie n’est pas plus petite que l’entrée');
    process.exit(1);
  }
  fs.writeFileSync(sortie, out, 'utf8');
  console.log('entrée : ' + src.length + ' o');
  console.log('sortie : ' + out.length + ' o');
  console.log('gain   : ' + (src.length - out.length) + ' o (' + ((100 * (src.length - out.length)) / src.length).toFixed(1) + ' %)');
  console.log('durée  : ' + (Date.now() - t0) + ' ms');
})().catch(e => { console.error('ERREUR MINIFICATION :', e.message); process.exit(1); });
