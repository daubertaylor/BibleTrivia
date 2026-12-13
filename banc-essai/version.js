/* ====== BANC « LA VERSION DU JEU DIT LA VÉRITÉ » ======
   index.html porte VERSION_JEU, sw.js porte CACHE. Les deux sont publiés
   ensemble et doivent dire la même chose : une erreur remontée d'un téléphone
   ne vaut rien si le numéro qu'elle porte n'est pas celui qui tournait.
   Deux lignes à bouger à chaque publication, donc une occasion d'en oublier
   une — ce banc est là pour ça. Il ne lance aucun navigateur : il lit.

   Usage : node banc-essai/version.js
*/
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const racine = path.join(__dirname, '..');
const idx = fs.readFileSync(path.join(racine, 'index.html'), 'utf8');
const sw  = fs.readFileSync(path.join(racine, 'sw.js'), 'utf8');

const a = (/VERSION_JEU\s*=\s*"([^"]+)"/.exec(idx) || [])[1];
const b = (/const CACHE = "yada-([^"]+)"/.exec(sw) || [])[1];

console.log('  index.html  VERSION_JEU = ' + (a || 'ABSENTE'));
console.log('  sw.js       CACHE       = yada-' + (b || 'ABSENT'));

const fautes = [];
if(!a) fautes.push('index.html ne porte pas VERSION_JEU');
if(!b) fautes.push('sw.js ne porte pas un CACHE de la forme « yada-vNNN »');
if(a && b && a !== b) fautes.push('les deux ne disent pas la même chose : « ' + a + ' » et « ' + b + ' »');

/* (étape 3) L'empreinte de la banque française dit aussi la vérité :
   questions-fr.js reste en cache d'une version à l'autre, adressé par
   BANQUE_FR_VERSION. Modifier la banque sans mettre l'empreinte à jour,
   c'est servir l'ancienne aux joueurs — ce banc l'attrape. */
const empreinte = (/BANQUE_FR_VERSION\s*=\s*"([^"]+)"/.exec(idx) || [])[1];   /* tolère la forme minifiée (étape 2) */
let reelle = null;
try { reelle = crypto.createHash('md5').update(fs.readFileSync(path.join(racine, 'questions-fr.js'))).digest('hex').slice(0, 12); } catch(e) {}
console.log('  questions-fr.js  BANQUE_FR_VERSION = ' + (empreinte || 'ABSENTE') + ' (fichier : ' + (reelle || 'ABSENT') + ')');
if(!empreinte) fautes.push('index.html ne porte pas BANQUE_FR_VERSION');
if(!reelle) fautes.push('questions-fr.js est absent');
if(empreinte && reelle && empreinte !== reelle) fautes.push('BANQUE_FR_VERSION ne correspond pas à questions-fr.js : mettre à jour l\'empreinte dans index.html');

if(fautes.length){ console.log('\n  DÉFAUTS :'); fautes.forEach(f => console.log('   ' + f)); process.exit(1); }
console.log('\n  OK — le jeu et son cache portent le même numéro\n');
