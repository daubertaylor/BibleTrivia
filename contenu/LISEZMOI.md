# Le site de Yada (v363)

Le jeu est une application d'une seule page : à qui le lit sans jouer — un
moteur de recherche, le relecteur d'AdSense —, il ne montre presque aucun
texte. AdSense l'a refusé deux fois pour « contenu de faible valeur ». Le site
donne à lire ce que le jeu contient vraiment, avec la même matière que le jeu
(crème, corail, bronze ; Inter, Poppins, Fraunces ; aucune bordure).

| adresse | ce qu'on y trouve | d'où ça vient |
|---|---|---|
| `/quiz-biblique/` | le sommaire : 66 livres, la culture biblique générale | `genere.py` |
| `/quiz-biblique/<livre>/` | toutes les questions du livre, jouables, avec réponse, explication et référence | la banque du jeu (`BANK`, livre attribué par `bookOf`) |
| `/en/bible-quiz/`, `/en/bible-quiz/<book>/` | (v390) le même quiz par livre, en anglais : les mêmes questions, dans le même ordre, mêlées de la même façon | `questions-en.js` (rangé comme la banque), `LIVRES_EN` |
| `/es/quiz-biblico/`, `/es/quiz-biblico/<libro>/` | (v390) le même, en espagnol | `questions-es.js`, `LIVRES_ES` |
| `/quiz/` | (v389) les quiz bibliques par thème : personnages, fêtes, grands thèmes, niveaux | `quiz_themes.py` |
| `/quiz/<thème>/` | les questions du jeu sur un sujet (« quiz biblique sur Moïse », « de Noël », « pour enfants »), jouables, avec réponse, explication et référence | la banque du jeu, choisie par `quiz_themes.py` |
| `/questions/` | (v386) les questions sur la Bible, rangées par thème | `questions_bible.py` |
| `/questions/<question>/` | une question qu'on se pose (« À quel âge est mort Noé ? ») : la réponse d'abord, les versets cités en entier, ce qu'il faut savoir, trois questions du jeu | `questions_bible.py`, les versets de `questions-versets.json` |
| `/versets-bibliques/` | (v388) les versets bibliques par thème, en cinq groupes | `versets_themes.py` |
| `/versets-bibliques/<thème>/` | ce qu'on cherche (« verset biblique sur l'amour », « pour un mariage ») : deux paragraphes, 12 à 16 passages cités en entier, le mot du thème compté dans toute la Bible, trois questions du jeu | `versets_themes.py`, les versets et les comptes de `questions-versets.json` |
| `/guide/` | chaque mode de jeu, avec de vraies captures | `pages/guide.html` |
| `/a-propos/` | qui fait Yada, comment les questions sont écrites | `pages/a-propos.html` |
| `/faq/` | les questions fréquentes (+ données structurées FAQPage) | `pages/faq.json` |
| `/nouveautes/` | le journal des mises à jour | `pages/nouveautes.html` |
| `/sitemap.xml`, `/robots.txt` | le plan du site, et où le trouver | `genere.py` |

## Rien n'est écrit de mémoire

- Les questions, leurs réponses et leurs explications sont **celles du jeu**,
  lues dans le jeu lui-même par `extraire-banque.js` (le livre de chaque
  question est celui que le jeu lui attribue).
- Les chapitres et les versets de chaque livre sont **comptés** dans le texte
  Louis Segond 1910 d'eBible.org (`lsg-comptes.json` : 1 189 chapitres,
  31 170 versets — les titres des psaumes comptent pour un verset dans la
  Segond).
- Les présentations des livres (`livres.json`) sont des résumés ; les rares
  mots entre guillemets y ont été vérifiés dans ce même texte.
- Le guide, la FAQ et le journal ont été vérifiés contre le code du jeu
  (règles, nombres, libellés), pas contre un souvenir.
- (v386) Les questions sur la Bible : les versets qu'elles citent sont
  **extraits** du texte d'eBible.org par `extraire-versets.py`, qui écrit
  `questions-versets.json` ; il compte aussi la Bible en chiffres (versets,
  chapitres, mots, le chapitre du milieu…) et s'arrête si une page affirme ce
  que le texte ne dit pas, ou si une citation entre « » ne s'y lit pas mot
  pour mot. Pour ajouter une question : une entrée dans `questions_bible.py`,
  puis `extraire-versets.py`, puis `genere.py`.
- (v388) Les versets par thème (`versets_themes.py`) sont lus de la même
  façon. `extraire-versets.py` s'arrête si un passage ne porte aucun mot de
  son thème (une référence fausse montre un autre texte, qui ne les porte
  pas) sans être admis pour une raison écrite (`hors`), si une citation des
  deux paragraphes ne se lit pas mot pour mot, si un mot dit absent de la
  Bible y est (« Noël », « remercier »). Il compte le mot de chaque thème
  dans tout le texte (combien de versets, combien de livres, le livre où on
  le lit le plus) : la page le dit avec ces nombres, jamais d'autres. Chaque
  passage a été relu pour vérifier qu'il parle bien de son thème. Un passage
  dont la numérotation change d'une édition à l'autre n'est pas pris.
- (v388) **La date de chaque page.** Le pied de chaque page et le plan du
  site (`lastmod`) disent la date de son dernier VRAI changement :
  `genere.py` garde l'empreinte de chaque page (sans sa date) dans
  `dates-pages.json` ; une page qui n'a pas changé garde sa date, une autre
  prend celle de la version. Ne pas effacer ce fichier : toutes les pages
  diraient avoir changé le même jour, et Google cesse de se fier aux dates
  qui changent sans raison.

## Régénérer (après un ajout de questions, une page modifiée…)

```bash
python3 -m http.server 8099 --bind 127.0.0.1 &        # à la racine du dépôt
node contenu/extraire-banque.js http://127.0.0.1:8099/index.html /tmp/banque.json
# (seulement si questions_bible.py a changé) le texte VPL d'eBible.org :
#   https://ebible.org/Scriptures/fraLSG_vpl.zip → fraLSG_vpl.txt
python3 contenu/extraire-versets.py /chemin/fraLSG_vpl.txt
python3 contenu/genere.py . /tmp/banque.json AAAA-MM-JJ
```

`banc-essai/site.js` vérifie que **chaque** question du jeu est sur le site,
une seule fois, avec sa bonne réponse et son explication : si la banque
change sans que le site soit régénéré, il le dit. `banc-essai/site-questions.js`
vérifie les questions sur la Bible : la réponse d'abord, les versets mot pour
mot, les données structurées, les liens, l'onglet dans le jeu.
`banc-essai/site-quiz.js` (v389) vérifie les quiz par thème : des questions
du jeu entières, jamais deux fois sur une page, qui se jouent, et ce qui y mène.
Une question est rangée sous un thème par son ÉNONCÉ ou sa RÉPONSE
(`quiz_themes.py`, motifs), jamais par une de ses mauvaises propositions ;
`sans` écarte celles qui portent un motif sans être du thème. Après un ajout de
questions, relire les thèmes : un programme sait qu'une question contient
« Pierre », pas qu'elle parle de l'apôtre (« 1 Pierre » est une épître).
`banc-essai/site-versets.js` (v388) vérifie les versets par thème : les
passages mot pour mot, les comptes, les trois questions, les liens, les dates
de chaque page, l'onglet dans le jeu.

Les images ne sont pas générées par `genere.py` : (v436) plus de décor :
`site/cameleon.svg` est la tête du caméléon, pour le bandeau, et `site/apercu-yada.jpg` l'image des aperçus de liens (v436 : la tête du caméléon, entière
dans le carré du milieu ; `site/partage.jpg` et `site/apercu.jpg`, les anciennes, restent servies aux liens déjà envoyés)
(1200 × 630, `contenu/icones.js`, qui fabrique aussi les icônes et les images de lancement de l'iPhone),
`site/captures/*.webp` de vraies captures du jeu (un joueur qui a
un peu joué : profil « Élise », quelques livres maîtrisés).
