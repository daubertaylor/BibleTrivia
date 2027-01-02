#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""LE SITE DE YADA (v363) — les pages à lire, à côté du jeu.

Le jeu est une page d'application, qui ne montre presque aucun texte à qui
la lit sans jouer — un robot, un relecteur. Ces pages donnent à lire ce que le jeu
contient vraiment : ses 2 544 questions, rangées par livre, chacune avec sa
réponse, son explication et sa référence ; un guide de chaque mode ; les
questions fréquentes ; le journal des nouveautés ; qui fait Yada et comment.

RIEN N'EST ÉCRIT DE MÉMOIRE. Les questions et leurs explications sont celles
du jeu, lues dans le jeu lui-même (extraire-banque.js : le livre de chaque
question est celui que le jeu lui attribue, bookOf). Les chapitres et les
versets de chaque livre sont comptés dans le texte Segond 1910 d'eBible.org
(lsg-comptes.json). Les présentations des livres (livres.json) sont des
résumés : les rares mots entre guillemets y ont été vérifiés dans ce texte.

Usage :
  node contenu/extraire-banque.js http://127.0.0.1:8099/index.html /chemin/banque.json
  python3 contenu/genere.py <racine du dépôt> /chemin/banque.json [AAAA-MM-JJ]

On écrit : quiz-biblique/ (le sommaire et 66 pages), questions/ (les questions
sur la Bible, v386), versets-bibliques/ (les versets par thème, v388), quiz/ (les
quiz par thème, v389), en/bible-quiz/ et es/quiz-biblico/ (le quiz par livre en
anglais et en espagnol, v390), guide/,
a-propos/, faq/, nouveautes/, site/site.css,
site/quiz.js, sitemap.xml et robots.txt. Les
pages écrites à la main sont dans contenu/pages/ : on les modifie là, puis
on relance ce programme. Toujours relancer après un ajout de questions. """
import io, os, re, sys, json, html, random, hashlib, datetime

ICI = os.path.dirname(os.path.abspath(__file__))
DEPOT = os.path.abspath(sys.argv[1])
BANQUE = sys.argv[2]
DATE = sys.argv[3] if len(sys.argv) > 3 else datetime.date.today().isoformat()
SITE = "https://yadaquiz.app/"
NB = " "
MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]

def date_fr(iso):
    a, m, j = (int(x) for x in iso.split("-"))
    return ("1er" if j == 1 else str(j)) + " " + MOIS[m - 1] + " " + str(a)

def nombre(n):
    """1796 -> « 1 796 » (espace insécable, à la française)."""
    return "{:,}".format(n).replace(",", NB)

def typo(s):
    """Les espaces insécables de la typographie française — sur du TEXTE."""
    s = re.sub(r"[  ]([?!:;»])", NB + r"\1", s)
    s = re.sub(r"«[  ]", "«" + NB, s)
    # (v367) Et dans un nombre : « 185 000 hommes » ne se coupe pas en deux.
    s = re.sub(r"(\d) (\d{3})(?!\d)", r"\1" + NB + r"\2", s)
    return s

def typo_html(h):
    """La même chose sur du HTML : seulement entre les balises."""
    morceaux = re.split(r"(<[^>]+>)", h)
    return "".join(m if m.startswith("<") else typo(m) for m in morceaux)

def e(s):
    return html.escape(typo(s), quote=False)

def attr(s):
    return html.escape(s, quote=True)

def lire(chemin):
    return io.open(chemin, encoding="utf-8").read()

def ecrire(rel, contenu):
    p = os.path.join(DEPOT, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    io.open(p, "w", encoding="utf-8", newline="\n").write(contenu)

# ---------------------------------------------------------------- les données
DONNEES = json.loads(lire(os.path.join(ICI, "livres.json")))
LIVRES = DONNEES["livres"]
SECTIONS = {s["id"]: s for s in DONNEES["sections"]}
COMPTES = json.loads(lire(os.path.join(ICI, "lsg-comptes.json")))
B = json.loads(lire(BANQUE))
QUESTIONS = B["out"]
ORDRE = B["ordre"]
assert [l["nom"] for l in LIVRES] == ORDRE, "livres.json ne suit plus BIBLE_BOOKS"
TOTAL = len(QUESTIONS)
PAR_LIVRE = {l["nom"]: [] for l in LIVRES}
SANS_LIVRE = []
for q in QUESTIONS:
    (PAR_LIVRE[q["book"]] if q["book"] in PAR_LIVRE else SANS_LIVRE).append(q)
NIVEAUX = [("facile", "Facile", 10), ("moyen", "Moyen", 20), ("difficile", "Difficile", 30)]
NIV = {k: (lab, pts) for k, lab, pts in NIVEAUX}
UNITES = [  # le Parcours du jeu (PARCOURS) : l'unité de chaque livre
    ("Au commencement", ["Genèse"]),
    ("L'Exode et le désert", ["Exode", "Lévitique", "Nombres", "Deutéronome"]),
    ("La Terre promise", ["Josué", "Juges", "Ruth"]),
    ("Les rois d'Israël", ["1 Samuel", "2 Samuel", "1 Rois", "2 Rois", "1 Chroniques", "2 Chroniques"]),
    ("L'exil et le retour", ["Esdras", "Néhémie", "Esther"]),
    ("Sagesse et poésie", ["Job", "Psaumes", "Proverbes", "Ecclésiaste", "Cantique des cantiques"]),
    ("Les grands prophètes", ["Ésaïe", "Jérémie", "Lamentations", "Ézéchiel", "Daniel"]),
    ("Les petits prophètes", ORDRE[27:39]),
    ("La vie de Jésus", ["Matthieu", "Marc", "Luc", "Jean"]),
    ("L'Église naissante", ["Actes"]),
    ("Les lettres de Paul", ORDRE[44:57]),
    ("Lettres et Apocalypse", ORDRE[57:]),
]
UNITE_DE = {}
for i, (nom, livres) in enumerate(UNITES):
    for l in livres: UNITE_DE[l] = (i + 1, nom)
assert len(UNITE_DE) == 66

# (v386) LES QUESTIONS SUR LA BIBLE : les questions et leurs réponses
# (questions_bible.py), les versets qu'elles citent et la Bible en chiffres,
# lus dans le texte (questions-versets.json, écrit par extraire-versets.py).
sys.dont_write_bytecode = True
sys.path.insert(0, ICI)
import questions_bible as QB
import versets_themes as VT
import quiz_themes as QT
QV = json.loads(lire(os.path.join(ICI, "questions-versets.json")))
LIVRE_DE_CODE = {l["code"]: l for l in LIVRES}
LIVRE_DE_NOM = {l["nom"]: l for l in LIVRES}
THEMES = {t[0]: t for t in QB.THEMES}
assert len({x["slug"] for x in QB.QUESTIONS}) == len(QB.QUESTIONS), "deux questions à la même adresse"
for x in QB.QUESTIONS:
    assert x["theme"] in THEMES and (x["livre"] is None or x["livre"] in LIVRE_DE_NOM), x["slug"]
QPAR_LIVRE = {}
for x in QB.QUESTIONS:
    if x["livre"]: QPAR_LIVRE.setdefault(x["livre"], []).append(x)

LIVRE_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10.4 5.3 8.2 4.8 5 4.8a1 1 0 0 0-1 1V17a1 1 0 0 0 1 1c3.1 0 5.3.5 7 1.8 1.7-1.3 3.9-1.8 7-1.8a1 1 0 0 0 1-1V5.8a1 1 0 0 0-1-1c-3.2 0-5.4.5-7 1.7z"/><path d="M12 6.5v13.3"/></svg>'

# ---------------------------------------------------------------- la mise en page
MENU = [("quiz-biblique/", "Quiz par livre"), ("questions/", "Questions bibliques"), ("versets-bibliques/", "Versets bibliques"), ("guide/", "Guide"), ("nouveautes/", "Nouveautés"), ("faq/", "FAQ"), ("a-propos/", "À propos")]

# (v380) UNE SEULE ADRESSE. Les mêmes fichiers sont servis aussi à
# daubertaylor.github.io/BibleTrivia (l'ancienne adresse) et à
# yada.yadaquiz-app.workers.dev : des copies du site. Une page du
# site ouverte là renvoie à la même page sur yadaquiz.app. (v436 : le jeu aussi, avec
# la partie du joueur ; voir L'ANCIENNE ADRESSE CONDUIT ICI, dans index.html. Une page
# montrée DANS un jeu resté installé à l'ancienne adresse reste où elle est : le jeu la
# pilote, il doit pouvoir la lire.)
HOTE = ('<script>try{if(self===top&&/(^|\\.)github\\.io$|\\.workers\\.dev$/.test(location.hostname))'
        'location.replace("https://yadaquiz.app"+location.pathname.replace(/^\\/BibleTrivia(?=\\/|$)/,"")+location.search+location.hash)}catch(e){}</script>\n')
TITRE_MAX, DESC_MAX = 60, 155
# (v388) LA DATE DE CHAQUE PAGE. Toutes les pages disaient « mis à jour » le jour de
# chaque version, et le plan du site aussi (lastmod) : pour Google, toutes changeaient
# à chaque fois, même celles qui n'avaient pas bougé — une date à laquelle il cesse de
# se fier. Chaque page garde maintenant la date de son dernier VRAI changement : son
# empreinte (sans la date) est gardée dans contenu/dates-pages.json ; la même empreinte
# garde la même date, une autre prend la date de la version.
DATES_F = os.path.join(ICI, "dates-pages.json")
DATES = json.loads(lire(DATES_F)) if os.path.exists(DATES_F) else {}
DATES_NEUVES = {}
def date_page(cle, contenu):
    h = hashlib.sha1(contenu.encode("utf-8")).hexdigest()[:16]
    a = DATES.get(cle)
    d = a["date"] if a and a.get("empreinte") == h and a.get("date", "9") <= DATE else DATE
    DATES_NEUVES[cle] = {"date": d, "empreinte": h}
    return d
NOM_DESSINE = '<span class="nom-lu">Yada</span>' + open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "site", "nom.svg"), encoding="utf-8").read().strip().replace('<svg xmlns="http://www.w3.org/2000/svg"', '<svg class="nom-yada"').replace(' fill="#0FA968"', ' aria-hidden="true"')


def habille(doc):
    """(v433) Ce qui ne compte pas comme un changement de la page, ajouté APRÈS son
    empreinte (voir date_page) : l'année du bas de page, et l'écoute du toucher sans
    laquelle l'iPhone n'applique pas « :active » — les boutons ne s'y enfonçaient pas."""
    an = DATE[:4]
    if an > "2026": doc = doc.replace("© 2026 Yada", "© 2026–" + an + " Yada")
    # (v435) L'image des liens partagés (contenu/icones.js) : ici, pour que les pages
    # dont rien d'autre ne change gardent leur date.
    doc = doc.replace("site/partage.jpg", "site/partage-yada.jpg")
    # (v439) Le nom dessiné (contenu/nom.js) dans le bandeau ; le mot reste écrit, pour qui écoute la page.
    doc = doc.replace('width="34" height="34">Yada</a>', 'width="34" height="34">' + NOM_DESSINE + "</a>")
    return doc.replace("<body>", '<body ontouchstart="">', 1)
def titre_court(candidats):
    """(v380) Le premier titre qui tient dans ce que Google montre (60 signes)."""
    for t in candidats:
        if len(typo(t)) <= TITRE_MAX: return t
    return candidats[-1]
def desc_courte(d):
    """(v380) Une description de 155 signes au plus, coupée entre deux mots."""
    if len(d) <= DESC_MAX: return d
    return d[:DESC_MAX - 1].rsplit(" ", 1)[0].rstrip(",;:—– ") + "…"
PAGES = []   # (chemin, priorité) pour le plan du site

def fil_json(miettes):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + c} for i, (c, n) in enumerate(miettes)]}

def liens_langues(alternates):
    """(v390) Les pages qui existent dans plusieurs langues le disent toutes, chacune des autres (hreflang),
    le français étant la page par défaut."""
    if not alternates: return ""
    out = "".join('<link rel="alternate" hreflang="%s" href="%s%s">\n' % (lg, SITE, ch) for lg, ch in alternates)
    return out + '<link rel="alternate" hreflang="x-default" href="%s%s">\n' % (SITE, dict(alternates)["fr"])
def page(chemin, titre, description, corps, *, rubrique=None, bandeau=None, miettes=None, jsonld=(), script_quiz=False, priorite="0.7",
         index=True, fichier=None, racine=None, alternates=()):
    prof = chemin.count("/")
    r = racine if racine is not None else "../" * prof
    assert len(typo(titre)) <= TITRE_MAX and len(typo(description)) <= DESC_MAX, (chemin, len(typo(titre)), len(typo(description)))
    menu = "".join('<a href="%s%s"%s>%s</a>' % (r, c, ' aria-current="page"' if c == rubrique else "", e(n)) for c, n in MENU)
    ld = list(jsonld)
    if miettes: ld.append(fil_json(miettes))
    ld_html = "".join('<script type="application/ld+json">%s</script>\n' % json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in ld)
    haut = ""
    if bandeau:
        sur, h1, chapeau, extra = bandeau
        haut = ('<section class="bandeau"><div class="bandeau-in">'
                + ('<p class="sur-titre">%s</p>' % e(sur) if sur else "")
                + "<h1>%s</h1>" % e(h1)
                + ('<p class="chapeau">%s</p>' % e(chapeau) if chapeau else "")
                + extra + "</div></section>\n")
    fil = ""
    if miettes and len(miettes) > 1:
        fil = '<nav class="fil" aria-label="Fil d\'Ariane">' + " › ".join(
            ('<a href="%s%s">%s</a>' % (r, c, e(n)) if i < len(miettes) - 1 else '<span aria-current="page">%s</span>' % e(n))
            for i, (c, n) in enumerate(miettes)) + "</nav>\n"
    at = [l for l in LIVRES if SECTIONS[l["section"]]["testament"] == "at"]
    nt = [l for l in LIVRES if SECTIONS[l["section"]]["testament"] == "nt"]
    def liste(ls):
        return "".join('<li><a href="%squiz-biblique/%s/">%s</a></li>' % (r, l["slug"], e("Quiz " + l["sur"])) for l in ls)
    vedette_at = [l for l in at if l["nom"] in ("Genèse", "Exode", "Psaumes", "Proverbes", "Ésaïe", "Daniel")]
    vedette_nt = [l for l in nt if l["nom"] in ("Matthieu", "Luc", "Jean", "Actes", "Romains", "Apocalypse")]
    pied = ('<footer class="pied"><div class="pied-in">'
            '<div><b>Yada</b><p>%s</p><a class="jouer" href="%s">Jouer à Yada</a></div>' % (e("Le quiz biblique gratuit : %s questions sur les 66 livres de la Bible, à jouer seul, en famille ou entre amis." % nombre(TOTAL)), r)
            + '<div><b>Le site</b><ul><li><a href="%squiz-biblique/">Quiz biblique par livre</a></li><li><a href="%squestions/">Questions sur la Bible</a></li><li><a href="%squiz/">Quiz bibliques par thème</a></li><li><a href="%sversets-bibliques/">Versets bibliques par thème</a></li><li><a href="%sguide/">Guide du jeu</a></li><li><a href="%snouveautes/">Nouveautés</a></li><li><a href="%sfaq/">Questions fréquentes</a></li><li><a href="%sa-propos/">À propos</a></li><li><a href="%sen/bible-quiz/" hreflang="en" lang="en">Bible quiz in English</a></li><li><a href="%ses/quiz-biblico/" hreflang="es" lang="es">Quiz bíblico en español</a></li></ul></div>' % (r, r, r, r, r, r, r, r, r, r)
            + "<div><b>Ancien Testament</b><ul>%s</ul></div>" % liste(vedette_at)
            + "<div><b>Nouveau Testament</b><ul>%s</ul></div>" % liste(vedette_nt)
            + '<div><b>Contact</b><ul><li><a href="%scontact/">%s</a></li><li><a href="mailto:yadaquiz.app@gmail.com">yadaquiz.app@gmail.com</a></li><li><a href="%sconfidentialite">%s</a></li><li><a href="%smentions-legales/">%s</a></li></ul></div>' % (r, e("Nous écrire"), r, e("Confidentialité"), r, e("Mentions légales"))
            + '<p class="bas">%s</p>' % e("© 2026 Yada · yadaquiz.app — Les citations bibliques sont tirées de versions du domaine public (Louis Segond 1910 par défaut). Mis à jour le @@MAJ@@.")
            + "</div></footer>")
    doc = """<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{hote}<script>try{{if(self!==top&&top.location.host===location.host){{var h=document.documentElement;h.classList.add("dans-app");if(top.__ongletsJeu)h.classList.add("onglets-jeu")}}}}catch(e){{}}</script>
<title>{titre}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
{alt}<meta name="robots" content="{robots}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Yada">
<meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}site/partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F6F1E8">
<link rel="icon" href="{r}icon-192.png">
<link rel="apple-touch-icon" href="{r}apple-touch-icon.png">
<link rel="stylesheet" href="{r}site/site.css">
<link rel="preload" href="{r}fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{r}fonts/poppins-600-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{r}fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
<script type="speculationrules">{{"prefetch":[{{"where":{{"and":[{{"href_matches":"/*"}},{{"not":{{"href_matches":"/"}}}}]}},"eagerness":"moderate"}}]}}</script>
{ld}</head>
<body>
<header class="entete"><div class="entete-in"><a class="marque" href="{r}"><img src="{r}icon-192.png" alt="" width="34" height="34">Yada</a><nav class="menu" aria-label="Le site">{menu}</nav><a class="jouer" href="{r}">Jouer</a></div><nav class="menu-mobile" aria-label="Le site (mobile)">{menu}</nav><script>addEventListener("pageswap",function(e){{try{{var v=e.viewTransition,a=e.activation;if(!v||!a||!a.entry)return;var u=a.entry.url.split(/[?#]/)[0],r=new URL("{r}"||"./",location.href).href;if(u===r||u===r+"index.html")v.skipTransition()}}catch(x){{}}}});</script><script>(function(){{try{{var m=document.querySelector(".menu-mobile");if(!m)return;var k="yada-onglets";m.scrollLeft=+sessionStorage.getItem(k)||0;var a=m.querySelector("[aria-current]");if(a){{var r=a.getBoundingClientRect(),n=m.getBoundingClientRect();if(r.left<n.left+12||r.right>n.right-12)m.scrollLeft+=(r.left+r.width/2)-(n.left+n.width/2);}}var l=[].slice.call(m.querySelectorAll("a")),i=a?l.indexOf(a):l.length,p=sessionStorage.getItem("yada-onglet-i");if(p!==null&&i<+p)document.documentElement.setAttribute("data-vt","gauche");sessionStorage.setItem("yada-onglet-i",i);var v=[].slice.call(document.querySelectorAll(".entete [aria-current]")).filter(function(x){{return x.getClientRects().length}})[0];if(v)v.style.viewTransitionName="onglet";addEventListener("pagehide",function(){{try{{sessionStorage.setItem(k,m.scrollLeft)}}catch(e){{}}}});}}catch(e){{}}}})();</script></header>
{haut}<main class="contenu">
{fil}{corps}
</main>
{pied}
{js}</body>
</html>
""".format(titre=attr(typo(titre)), desc=attr(typo(description)), url=SITE + chemin, site=SITE, r=r, ld=ld_html, menu=menu,
           haut=haut, fil=fil, corps=corps, pied=pied, hote=HOTE, alt=liens_langues(alternates),
           robots="index, follow, max-image-preview:large" if index else "noindex, follow",
           js=('<script src="%ssite/quiz.js" defer></script>\n' % r) if script_quiz else "")
    doc = habille(doc.replace("@@MAJ@@", date_fr(date_page(chemin, doc))))
    ecrire(fichier or (chemin + "index.html"), doc)
    if index: PAGES.append((chemin, priorite))

# ---------------------------------------------------------------- une question
def melange(q):
    """Les propositions dans un ordre fixe mais mêlé : dans la banque, la bonne
    réponse vient souvent en premier (le jeu mélange à chaque partie)."""
    graine = int(hashlib.sha1(q["q"].encode("utf-8")).hexdigest()[:12], 16)
    opts = list(q["options"])
    random.Random(graine).shuffle(opts)
    return opts, opts.index(q["correct"])

def question_html(q, num):
    opts, b = melange(q)
    lab, pts = NIV[q["tier"]]
    lis = "".join('<li><span class="l">%s</span><span>%s</span></li>' % ("ABCD"[i], e(o)) for i, o in enumerate(opts))
    return ('<article class="q" id="q-%s-%d" data-b="%d">'
            '<p class="q-tete"><span>Question %d</span><span>%s · %d%spts</span></p>'
            '<h3>%s</h3>'
            '<ol class="q-options">%s</ol>'
            '<details class="q-rep"><summary>Voir la réponse</summary>'
            '<p class="bonne">Réponse%s: <span>%s</span></p>'
            '<div class="savais"><span class="ico" aria-hidden="true">%s</span><div><p class="titre">Le savais-tu%s?</p><p>%s</p></div></div>'
            '</details></article>\n') % (q["tier"], q["i"], b, num, lab, pts, NB, e(q["q"]), lis, NB, e(q["correct"]), LIVRE_ICO, NB, e(q["fact"]))

def bloc_questions(qs, ancre_prefixe=""):
    out, num = [], 0
    nav = []
    for k, lab, pts in NIVEAUX:
        l = [q for q in qs if q["tier"] == k]
        if not l: continue
        titre = {"facile": "Questions faciles", "moyen": "Questions de niveau moyen", "difficile": "Questions difficiles"}[k]
        nav.append('<li><a href="#%s%s">%s · %d</a></li>' % (ancre_prefixe, k, e(lab), len(l)))
        out.append('<h2 id="%s%s">%s <span class="note">(%d)</span></h2>\n' % (ancre_prefixe, k, e(titre), len(l)))
        for q in l:
            num += 1
            out.append(question_html(q, num))
    return '<ul class="niveaux" aria-label="Niveaux">%s</ul>\n' % "".join(nav), "".join(out)

SCORE = '<div class="score" hidden role="status" aria-live="polite">Ton score sur cette page%s: <b>0 / 0</b></div>\n' % NB
COMMENT = ('<p class="consigne">%s</p>\n'
           % e("Touche une proposition pour répondre : la bonne réponse s'allume, avec son explication et sa référence. Ce sont les questions du jeu Yada, où tu les retrouves avec un chrono, des points et ta série."))

def appel(titre, texte, bouton, r):
    return '<div class="appel"><p><b>%s</b>%s</p><a class="jouer grand" href="%s">%s</a></div>\n' % (e(titre), e(texte), r, e(bouton))

# ---------------------------------------------------------------- (v386) les questions sur la Bible
def ref_lisible(r):
    """« GEN 9:28-29 » → « Genèse 9:28-29 » (« Psaume 23:1-6 » pour un psaume)."""
    code, cv = r.split(" ")
    return ("Psaume" if code == "PSA" else LIVRE_DE_CODE[code]["nom"]) + " " + cv

def cles(r):
    """« GEN 9:28-29 » → [("GEN 9:28", 28), ("GEN 9:29", 29)]."""
    m = re.match(r"^([0-9A-Z]{3}) (\d+):(\d+)(?:-(\d+))?$", r)
    b, c, v1 = m.group(1), int(m.group(2)), int(m.group(3))
    return [("%s %d:%d" % (b, c, v), v) for v in range(v1, int(m.group(4) or v1) + 1)]

QS = QV["stats"]
def arrondi(n, pas):
    return nombre(int(round(n / pas)) * pas)
QVAL = {k: (nombre(v) if isinstance(v, int) else v) for k, v in QS.items()}
QVAL.update(psa_mots=arrondi(QS["psa_mots_exact"], 100), jer_mots=arrondi(QS["jer_mots_exact"], 100),
            eze_mots=arrondi(QS["eze_mots_exact"], 100), gen_mots=arrondi(QS["gen_mots_exact"], 100),
            jo3_mots=arrondi(QS["jo3_mots_exact"], 10), jo2_mots=arrondi(QS["jo2_mots_exact"], 10),
            court2_ref=ref_lisible("%s %d:%d" % tuple(QS["court2_k"])))
assert QS["jo3_mots_exact"] < QS["jo2_mots_exact"] and QS["jer_mots_exact"] < QS["psa_mots_exact"]
def remplir(x, t):
    """Les nombres de « La Bible en chiffres » : comptés dans le texte, jamais écrits à la main."""
    return t.format(**QVAL) if x.get("calcule") else t

def passage(r):
    """Le passage cité en entier, tel que le donne le texte (numéros des versets s'il y en a plusieurs)."""
    vs = cles(r)
    if len(vs) == 1: txt = e(QV["versets"][vs[0][0]])
    else: txt = " ".join('<sup>%d</sup>%s' % (v, e(QV["versets"][k])) for k, v in vs)
    return ('<figure class="verset"><blockquote><p>%s</p></blockquote><figcaption><cite>%s</cite> · Louis Segond 1910</figcaption></figure>\n'
            % (txt, e(ref_lisible(r))))

def liste_q(x):
    """Une liste numérotée (les dix plaies, les dix commandements) : chaque élément avec sa
    référence, et son verset quand le passage cité plus bas ne le contient pas déjà."""
    montres = {k for r in x["refs"] for k, v in cles(r)}
    lis = []
    for lab, r in x["liste"]:
        ks = [k for k, v in cles(r)]
        cite = "" if all(k in montres for k in ks) else '<span class="v">%s</span>' % e("« " + " ".join(QV["versets"][k] for k in ks) + " »")
        lis.append('<li><b>%s</b><span class="ref">%s</span>%s</li>' % (e(lab), e(ref_lisible(r)), cite))
    return '<ol class="q-dix">%s</ol>\n' % "".join(lis)

QDEJA = {}
NOMBRES = {"2": "deux", "3": "trois", "5": "cinq", "6": "six", "7": "sept", "10": "dix", "12": "douze", "30": "trente", "40": "quarante", "100": "cent"}
VIDES = {"quel", "quelle", "quels", "quelles", "combien", "selon", "dans", "avec", "pour", "comment", "était", "sont", "plus", "bible", "livre", "appelle", "celui", "celle"}
PETITS = {"le", "la", "les", "l", "un", "une", "des", "du", "de", "d", "à", "au", "aux", "en", "mont"}
def empreinte(q):
    """Les mots pleins d'une question et de sa réponse, réduits à leurs cinq premières lettres
    (« envoya » et « envoyées », « plaie » et « plaies » se ressemblent), les nombres en lettres."""
    ws = [NOMBRES.get(w, w) for w in re.findall(r"\w+", (q["q"] + " " + q["correct"]).lower())]
    return {w[:5] for w in ws if len(w) > 3 and w not in VIDES}
def reponse(q):
    """La réponse sans ses petits mots : « Le mont Nébo » et « Le Nébo » disent la même chose."""
    return {NOMBRES.get(w, w) for w in re.findall(r"\w+", q["correct"].lower())} - PETITS
def redite(q, d):
    """Deux questions qui demandent la même chose : même réponse (ou l'une dans l'autre :
    « Élisabeth » et « Zacharie et Élisabeth »), le même grand nombre (950, 969, 5000), ou
    presque les mêmes mots."""
    a, b = reponse(q), reponse(d)
    if a and b and (a <= b or b <= a): return True
    # un grand nombre qui est la réponse de l'une et dans l'énoncé de l'autre (« vécut 950 ans »),
    # pas un numéro de chapitre (« Psaume 119 », dans deux questions différentes)
    nb = lambda t: set(re.findall(r"\d{3,}", re.sub(r"[A-ZÀ-Ý][\w-]* \d+(?::\d+)?", " ", t)))
    if (nb(q["correct"]) & nb(d["q"] + " " + d["correct"])) or (nb(d["correct"]) & nb(q["q"] + " " + q["correct"])): return True
    ea, eb = empreinte(q), empreinte(d)
    return len(ea & eb) / max(1, len(ea | eb)) >= 0.4
def trois_questions(x):
    """Trois questions du jeu sur le même sujet, qui se jouent dans la page.
    Une question est sur le sujet si elle en nomme un des mots (« mots » : un
    nom propre s'écrit avec sa majuscule, un nom commun sans) dans son énoncé ou
    sa réponse (3) ; dans son explication seulement, un nom propre ou une
    expression compte encore (2), pas un nom commun seul (« douze » dans
    l'explication d'une question sur les pains). Jamais par ses MAUVAISES
    propositions (une question sur Ananias n'est pas une question sur Zacharie
    parce que « Zacharie et Élisabeth » y est un piège). Le même livre ajoute 2 ;
    une question du livre qui ne nomme rien du sujet ne vient qu'en dernier
    recours. Une question déjà montrée sur une autre page perd 3 : les pages
    voisines ne proposent pas toutes les mêmes. Jamais deux questions qui
    demandent la même chose (redite). De la plus facile à la plus difficile."""
    def compte(q):
        s = 0
        for m in x["mots"]:
            motif, fl = r"(?<!\w)%s(?!\w)" % re.escape(m), (0 if m[:1].isupper() else re.I)
            if re.search(motif, q["q"] + " " + q["correct"], fl): s += 3
            elif (m[:1].isupper() or " " in m) and re.search(motif, q["fact"], fl): s += 2
        return s
    cand = []
    for q in QUESTIONS:
        s = compte(q)
        meme = bool(x["livre"]) and q["book"] == x["livre"]
        if (s or meme) and q["q"] not in x.get("sans", []):
            cand.append(((0 if s else 1), -(s + (2 if meme else 0) - 3 * QDEJA.get(q["q"], 0)),
                         hashlib.sha1((x["slug"] + q["q"]).encode("utf-8")).hexdigest(), q))
    cand.sort(key=lambda c: c[:3])
    choix = []
    for c in cand:
        if len(choix) == 3: break
        if not any(redite(c[3], d) for d in choix): choix.append(c[3])
    assert len(choix) == 3, (x["slug"], "pas trois questions du jeu sur ce sujet")
    for q in choix: QDEJA[q["q"]] = QDEJA.get(q["q"], 0) + 1
    return sorted(choix, key=lambda q: [k for k, lab, pts in NIVEAUX].index(q["tier"]))

def lien_q(x, r):
    """Le lien d'une question, avec sa réponse en une ligne ; r mène au dossier questions/."""
    return '<li><a href="%s%s/"><b>%s</b><span>%s</span></a></li>' % (r, x["slug"], e(x["q"]), e(remplir(x, x["court"])))

# ---------------------------------------------------------------- (v389) LES QUIZ PAR THÈME : la sélection
# Une question est d'un thème si son ÉNONCÉ ou sa RÉPONSE en porte un des motifs
# (quiz_themes.py) — jamais une de ses mauvaises propositions — sans porter ce qui
# l'écarte (sans), et, s'il y a lieu, si elle est du bon livre, du bon niveau, du bon
# testament. Les pages par niveau en prennent un nombre fixe, réparties entre les livres :
# un tour de chaque livre à la fois, dans un ordre fixe mais mêlé.
QZ = {t["slug"]: t for t in QT.THEMES}
TESTAMENT_DE = {l["nom"]: SECTIONS[l["section"]]["testament"] for l in LIVRES}
def du_quiz(t, q):
    txt = q["q"] + " → " + q["correct"]
    if t["motifs"] and not any(re.search(m, txt) for m in t["motifs"]): return False
    if any(re.search(x, txt) for x in t["sans"]): return False
    if t.get("livres") and q["book"] not in t["livres"]: return False
    if t.get("niveau") and q["tier"] != t["niveau"]: return False
    if t.get("testament") and TESTAMENT_DE.get(q["book"]) != t["testament"]: return False
    return True
def questions_quiz(t):
    l = [q for q in QUESTIONS if du_quiz(t, q)]
    if t.get("max") and len(l) > t["max"]:
        par = {}
        for q in sorted(l, key=lambda q: hashlib.sha1((t["slug"] + q["q"]).encode("utf-8")).hexdigest()):
            par.setdefault(q["book"] or "", []).append(q)
        livres = sorted(par, key=lambda b: ORDRE.index(b) if b in ORDRE else len(ORDRE))
        pris = []
        while len(pris) < t["max"]:
            for b in livres:
                if par[b] and len(pris) < t["max"]: pris.append(par[b].pop(0))
        l = pris
    assert len(l) >= 12, (t["slug"], "trop peu de questions", len(l))
    return l
QQ = {t["slug"]: questions_quiz(t) for t in QT.THEMES}
def lien_quiz(t, r, n=None):
    return '<li><a href="%s%s/"><b>%s</b><span>%s</span></a></li>' % (r, t["slug"], e(t["nom"]), e("%s questions" % nombre(n if n is not None else len(QQ[t["slug"]]))))

# ---------------------------------------------------------------- (v390) LES QUESTIONS EN ANGLAIS ET EN ESPAGNOL
# Les traductions du jeu (questions-en.js, questions-es.js) sont rangées dans l'ordre de la banque :
# facile, puis moyen, puis difficile ; chaque entrée porte l'indice de sa bonne réponse dans les
# propositions françaises — on le vérifie pour chaque question, rien ne peut glisser. Les noms des
# livres sont ceux du jeu (LIVRES_EN, LIVRES_ES).
JEU_HTML = lire(os.path.join(DEPOT, "index.html"))
TRAD = {}
for lg, var in (("en", "BANQUE_EN"), ("es", "BANQUE_ES")):
    t = lire(os.path.join(DEPOT, "questions-%s.js" % lg))
    a = t.index("self.%s = [" % var) + len("self.%s = " % var)
    TRAD[lg] = json.loads(re.sub(r",\s*\]$", "]", t[a:t.rindex("]") + 1]))   # (la virgule finale qu'admet le JavaScript)
    assert len(TRAD[lg]) == TOTAL, (lg, len(TRAD[lg]), TOTAL)
NOMS_L = {lg: json.loads(re.search(r"const %s = (\{.*?\});" % v, JEU_HTML).group(1)) for lg, v in (("en", "LIVRES_EN"), ("es", "LIVRES_ES"))}
DECALAGE = {}
for k, lab, pts in NIVEAUX:
    DECALAGE[k] = sum(sum(1 for q in QUESTIONS if q["tier"] == kk) for kk, l2, p2 in NIVEAUX[:[x[0] for x in NIVEAUX].index(k)])
def traduite(q, lg):
    """La question q dans la langue lg : énoncé, propositions (dans l'ordre français), bonne réponse, fait."""
    e_ = TRAD[lg][DECALAGE[q["tier"]] + q["i"]]
    assert len(e_[1]) == 4 and e_[3] == q["options"].index(q["correct"]), (lg, q["q"])
    return {"q": e_[0], "options": e_[1], "correct": e_[1][e_[3]], "fact": e_[2]}

# ---------------------------------------------------------------- les 66 livres
def ordinal(n):
    return "1er" if n == 1 else "%de" % n
def slug_l(l, lg):
    """« Cantique des cantiques » → song-of-songs (en), cantar-de-los-cantares (es)."""
    n = NOMS_L[lg][l["nom"]].lower()
    n = n.translate(str.maketrans("áéíóúüñàèç", "aeiouunaec"))
    return re.sub(r"[^a-z0-9]+", "-", n).strip("-")

for idx, l in enumerate(LIVRES):
    qs = PAR_LIVRE[l["nom"]]
    sec = SECTIONS[l["section"]]
    test = "Ancien Testament" if sec["testament"] == "at" else "Nouveau Testament"
    c = COMPTES[l["code"]]
    n = len(qs)
    chemin = "quiz-biblique/%s/" % l["slug"]
    resume = l["resume"]
    desc = "%s questions %s, avec la réponse et l'explication de chacune. %s" % (nombre(n), l["sur"], resume)
    desc = desc_courte(desc)
    chiffres = ('<ul class="chiffres"><li>%s <span>questions</span></li><li>%s <span>chapitres</span></li><li>%s <span>versets</span></li><li><span>Livre</span> %d <span>sur 66</span></li></ul>'
                % (nombre(n), nombre(c["chapitres"]), nombre(c["versets"]), idx + 1)) if c["chapitres"] > 1 else (
                '<ul class="chiffres"><li>%s <span>questions</span></li><li>1 <span>chapitre</span></li><li>%s <span>versets</span></li><li><span>Livre</span> %d <span>sur 66</span></li></ul>'
                % (nombre(n), nombre(c["versets"]), idx + 1))
    nav, corps_q = bloc_questions(qs)
    u_num, u_nom = UNITE_DE[l["nom"]]
    avant = LIVRES[idx - 1] if idx > 0 else None
    apres = LIVRES[idx + 1] if idx < 65 else None
    suite = '<nav class="suite" aria-label="Livres voisins">'
    if avant: suite += '<a href="../%s/"><span>%s</span><b>%s</b></a>' % (avant["slug"], e("← Livre précédent"), e(avant["nom"]))
    if apres: suite += '<a class="apres" href="../%s/"><span>%s</span><b>%s</b></a>' % (apres["slug"], e("Livre suivant →"), e(apres["nom"]))
    suite += "</nav>\n"
    groupe = {"pentateuque": "le Pentateuque", "historiques": "les livres historiques", "poetiques": "les livres poétiques et de sagesse",
              "grands-prophetes": "les grands prophètes", "petits-prophetes": "les petits prophètes", "evangiles": "les quatre évangiles",
              "paul": "les épîtres de Paul", "generales": "les épîtres générales"}.get(l["section"])
    phrase = "%s est le %s livre de la Bible (%s)" % (l["titre"][0].upper() + l["titre"][1:], ordinal(idx + 1), test)
    phrase += (", parmi %s." % groupe) if groupe else "."
    lsg = '<p class="note">%s</p>\n' % e(phrase + " Ses chapitres et ses versets sont comptés dans la Louis Segond 1910.")
    parcours = "<p>%s</p>\n" % (e("Dans le Parcours de Yada, %s fait partie de l'unité %d, « %s »." % (l["titre"], u_num, u_nom)).replace("Parcours de Yada", '<a href="../../guide/#parcours">Parcours de Yada</a>', 1))
    # (v381) LES AUTRES LIVRES DE LA SECTION : un lecteur de Jonas veut Michée ou
    # Nahum ; Google suit ces liens d'un livre à ses voisins (le maillage interne).
    autres = [x for x in LIVRES if x["section"] == l["section"] and x["slug"] != l["slug"]]
    voisins = ('<h2 class="voisins-titre">%s <span class="note">(%s)</span></h2>\n<ul class="livres">%s</ul>\n'
               % (e("Les autres quiz de la section"), e(sec["nom"]),
                  "".join('<li><a href="../%s/"><b>%s</b><span>%s</span></a></li>' % (x["slug"], e(x["nom"]), e("%s questions" % nombre(len(PAR_LIVRE[x["nom"]])))) for x in autres))) if autres else ""
    # (v386) LES QUESTIONS SUR CE LIVRE (voir LES QUESTIONS SUR LA BIBLE).
    qlivre = QPAR_LIVRE.get(l["nom"], [])
    questions_livre = ('<h2 class="voisins-titre">%s</h2>\n<ul class="q-liste">%s</ul>\n'
                       % (e("Questions " + l["sur"]), "".join(lien_q(x, "../../questions/") for x in qlivre))) if qlivre else ""
    # (v388) LES VERSETS DE CE LIVRE, PAR THÈME (voir LES VERSETS BIBLIQUES PAR THÈME).
    vth = sorted(((sum(1 for r in t["refs"] if r.split(" ")[0] == l["code"]), i, t) for i, t in enumerate(VT.THEMES)), key=lambda x: (-x[0], x[1]))
    vth = [x for x in vth if x[0]][:8]
    versets_livre = ('<h2 class="voisins-titre">%s</h2>\n<ul class="livres">%s</ul>\n'
                     % (e("Versets de ce livre, par thème"),
                        "".join('<li><a href="../../versets-bibliques/%s/"><b>%s</b><span>%s</span></a></li>' % (t["slug"], e(VT.NOMS[t["slug"]]), e("%d passage%s de ce livre" % (n, "s" if n > 1 else ""))) for n, i, t in vth))) if vth else ""
    # (v389) LES QUIZ PAR THÈME OÙ CE LIVRE COMPTE (trois de ses questions au moins).
    qth = sorted(((sum(1 for q in QQ[t["slug"]] if q["book"] == l["nom"]), i, t) for i, t in enumerate(QT.THEMES) if not t.get("max")), key=lambda x: (-x[0], x[1]))
    qth = [x for x in qth if x[0] >= 3][:6]
    quiz_livre = ('<h2 class="voisins-titre">%s</h2>\n<ul class="livres">%s</ul>\n'
                  % (e("Quiz par thème"), "".join(lien_quiz(t, "../../quiz/") for n, i, t in qth))) if qth else ""
    corps = (nav + COMMENT + corps_q + SCORE + lsg + parcours
             + appel("Joue à ce quiz dans Yada", "Avec un chrono, des points, ta série et tes erreurs à revoir. Gratuit, sans compte.", "Jouer à Yada", "../../")
             + questions_livre + quiz_livre + versets_livre + voisins + suite)
    # (v381) LE QUIZ EN DONNÉES STRUCTURÉES (schema.org/Quiz) : chaque question,
    # ses propositions, la bonne réponse et son explication, ce que la page
    # montre déjà — dit aussi aux moteurs dans leur langue.
    ld_quiz = {"@context": "https://schema.org", "@type": "Quiz", "name": "Quiz " + l["sur"], "url": SITE + chemin,
               "inLanguage": "fr", "isAccessibleForFree": True, "educationalUse": "Quiz biblique",
               "about": {"@type": "Thing", "name": l["nom"], "description": resume},
               "isPartOf": {"@type": "WebSite", "name": "Yada", "url": SITE},
               "hasPart": [{"@type": "Question", "eduQuestionType": "Multiple choice", "position": i + 1, "text": q["q"],
                            "suggestedAnswer": [{"@type": "Answer", "text": o} for o in q["options"] if o != q["correct"]],
                            "acceptedAnswer": {"@type": "Answer", "text": q["correct"], "answerExplanation": {"@type": "Comment", "text": q["fact"]}}}
                           for i, q in enumerate(qs)]}
    titre = titre_court(["Quiz biblique %s : %s questions et réponses | Yada" % (l["sur"], nombre(n)),
                         "Quiz biblique %s : %s questions | Yada" % (l["sur"], nombre(n)),
                         "Quiz biblique %s : %s questions | Yada" % (l["nom"], nombre(n)),
                         "Quiz biblique %s | Yada" % l["nom"]])
    page(chemin, titre, desc, corps, alternates=[("fr", chemin), ("en", "en/bible-quiz/%s/" % slug_l(l, "en")), ("es", "es/quiz-biblico/%s/" % slug_l(l, "es"))],
         rubrique="quiz-biblique/", script_quiz=True, priorite="0.8", jsonld=[ld_quiz],
         bandeau=("%s · %s" % (test, sec["nom"]), "Quiz " + l["sur"], resume, chiffres),
         miettes=[("", "Yada"), ("quiz-biblique/", "Quiz biblique"), (chemin, l["nom"])])

# ---------------------------------------------------------------- le sommaire du quiz
def grille(ls):
    return '<ul class="livres">' + "".join(
        '<li><a href="%s/"><b>%s</b><span>%s</span></a></li>' % (l["slug"], e(l["nom"]),
            e("%s questions · %s" % (nombre(len(PAR_LIVRE[l["nom"]])), ("%s chapitres" % nombre(COMPTES[l["code"]]["chapitres"])) if COMPTES[l["code"]]["chapitres"] > 1 else "1 chapitre")))
        for l in ls) + "</ul>\n"

corps = []
for test, titre in (("at", "L'Ancien Testament"), ("nt", "Le Nouveau Testament")):
    nb_l = sum(1 for l in LIVRES if SECTIONS[l["section"]]["testament"] == test)
    nb_q = sum(len(PAR_LIVRE[l["nom"]]) for l in LIVRES if SECTIONS[l["section"]]["testament"] == test)
    corps.append('<h2 id="%s">%s <span class="note">(%d livres, %s questions)</span></h2>\n' % (test, e(titre), nb_l, nombre(nb_q)))
    for s in DONNEES["sections"]:
        if s["testament"] != test: continue
        ls = [l for l in LIVRES if l["section"] == s["id"]]
        corps.append("<h3>%s</h3>\n" % e(s["nom"])); corps.append(grille(ls))
methode = ('<div class="carte" id="methode"><h2>Comment ces questions sont écrites</h2>'
           + "<p>%s</p>" % e("Ces %s questions sont celles du jeu Yada. Chacune propose quatre réponses, dont une seule est juste, et chacune a son niveau : facile, moyen ou difficile." % nombre(TOTAL))
           + "<p>%s</p>" % e("Chaque réponse est suivie d'une explication, « Le savais-tu ? », qui donne la référence du passage : on peut toujours aller vérifier dans sa Bible. Les citations sont extraites par programme du texte publié de la Louis Segond 1910, jamais recopiées de mémoire.")
           + "<p>%s</p></div>\n" % e("Sur chaque page, touche une proposition pour répondre : la bonne réponse s'allume, avec son explication."))
nav_g, corps_g = bloc_questions(SANS_LIVRE, "general-")
generales = ('<h2 id="culture-generale">%s</h2>\n<p>%s</p>\n' % (e("Culture biblique générale"), e("Quelques questions qui ne tiennent pas dans un seul livre : les langues de la Bible, le nombre de ses livres, les évangiles, les apôtres."))
             + corps_g)
corps.append('<h2 id="themes">%s</h2>\n<p>%s</p>\n<ul class="livres">%s</ul>\n<p class="vers-quiz"><a href="../quiz/">%s</a></p>\n'
             % (e("Les quiz par thème"), e("Les mêmes questions, rangées autrement : par personnage, par fête, par grand thème ou par niveau."),
                "".join(lien_quiz(QZ[x], "../quiz/") for g, l in QT.GROUPES for x in l[:3]), e("Tous les quiz bibliques par thème →")))
page("quiz-biblique/", "Quiz biblique : %s questions, livre par livre | Yada" % nombre(TOTAL),
     "%s questions de quiz biblique sur les 66 livres, de la Genèse à l'Apocalypse, avec la réponse, l'explication et la référence de chacune." % nombre(TOTAL),
     "".join(corps) + methode + generales + SCORE
     + appel("Joue à toutes ces questions dans Yada", "Un Parcours de 60 leçons, cinq jeux, des parties entre amis. Gratuit, sans compte.", "Jouer à Yada", "../"),
     rubrique="quiz-biblique/", script_quiz=True, priorite="0.9", alternates=[("fr", "quiz-biblique/"), ("en", "en/bible-quiz/"), ("es", "es/quiz-biblico/")],
     bandeau=("Le quiz biblique", "Quiz biblique : %s questions, livre par livre" % nombre(TOTAL),
              "Choisis un livre de la Bible et réponds à ses questions, de la plus facile à la plus difficile. Chaque réponse est expliquée, avec sa référence.",
              '<ul class="chiffres"><li>%s <span>questions</span></li><li>66 <span>livres</span></li><li>3 <span>niveaux</span></li></ul>' % nombre(TOTAL)
              + '<div class="actions"><a class="jouer grand" href="../">Jouer dans Yada</a><a class="bouton-clair" href="#methode">Comment c\'est fait</a></div>'),
     miettes=[("", "Yada"), ("quiz-biblique/", "Quiz biblique")])

# ---------------------------------------------------------------- (v386) LES QUESTIONS SUR LA BIBLE
# « Un utilisateur va se poser des questions, va dire par exemple à quel âge
#   est mort Noé. Il va rechercher sur internet, il va tomber sur une page
#   Yada qui lui donne la réponse. » (Taylor)
# Une page par question (questions_bible.py), écrite pour celui qui la tape
# dans un moteur de recherche :
#   - la question est le titre (de l'onglet, du résultat, de la page) ;
#   - la réponse vient tout de suite, en une phrase, puis un mot de plus :
#     c'est le paragraphe qu'un moteur peut montrer tel quel ;
#   - le passage est cité EN ENTIER, lu dans le texte publié de la Louis
#     Segond 1910 (questions-versets.json) : on peut vérifier sans quitter la
#     page ; puis ce qu'il faut savoir pour le comprendre ;
#   - trois questions du jeu sur le même sujet, qui se jouent dans la page,
#     le quiz du livre, le jeu ; d'autres questions voisines.
# Les données structurées disent la question et sa réponse (FAQPage, une
# seule question) et le fil d'Ariane. Le sommaire, questions/, les range par
# thème ; chaque livre montre les siennes (voir les 66 livres) ; le menu, le
# pied des pages et la page du jeu y mènent.
for i, x in enumerate(QB.QUESTIONS):
    chemin = "questions/%s/" % x["slug"]
    th = THEMES[x["theme"]]
    court, suite = remplir(x, x["court"]), remplir(x, x.get("suite", ""))
    corps = ('<div class="reponse"><p class="reponse-sur">%s</p><p class="reponse-courte%s">%s</p>%s</div>\n'
             % (e("La réponse"), " longue" if len(court) > 90 else "", e(court), ("<p>%s</p>" % e(suite)) if suite else ""))
    if x.get("liste"): corps += liste_q(x)
    if x["refs"]:
        corps += '<h2>%s</h2>\n' % e("Ce que dit la Bible") + "".join(passage(r) for r in x["refs"])
    corps += '<h2>%s</h2>\n' % e("À savoir") + "".join("<p>%s</p>\n" % e(remplir(x, p)) for p in x["contexte"])
    trois = trois_questions(x)
    corps += ('<h2>%s</h2>\n' % e("Teste-toi")
              + '<p class="consigne">%s</p>\n' % e("Trois questions du jeu Yada sur le même sujet. Touche une proposition pour répondre : la bonne réponse s'allume, avec son explication.")
              + "".join(question_html(q, n + 1) for n, q in enumerate(trois)) + SCORE)
    livre = LIVRE_DE_NOM.get(x["livre"]) if x["livre"] else None
    if livre:
        corps += '<p class="vers-quiz"><a href="../../quiz-biblique/%s/">%s</a></p>\n' % (
            livre["slug"], e("Toutes les questions du jeu %s : le quiz %s →" % (livre["sur"], livre["sur"])))
    else:
        corps += '<p class="vers-quiz"><a href="../../quiz-biblique/">%s</a></p>\n' % e("Toutes les questions du jeu, livre par livre : le quiz biblique →")
    corps += appel("Joue à Yada, le quiz biblique", "%s questions sur les 66 livres, un Parcours, des parties entre amis. Gratuit, sans compte." % nombre(TOTAL), "Jouer à Yada", "../../")
    autres = sorted((y for y in QB.QUESTIONS if y is not x),
                    key=lambda y: (not (x["livre"] and y["livre"] == x["livre"]), y["theme"] != x["theme"], abs(QB.QUESTIONS.index(y) - i)))[:5]
    corps += '<h2>%s</h2>\n<ul class="q-liste">%s</ul>\n' % (e("D'autres questions"), "".join(lien_q(y, "../") for y in autres))
    corps += '<p class="vers-quiz"><a href="../">%s</a></p>\n' % e("Toutes les questions sur la Bible →")
    base = x.get("titre", x["q"])
    titre = titre_court(([base + " La réponse de la Bible | Yada"] if base.endswith("?") else []) + [base + " | Yada", base])
    # La description : la réponse, sa référence, un mot de plus, et ce que la page donne en plus — ce
    # qui tient en 155 signes, sans phrase coupée ; écrite à la main (desc) quand ce serait trop court.
    cle = x.get("cle", [] if x.get("calcule") else x["refs"][:1] or [r for lab, r in x.get("liste", [])][:1])
    cle_txt = cle if isinstance(cle, str) else " ; ".join(ref_lisible(r) for r in cle)
    base = ((court[:-1] + " (%s)." % cle_txt) if court.endswith(".") else (court + " (%s)" % cle_txt)) if cle_txt else court
    fin = "Les versets et ce qu'il faut savoir." if (x["refs"] or x.get("liste")) else "Ce qu'il faut savoir, et un quiz pour aller plus loin."
    cands = [base + " " + suite + " " + fin, base + " " + suite, base + " " + fin, base] if suite else [base + " " + fin, base]
    desc = x.get("desc") or next((d for d in cands if len(typo(d)) <= DESC_MAX), None)
    assert desc and 70 <= len(typo(desc)) <= DESC_MAX, (x["slug"], desc)
    reponse_ld = court + (" " + suite if suite else "") + ((" (%s)" % ", ".join(ref_lisible(r) for r in x["refs"])) if x["refs"] else "")
    page(chemin, titre, desc, corps, rubrique="questions/", script_quiz=True, priorite="0.7",
         bandeau=(th[1], x["q"], None, ""),
         miettes=[("", "Yada"), ("questions/", "Questions sur la Bible"), (chemin, x["q"])],
         jsonld=[{"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": "fr", "mainEntity": [
             {"@type": "Question", "name": typo(x["q"]), "acceptedAnswer": {"@type": "Answer", "text": typo(reponse_ld)}}]}])

nb_cites = len(QV["versets"])
corps = '<ul class="niveaux" aria-label="Thèmes">%s</ul>\n' % "".join(
    '<li><a href="#%s">%s · %d</a></li>' % (tid, e(nom), sum(1 for x in QB.QUESTIONS if x["theme"] == tid)) for tid, nom, d in QB.THEMES)
for tid, nom, d in QB.THEMES:
    qs = [x for x in QB.QUESTIONS if x["theme"] == tid]
    corps += '<h2 id="%s">%s <span class="note">(%d)</span></h2>\n<p>%s</p>\n<ul class="q-liste">%s</ul>\n' % (
        tid, e(nom), len(qs), e(d), "".join(lien_q(x, "") for x in qs))
corps += ('<div class="carte" id="methode"><h2>%s</h2>' % e("Comment ces réponses sont écrites")
          + "<p>%s</p>" % e("Chaque réponse cite son passage en entier, dans la Louis Segond 1910 : le texte est extrait par programme de l'édition publiée par eBible.org, jamais recopié de mémoire. Les références données dans les explications ont été relues dans ce même texte.")
          + "<p>%s</p>" % e("Les nombres de « La Bible en chiffres » y sont comptés. D'une traduction à l'autre, ils peuvent changer un peu : la page le dit quand c'est le cas.")
          + '<p>%s <a href="../contact/">%s</a></p></div>\n' % (e("Une question manque, ou une réponse te semble fausse ?"), e("Écris-nous.")))
corps += appel("Teste-toi sur toute la Bible", "%s questions dans Yada, le quiz biblique : un Parcours, des jeux, des parties entre amis. Gratuit, sans compte." % nombre(TOTAL), "Jouer à Yada", "../")
page("questions/", "Questions sur la Bible et leurs réponses | Yada",
     desc_courte("À quel âge est mort Noé ? Qui a tué Goliath ? Combien de livres compte la Bible ? %d réponses, chacune avec ses versets (Louis Segond 1910)." % len(QB.QUESTIONS)),
     corps, rubrique="questions/", priorite="0.8",
     bandeau=("La Bible répond", "Questions sur la Bible",
              "Les questions qu'on se pose en lisant la Bible, et leurs réponses : chacune avec ses versets, cités en entier dans la Louis Segond 1910.",
              '<ul class="chiffres"><li>%d <span>questions</span></li><li>%d <span>thèmes</span></li><li>%s <span>versets cités</span></li></ul>'
              % (len(QB.QUESTIONS), len(QB.THEMES), nombre(nb_cites))
              + '<div class="actions"><a class="jouer grand" href="../">Jouer à Yada</a><a class="bouton-clair" href="#methode">Comment c\'est fait</a></div>'),
     miettes=[("", "Yada"), ("questions/", "Questions sur la Bible")])

# ---------------------------------------------------------------- (v388) LES VERSETS BIBLIQUES PAR THÈME
# « Verset biblique sur l'amour », « verset biblique d'encouragement », « verset pour un
# mariage » : ce qu'on tape le plus dans un moteur de recherche à propos de la Bible. Une
# page par thème (versets_themes.py), écrite pour celui qui le cherche :
#   - le titre est la recherche elle-même ; deux paragraphes disent le thème ;
#   - les passages, cités EN ENTIER, lus dans le texte publié de la Louis Segond 1910
#     (questions-versets.json, écrit par extraire-versets.py), chacun sous sa référence,
#     avec une ancre (on peut envoyer le lien d'un verset) ;
#   - le mot du thème compté dans toute la Bible, par le programme ;
#   - trois questions du jeu sur le sujet, qui se jouent dans la page ; quatre thèmes
#     voisins, le sommaire, le jeu.
# Le sommaire, versets-bibliques/, les range en cinq groupes ; le menu, le pied des pages,
# les pages des livres (leurs versets par thème) et le jeu y mènent.
VTH = {t["slug"]: t for t in VT.THEMES}
QTH = QV["themes"]
assert sorted(QTH) == sorted(VTH) == sorted(VT.NOMS), "les thèmes ont changé : relancer extraire-versets.py"
NUMEROTES = {"1SA": "le premier livre de Samuel", "2SA": "le deuxième livre de Samuel", "1KI": "le premier livre des Rois",
             "2KI": "le deuxième livre des Rois", "1CH": "le premier livre des Chroniques", "2CH": "le deuxième livre des Chroniques",
             "1CO": "la première épître aux Corinthiens", "2CO": "la deuxième épître aux Corinthiens",
             "1TH": "la première épître aux Thessaloniciens", "2TH": "la deuxième épître aux Thessaloniciens",
             "1TI": "la première épître à Timothée", "2TI": "la deuxième épître à Timothée", "1PE": "la première épître de Pierre",
             "2PE": "la deuxième épître de Pierre", "1JO": "la première épître de Jean", "2JO": "la deuxième épître de Jean",
             "3JO": "la troisième épître de Jean"}
def le_livre(code):
    """« les Psaumes », « le livre d'Ésaïe », « la deuxième épître aux Corinthiens »."""
    if code in NUMEROTES: return NUMEROTES[code]
    t = LIVRE_DE_CODE[code]["titre"]
    if re.match(r"^(la |le |les |l')", t): return t
    return ("le livre d'" if t[:1] in "AEIOUYÉÈÊÂÎÔ" else "le livre de ") + t
def ancre(r):
    """« JOH 3:16 » → « jean-3-16 » : l'adresse d'un verset dans sa page."""
    return re.sub(r"[^a-z0-9]+", "-", ref_lisible(r).lower().translate(str.maketrans("àâäéèêëîïôöùûüç", "aaaeeeeiioouuuc"))).strip("-")
def phrase_compte(t, d):
    mot = t["compte"][0]
    sorte = t["compte"][2] if len(t["compte"]) > 2 else ("nom" if mot[:1].isupper() else ("expression" if " " in mot else "mot"))
    quoi = {"verbe": "le verbe « %s », sous toutes ses formes,", "nom": "le nom « %s »", "expression": "l'expression « %s »", "mot": "le mot « %s »"}[sorte] % mot
    if len(t["compte"]) > 3: quoi += ", %s," % t["compte"][3]
    s = "Dans la Louis Segond 1910, %s revient dans %s versets" % (quoi, nombre(d["compte"]))
    if "dont" in d: s += " (dont %s dans « %s »)" % (nombre(d["dont"]), t["dont"][0])
    s += ", répartis dans %d livres de la Bible ; " % d["livres"]
    la = "la" if sorte == "expression" else "le"
    if len(d["haut"]) == 1:
        s += "c'est dans %s qu'on %s lit le plus souvent (%s versets)." % (le_livre(d["haut"][0]), la, nombre(d["haut_n"]))
    else:
        s += "c'est dans %s et dans %s qu'on %s lit le plus souvent (%s versets chacun)." % (le_livre(d["haut"][0]), le_livre(d["haut"][1]), la, nombre(d["haut_n"]))
    return s.replace(",, ", ", ").replace(",,", ",")
def passage_theme(r):
    """Le passage cité en entier, sous sa référence, avec son ancre."""
    return passage(r).replace('<figure class="verset">', '<figure class="verset" id="%s">' % ancre(r), 1)
def lien_theme(t, r):
    return '<li><a href="%s%s/"><b>%s</b><span>%s</span></a></li>' % (r, t["slug"], e(VT.NOMS[t["slug"]]), e("%d passages · %s" % (len(t["refs"]), ref_lisible(t["refs"][0]))))

for t in VT.THEMES:
    chemin = "versets-bibliques/%s/" % t["slug"]
    d = QTH[t["slug"]]
    n = len(t["refs"])
    ancres = [ancre(r) for r in t["refs"]]
    assert len(set(ancres)) == n, (t["slug"], ancres)
    corps = "".join("<p>%s</p>\n" % e(x) for x in t["intro"])
    corps += '<h2>%s</h2>\n' % e("Les %d passages" % n) + "".join(passage_theme(r) for r in t["refs"])
    if t.get("compte"):
        corps += '<h2>%s</h2>\n<p>%s</p>\n' % (e("« %s » dans la Bible" % t["compte"][0]), e(phrase_compte(t, d)))
    if t.get("quiz_q"):
        # Les trois questions choisies à la main (versets_themes.py, quiz_q) : chacune une seule fois dans la banque.
        sp = lambda x: re.sub(r"[  ]", " ", x)
        trois = []
        for c in t["quiz_q"]:
            m = [q for q in QUESTIONS if sp(c) in sp(q["q"])]
            assert len(m) == 1, (t["slug"], c, len(m))
            trois.append(m[0]); QDEJA[m[0]["q"]] = QDEJA.get(m[0]["q"], 0) + 1
        assert len({q["q"] for q in trois}) == 3, t["slug"]
        trois.sort(key=lambda q: [k for k, lab, pts in NIVEAUX].index(q["tier"]))
    else:
        sans = [q["q"] for q in QUESTIONS if any(x in q["q"] or x in q["correct"] for x in t.get("quiz_sans", []))]
        trois = trois_questions({"slug": chemin, "mots": t["quiz"], "livre": None, "sans": sans})
    corps += ('<h2>%s</h2>\n' % e("Teste-toi")
              + '<p class="consigne">%s</p>\n' % e("Trois questions du jeu Yada sur le sujet. Touche une proposition pour répondre : la bonne réponse s'allume, avec son explication.")
              + "".join(question_html(q, k + 1) for k, q in enumerate(trois)) + SCORE)
    corps += appel("Joue à Yada, le quiz biblique", "%s questions sur les 66 livres, un Parcours, des parties entre amis. Gratuit, sans compte." % nombre(TOTAL), "Jouer à Yada", "../../")
    corps += '<h2>%s</h2>\n<ul class="q-liste">%s</ul>\n' % (e("D'autres versets bibliques"), "".join(lien_theme(VTH[v], "../") for v in t["voisins"]))
    for qt in [x for x in QT.THEMES if t["slug"] in x["versets"] and not x.get("max")][:2]:
        corps += '<p class="vers-quiz"><a href="../../quiz/%s/">%s</a></p>\n' % (qt["slug"], e("Joue au %s →" % (qt["titre"][0].lower() + qt["titre"][1:])))
    corps += '<p class="vers-quiz"><a href="../">%s</a></p>\n' % e("Tous les versets bibliques par thème →")
    corps += '<p class="vers-quiz"><a href="../../questions/">%s</a></p>\n' % e("Les questions sur la Bible, et leurs réponses →")
    titre = titre_court(["%s (Louis Segond 1910) | Yada" % t["titre"], "%s | Yada" % t["titre"], t["titre"]])
    refs_desc = [ref_lisible(r) for r in t["refs"]]
    base_d = "Les %s, cités en entier avec leur référence (Louis Segond 1910) : " % (t["titre"][0].lower() + t["titre"][1:])
    desc = None
    for k in range(len(refs_desc), 0, -1):
        cand = base_d + ", ".join(refs_desc[:k]) + ("…" if k < len(refs_desc) else ".")
        if len(typo(cand)) <= DESC_MAX: desc = cand; break
    assert desc and len(typo(desc)) >= 100, (t["slug"], desc)
    chiffres = '<ul class="chiffres"><li>%d <span>passages</span></li>' % n
    if t.get("compte"): chiffres += '<li>%s <span>%s</span></li>' % (nombre(d["compte"]), e("versets avec « %s »" % t["compte"][0]))
    chiffres += '<li>%d <span>versets cités</span></li></ul>' % sum(len(cles(r)) for r in t["refs"])
    page(chemin, titre, desc, corps, rubrique="versets-bibliques/", script_quiz=True, priorite="0.7",
         bandeau=("Versets bibliques", t["titre"], "%d passages %s, cités en entier dans la Louis Segond 1910, chacun avec sa référence." % (n, t["sur"]),
                  chiffres + '<div class="actions"><a class="jouer grand" href="../../">Jouer à Yada</a><a class="bouton-clair" href="../">Tous les thèmes</a></div>'),
         miettes=[("", "Yada"), ("versets-bibliques/", "Versets bibliques"), (chemin, VT.NOMS[t["slug"]])])

nb_passages = sum(len(t["refs"]) for t in VT.THEMES)
nb_vth = len({k for t in VT.THEMES for r in t["refs"] for k, v in cles(r)})
corps = '<ul class="niveaux" aria-label="Groupes">%s</ul>\n' % "".join(
    '<li><a href="#%s">%s · %d</a></li>' % (re.sub(r"[^a-z]+", "-", g.lower().translate(str.maketrans("àâéèêîôû'", "aaeeeiou-"))).strip("-"), e(g), len(l)) for g, l in VT.GROUPES)
for g, l in VT.GROUPES:
    gid = re.sub(r"[^a-z]+", "-", g.lower().translate(str.maketrans("àâéèêîôû'", "aaeeeiou-"))).strip("-")
    corps += '<h2 id="%s">%s <span class="note">(%d)</span></h2>\n<ul class="livres">%s</ul>\n' % (gid, e(g), len(l), "".join(lien_theme(VTH[x], "") for x in l))
corps += ('<div class="carte" id="methode"><h2>%s</h2>' % e("Comment ces pages sont faites")
          + "<p>%s</p>" % e("Chaque passage est extrait par programme du texte de la Louis Segond 1910 publié par eBible.org, jamais recopié de mémoire, et chacun a été relu pour vérifier qu'il parle bien de son thème. Les nombres (combien de versets de la Bible contiennent tel mot) sont comptés dans ce même texte.")
          + "<p>%s</p>" % e("La numérotation est celle des Bibles Segond : dans les Psaumes, le titre compte comme premier verset. Une autre traduction peut donc numéroter un psaume un verset plus haut.")
          + '<p>%s <a href="../contact/">%s</a></p></div>\n' % (e("Un thème manque, ou un verset te semble mal choisi ?"), e("Écris-nous.")))
corps += appel("Les versets, puis le jeu", "%s questions dans Yada, le quiz biblique : un Parcours, des jeux, des parties entre amis. Gratuit, sans compte." % nombre(TOTAL), "Jouer à Yada", "../")
page("versets-bibliques/", "Versets bibliques par thème (Louis Segond 1910) | Yada",
     desc_courte("Versets bibliques sur l'amour, la paix, l'encouragement, pour un mariage, une naissance ou un deuil : %d thèmes, %s passages cités en entier (Louis Segond 1910)." % (len(VT.THEMES), nombre(nb_passages))),
     corps, rubrique="versets-bibliques/", priorite="0.8",
     bandeau=("La Bible par thème", "Versets bibliques par thème",
              "Pour un mariage, un deuil, une naissance, un moment difficile ou pour tous les jours : les versets de la Bible rangés par thème, chacun cité en entier avec sa référence.",
              '<ul class="chiffres"><li>%d <span>thèmes</span></li><li>%s <span>passages</span></li><li>%s <span>versets cités</span></li></ul>' % (len(VT.THEMES), nombre(nb_passages), nombre(nb_vth))
              + '<div class="actions"><a class="jouer grand" href="../">Jouer à Yada</a><a class="bouton-clair" href="#methode">Comment c\'est fait</a></div>'),
     miettes=[("", "Yada"), ("versets-bibliques/", "Versets bibliques")])

# ---------------------------------------------------------------- (v389) LES QUIZ BIBLIQUES PAR THÈME
# « Quiz biblique sur Moïse », « quiz biblique de Noël », « quiz biblique pour enfants »,
# « quiz biblique facile » : ce qu'on tape pour trouver un quiz sur un sujet. Une page par
# thème (quiz_themes.py), faite des questions DU JEU, les mêmes que sur les pages des
# livres, jouables dans la page, de la plus facile à la plus difficile ; le nom compté dans
# la Louis Segond 1910 quand c'est un nom ; les versets du thème, les autres quiz du groupe.
QQC = QV.get("quiz", {})
GROUPE_DE = {x: g for g, l in QT.GROUPES for x in l}
for t in QT.THEMES:
    chemin = "quiz/%s/" % t["slug"]
    qs = QQ[t["slug"]]
    n = len(qs)
    niv = {k: sum(1 for q in qs if q["tier"] == k) for k, lab, pts in NIVEAUX}
    nav, corps_q = bloc_questions(qs)
    corps = "".join("<p>%s</p>\n" % e(x) for x in t["intro"])
    corps += "<p>%s</p>\n" % e(("Les %s questions de ce quiz sont celles du jeu Yada : chacune a sa réponse, son explication et sa référence, et se joue dans la page." % nombre(n))
                                 if not t.get("max") else
                                 ("Ces %s questions sont prises parmi celles du jeu Yada : chacune a sa réponse, son explication et sa référence, et se joue dans la page. Le jeu en a bien d'autres." % nombre(n)))
    corps += nav + COMMENT + corps_q + SCORE
    if t.get("compte") and t["slug"] in QQC:
        d = QQC[t["slug"]]
        corps += '<h2>%s</h2>\n<p>%s</p>\n' % (e("« %s » dans la Bible" % t["compte"][0]), e(phrase_compte(t, d)))
    corps += appel("Joue à ce quiz dans Yada", "Avec un chrono, des points, ta série et tes erreurs à revoir. Gratuit, sans compte.", "Jouer à Yada", "../../")
    corps += '<h2>%s</h2>\n<ul class="q-liste">%s</ul>\n' % (e("Des versets sur le même sujet"), "".join(lien_theme(VTH[v], "../../versets-bibliques/") for v in t["versets"]))
    autres = [x for x in dict(QT.GROUPES)[GROUPE_DE[t["slug"]]] if x != t["slug"]][:6]
    corps += '<h2 class="voisins-titre">%s</h2>\n<ul class="livres">%s</ul>\n' % (e("D'autres quiz"), "".join(lien_quiz(QZ[x], "../") for x in autres))
    corps += '<p class="vers-quiz"><a href="../">%s</a></p>\n' % e("Tous les quiz bibliques par thème →")
    corps += '<p class="vers-quiz"><a href="../../quiz-biblique/">%s</a></p>\n' % e("Le quiz biblique, livre par livre →")
    titre = titre_court(["%s : %s questions et réponses | Yada" % (t["titre"], nombre(n)), "%s : %s questions | Yada" % (t["titre"], nombre(n)), "%s | Yada" % t["titre"], t["titre"]])
    desc = desc_courte("%s questions de quiz biblique %s, avec la réponse, l'explication et la référence de chacune. %s" % (nombre(n), t["sur"], t["intro"][0]))
    chiffres = ('<ul class="chiffres"><li>%s <span>questions</span></li>' % nombre(n)
                + "".join('<li>%d <span>%s</span></li>' % (niv[k], e(lab.lower())) for k, lab, pts in NIVEAUX if niv[k]) + "</ul>")
    ld_quiz = {"@context": "https://schema.org", "@type": "Quiz", "name": t["titre"], "url": SITE + chemin,
               "inLanguage": "fr", "isAccessibleForFree": True, "educationalUse": "Quiz biblique",
               "about": {"@type": "Thing", "name": t["nom"]},
               "isPartOf": {"@type": "WebSite", "name": "Yada", "url": SITE},
               "hasPart": [{"@type": "Question", "eduQuestionType": "Multiple choice", "position": i + 1, "text": q["q"],
                            "suggestedAnswer": [{"@type": "Answer", "text": o} for o in q["options"] if o != q["correct"]],
                            "acceptedAnswer": {"@type": "Answer", "text": q["correct"], "answerExplanation": {"@type": "Comment", "text": q["fact"]}}}
                           for i, q in enumerate(qs)]}
    page(chemin, titre, desc, corps, rubrique="quiz-biblique/", script_quiz=True, priorite="0.7", jsonld=[ld_quiz],
         bandeau=("Quiz biblique · " + GROUPE_DE[t["slug"]], t["titre"], "%s questions %s, de la plus facile à la plus difficile, chacune avec sa réponse expliquée." % (nombre(n), t["sur"]), chiffres),
         miettes=[("", "Yada"), ("quiz/", "Quiz par thème"), (chemin, t["nom"])])

corps = '<ul class="niveaux" aria-label="Groupes">%s</ul>\n' % "".join(
    '<li><a href="#%s">%s · %d</a></li>' % (re.sub(r"[^a-z]+", "-", g.lower().translate(str.maketrans("àâéèêîôû'", "aaeeeiou-"))).strip("-"), e(g), len(l)) for g, l in QT.GROUPES)
for g, l in QT.GROUPES:
    gid = re.sub(r"[^a-z]+", "-", g.lower().translate(str.maketrans("àâéèêîôû'", "aaeeeiou-"))).strip("-")
    corps += '<h2 id="%s">%s <span class="note">(%d)</span></h2>\n<ul class="livres">%s</ul>\n' % (gid, e(g), len(l), "".join(lien_quiz(QZ[x], "") for x in l))
corps += ('<div class="carte" id="methode"><h2>%s</h2>' % e("Comment ces quiz sont faits")
          + "<p>%s</p>" % e("Ce sont les questions du jeu Yada, les mêmes que sur les pages des livres : chacune a quatre propositions, une seule juste, son niveau, son explication et sa référence. Une question est rangée sous un thème par ce qu'elle demande ou par sa réponse, jamais par une de ses mauvaises propositions ; chaque thème a été relu, question par question.")
          + "<p>%s</p>" % e("Les quiz par niveau, par testament et pour les enfants en prennent un nombre fixe, réparties entre les livres de la Bible.")
          + '<p>%s <a href="../contact/">%s</a></p></div>\n' % (e("Un thème manque, ou une question te semble mal rangée ?"), e("Écris-nous.")))
corps += appel("Toutes les questions, dans le jeu", "%s questions dans Yada, le quiz biblique : un Parcours, des jeux, des parties entre amis. Gratuit, sans compte." % nombre(TOTAL), "Jouer à Yada", "../")
page("quiz/", "Quiz bibliques par thème, avec réponses | Yada",
     desc_courte("Quiz biblique sur Jésus, Moïse, David, Noël, Pâques, les miracles, les paraboles, pour enfants, facile ou difficile : %d quiz, avec réponses et explications." % len(QT.THEMES)),
     corps, rubrique="quiz-biblique/", priorite="0.8",
     bandeau=("Le quiz biblique", "Quiz bibliques par thème",
              "Un personnage, une fête, un grand thème de la Bible, un niveau : choisis ton quiz. Chaque réponse est expliquée, avec sa référence.",
              '<ul class="chiffres"><li>%d <span>quiz</span></li><li>%s <span>questions</span></li></ul>' % (len(QT.THEMES), nombre(TOTAL))
              + '<div class="actions"><a class="jouer grand" href="../">Jouer à Yada</a><a class="bouton-clair" href="../quiz-biblique/">Quiz par livre</a></div>'),
     miettes=[("", "Yada"), ("quiz/", "Quiz par thème")])

# ---------------------------------------------------------------- (v390) LE QUIZ BIBLIQUE EN ANGLAIS ET EN ESPAGNOL
# Le jeu se joue en français, en anglais et en espagnol ; le site n'était qu'en français : pour un
# lecteur anglophone ou hispanophone, Yada n'existait pas. Le quiz par livre est maintenant aussi
# en anglais (en/bible-quiz/) et en espagnol (es/quiz-biblico/) : le sommaire et les 66 livres,
# faits des mêmes questions, traduites dans le jeu (King James Version en anglais, Reina-Valera
# 1909 en espagnol, pour les citations), dans le même ordre, mêlées de la même façon. Pas de
# résumés de livres (écrits en français) : les nombres, les questions et leurs explications.
# Le bouton « Play » ouvre le jeu dans la langue de la page (?lang=en).
L10N = {
 "en": dict(dossier="en/bible-quiz/", locale="en_US", html="en", jouer="Play", jouer_jeu="Play Yada", menu="Bible quiz",
    niveaux={"facile": "Easy", "moyen": "Medium", "difficile": "Hard"},
    titres_niv={"facile": "Easy questions", "moyen": "Medium questions", "difficile": "Hard questions"},
    question="Question %d", voir="See the answer", reponse="Answer: ", savais="Did you know?",
    consigne="Tap an option to answer: the right answer lights up, with its explanation and its Bible reference. These are the questions of the Yada game, where you play them against the clock, with points and a streak.",
    score="Your score on this page: <b>0 / 0</b>",
    appel=("Play this quiz in Yada", "With a timer, points, your streak and your mistakes to review. Free, no account.", "Play Yada"),
    testaments={"at": "Old Testament", "nt": "New Testament"},
    sections={"pentateuque": "The Pentateuch", "historiques": "The historical books", "poetiques": "The poetry and wisdom books",
              "grands-prophetes": "The major prophets", "petits-prophetes": "The minor prophets", "evangiles": "The Gospels",
              "actes": "The Acts of the Apostles", "paul": "The letters of Paul", "generales": "The general letters", "apocalypse": "Revelation"},
    autres="Other quizzes in this section", avant="← Previous book", apres="Next book →",
    chap=("chapter", "chapters"), qs=("question", "questions"), livre_de="Book", sur_66="of 66",
    titre_livre=["%(b)s Bible Quiz: %(n)s Questions and Answers | Yada", "%(b)s Bible Quiz: %(n)s Questions | Yada", "%(b)s Bible Quiz | Yada"],
    h1_livre="%(b)s quiz", chapeau_livre="%(n)s questions on %(b)s, from easy to hard, each with its answer, its explanation and its Bible reference.",
    desc_livre="%(n)s Bible quiz questions on %(b)s, from easy to hard, with the answer, the explanation and the Bible reference for each one. Free, no sign-up.",
    phrase_livre="%(b)s is the %(o)s book of the Bible (%(t)s), part of %(s)s.", phrase_seul="%(b)s is the %(o)s book of the Bible (%(t)s).",
    titre_index="Bible Quiz: %(n)s Questions, Book by Book | Yada", h1_index="Bible quiz: %(n)s questions, book by book",
    chapeau_index="Choose a book of the Bible and answer its questions, from the easiest to the hardest. Every answer is explained, with its Bible reference.",
    desc_index="%(n)s Bible quiz questions on the 66 books of the Bible, from Genesis to Revelation, each with its answer, its explanation and its reference.",
    livres_mot="books", niveaux_mot="levels", comment="How it is made", sur_index="The Bible quiz",
    general=("General Bible knowledge", "A few questions that do not fit in a single book: the languages of the Bible, the number of its books, the gospels, the apostles."),
    methode=("How these questions are written",
             "These %(n)s questions are the questions of the Yada game. Each one offers four answers, only one of them right, and each has its level: easy, medium or hard.",
             "Every answer comes with an explanation, “Did you know?”, which gives the reference of the passage, so you can always check it in your Bible. In English, the Bible quotations are taken from the King James Version.",
             "On each page, tap an option to answer: the right answer lights up, with its explanation."),
    appel_index=("Play all these questions in Yada", "A path of 60 lessons, five games, games with friends. Free, no account.", "Play Yada"),
    pied_txt="The free Bible quiz: %(n)s questions on the 66 books of the Bible, to play on your own, with your family or with friends.",
    pied_site="The site", pied_contact="Contact", ecrire="Write to us", confid="Privacy", mentions="Legal notice",
    autres_langues=[("fr", "quiz-biblique/", "En français : le quiz biblique"), ("es", "es/quiz-biblico/", "En español: el quiz bíblico")],
    bas="© 2026 Yada · yadaquiz.app — The Bible quotations are taken from public-domain versions (the King James Version in English). Updated %(d)s.",
    fil="Breadcrumb", nav_site="The site", nav_mobile="The site (mobile)", niveaux_aria="Levels", voisins_aria="Neighbouring books"),
 "es": dict(dossier="es/quiz-biblico/", locale="es_ES", html="es", jouer="Jugar", jouer_jeu="Jugar a Yada", menu="Quiz bíblico",
    niveaux={"facile": "Fácil", "moyen": "Medio", "difficile": "Difícil"},
    titres_niv={"facile": "Preguntas fáciles", "moyen": "Preguntas de nivel medio", "difficile": "Preguntas difíciles"},
    question="Pregunta %d", voir="Ver la respuesta", reponse="Respuesta: ", savais="¿Sabías que…?",
    consigne="Toca una opción para responder: la respuesta correcta se ilumina, con su explicación y su referencia bíblica. Son las preguntas del juego Yada, donde las juegas contra el reloj, con puntos y una racha.",
    score="Tu puntuación en esta página: <b>0 / 0</b>",
    appel=("Juega a este quiz en Yada", "Con cronómetro, puntos, tu racha y tus errores para repasar. Gratis, sin cuenta.", "Jugar a Yada"),
    testaments={"at": "Antiguo Testamento", "nt": "Nuevo Testamento"},
    sections={"pentateuque": "El Pentateuco", "historiques": "Los libros históricos", "poetiques": "Los libros poéticos y sapienciales",
              "grands-prophetes": "Los profetas mayores", "petits-prophetes": "Los profetas menores", "evangiles": "Los Evangelios",
              "actes": "Los Hechos de los Apóstoles", "paul": "Las cartas de Pablo", "generales": "Las cartas generales", "apocalypse": "El Apocalipsis"},
    autres="Otros quiz de esta sección", avant="← Libro anterior", apres="Libro siguiente →",
    chap=("capítulo", "capítulos"), qs=("pregunta", "preguntas"), livre_de="Libro", sur_66="de 66",
    titre_livre=["Quiz bíblico de %(b)s: %(n)s preguntas y respuestas | Yada", "Quiz bíblico de %(b)s: %(n)s preguntas | Yada", "Quiz bíblico de %(b)s | Yada"],
    h1_livre="Quiz de %(b)s", chapeau_livre="%(n)s preguntas sobre %(b)s, de la más fácil a la más difícil, cada una con su respuesta, su explicación y su referencia bíblica.",
    desc_livre="%(n)s preguntas de quiz bíblico sobre %(b)s, de la más fácil a la más difícil, con la respuesta, la explicación y la referencia de cada una. Gratis.",
    phrase_livre="%(b)s es el libro número %(o)s de la Biblia (%(t)s). Sección: %(S)s.", phrase_seul="%(b)s es el libro número %(o)s de la Biblia (%(t)s).",
    titre_index="Quiz bíblico: %(n)s preguntas, libro por libro | Yada", h1_index="Quiz bíblico: %(n)s preguntas, libro por libro",
    chapeau_index="Elige un libro de la Biblia y responde a sus preguntas, de la más fácil a la más difícil. Cada respuesta se explica, con su referencia bíblica.",
    desc_index="%(n)s preguntas de quiz bíblico sobre los 66 libros de la Biblia, de Génesis a Apocalipsis, cada una con su respuesta, su explicación y su referencia.",
    livres_mot="libros", niveaux_mot="niveles", comment="Cómo está hecho", sur_index="El quiz bíblico",
    general=("Cultura bíblica general", "Algunas preguntas que no caben en un solo libro: las lenguas de la Biblia, el número de sus libros, los evangelios, los apóstoles."),
    methode=("Cómo se escriben estas preguntas",
             "Estas %(n)s preguntas son las del juego Yada. Cada una propone cuatro respuestas, una sola correcta, y cada una tiene su nivel: fácil, medio o difícil.",
             "Cada respuesta va seguida de una explicación, «¿Sabías que…?», que da la referencia del pasaje: siempre puedes comprobarlo en tu Biblia. En español, las citas bíblicas son de la Reina-Valera 1909.",
             "En cada página, toca una opción para responder: la respuesta correcta se ilumina, con su explicación."),
    appel_index=("Juega a todas estas preguntas en Yada", "Un recorrido de 60 lecciones, cinco juegos, partidas con amigos. Gratis, sin cuenta.", "Jugar a Yada"),
    pied_txt="El quiz bíblico gratuito: %(n)s preguntas sobre los 66 libros de la Biblia, para jugar solo, en familia o con amigos.",
    pied_site="El sitio", pied_contact="Contacto", ecrire="Escríbenos", confid="Privacidad", mentions="Aviso legal",
    autres_langues=[("fr", "quiz-biblique/", "En français : le quiz biblique"), ("en", "en/bible-quiz/", "In English: the Bible quiz")],
    bas="© 2026 Yada · yadaquiz.app — Las citas bíblicas proceden de versiones de dominio público (la Reina-Valera 1909 en español). Actualizado el %(d)s.",
    fil="Ruta de navegación", nav_site="El sitio", nav_mobile="El sitio (móvil)", niveaux_aria="Niveles", voisins_aria="Libros vecinos"),
}
# (v425) LES PAGES DU JEU DANS LES DEUX LANGUES : le guide, les questions fréquentes,
# « À propos » et « Contact », écrits à la main dans contenu/pages/en/ et es/ (des
# traductions fidèles des pages françaises, avec les mots du jeu dans sa langue).
# Chaque page dit ses deux autres langues (hreflang), et le menu les mène.
PAGES_L = {
 "fr": {"guide": "guide/", "a-propos": "a-propos/", "faq": "faq/", "contact": "contact/"},
 "en": {"guide": "en/guide/", "a-propos": "en/about/", "faq": "en/faq/", "contact": "en/contact/"},
 "es": {"guide": "es/guia/", "a-propos": "es/acerca-de/", "faq": "es/preguntas-frecuentes/", "contact": "es/contacto/"},
}
MENU_L = {"en": [("guide", "Guide"), ("faq", "FAQ"), ("a-propos", "About")],
          "es": [("guide", "Guía"), ("faq", "Preguntas frecuentes"), ("a-propos", "Acerca de")]}
def alternates_de(nom):
    return [(lg, PAGES_L[lg][nom]) for lg in ("fr", "en", "es")]
MOIS_L = {"en": ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
          "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]}
def date_l(iso, lg):
    a, m, j = (int(x) for x in iso.split("-"))
    return ("%s %d, %d" % (MOIS_L["en"][m - 1], j, a)) if lg == "en" else ("%d de %s de %d" % (j, MOIS_L["es"][m - 1], a))
def nombre_l(n, lg):
    return "{:,}".format(n) if lg == "en" else str(n)
def ordinal_l(n, lg):
    if lg == "es": return str(n)
    return "%d%s" % (n, "th" if 10 <= n % 100 <= 20 else {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th"))
def el(s):
    """Le texte, échappé, sans la typographie française (pas d'espace avant « ? » en anglais ni en espagnol)."""
    return html.escape(s, quote=False)

def page_l(lg, chemin, titre, description, corps, *, bandeau, miettes, alternates, jsonld=(), priorite="0.7", rubrique=None):
    """Une page du site en anglais ou en espagnol : le même gabarit que page(), dans sa langue."""
    T = L10N[lg]
    r = "../" * chemin.count("/")
    assert len(titre) <= TITRE_MAX and len(description) <= DESC_MAX, (chemin, len(titre), len(description))
    accueil = T["dossier"]
    # (v425) Le menu mène aussi au guide, aux questions fréquentes et à « À propos »,
    # dans la langue de la page. Sans rubrique dite, c'est le quiz (ses pages).
    rub = rubrique or accueil
    menu = '<a href="%s%s"%s>%s</a>' % (r, accueil, ' aria-current="page"' if rub == accueil else "", el(T["menu"])) + "".join(
        '<a href="%s%s"%s>%s</a>' % (r, PAGES_L[lg][nom], ' aria-current="page"' if rub == PAGES_L[lg][nom] else "", el(mot)) for nom, mot in MENU_L[lg])
    ld = list(jsonld) + [fil_json(miettes)]
    ld_html = "".join('<script type="application/ld+json">%s</script>\n' % json.dumps(x, ensure_ascii=False, separators=(",", ":")) for x in ld)
    sur, h1, chapeau, extra = bandeau
    haut = ('<section class="bandeau"><div class="bandeau-in">' + ('<p class="sur-titre">%s</p>' % el(sur) if sur else "")
            + "<h1>%s</h1>" % el(h1) + ('<p class="chapeau">%s</p>' % el(chapeau) if chapeau else "") + extra + "</div></section>\n")
    fil = ('<nav class="fil" aria-label="%s">' % attr(T["fil"]) + " › ".join(
        ('<a href="%s">%s</a>' % (r + c if c else "%s?lang=%s" % (r, lg), el(n)) if i < len(miettes) - 1 else '<span aria-current="page">%s</span>' % el(n))
        for i, (c, n) in enumerate(miettes)) + "</nav>\n") if len(miettes) > 1 else ""
    jouer = "%s?lang=%s" % (r, lg)
    langues = "".join('<li><a href="%s%s" hreflang="%s" lang="%s">%s</a></li>' % (r, c, l2, l2, e(t) if l2 == "fr" else el(t)) for l2, c, t in T["autres_langues"])
    pied = ('<footer class="pied"><div class="pied-in">'
            '<div><b>Yada</b><p>%s</p><a class="jouer" href="%s">%s</a></div>' % (el(T["pied_txt"] % {"n": nombre_l(TOTAL, lg)}), jouer, el(T["jouer_jeu"]))
            + '<div><b>%s</b><ul><li><a href="%s%s">%s</a></li>%s%s</ul></div>' % (el(T["pied_site"]), r, accueil, el(T["menu"]),
                "".join('<li><a href="%s%s">%s</a></li>' % (r, PAGES_L[lg][nom], el(mot)) for nom, mot in MENU_L[lg]), langues)
            + '<div><b>%s</b><ul><li><a href="%s%s">%s</a></li><li><a href="mailto:yadaquiz.app@gmail.com">yadaquiz.app@gmail.com</a></li><li><a href="%sconfidentialite#%s">%s</a></li><li><a href="%smentions-legales/">%s</a></li></ul></div>'
              % (el(T["pied_contact"]), r, PAGES_L[lg]["contact"], el(T["ecrire"]), r, lg, el(T["confid"]), r, el(T["mentions"]))
            + '<p class="bas">%s</p>' % el(T["bas"] % {"d": "@@MAJ@@"})
            + "</div></footer>")
    doc = """<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
{hote}<script>try{{if(self!==top&&top.location.host===location.host){{var h=document.documentElement;h.classList.add("dans-app")}}}}catch(e){{}}</script>
<title>{titre}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
{alt}<meta name="robots" content="index, follow, max-image-preview:large">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Yada">
<meta property="og:locale" content="{locale}">
<meta property="og:title" content="{titre}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{site}site/partage.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F6F1E8">
<link rel="icon" href="{r}icon-192.png">
<link rel="apple-touch-icon" href="{r}apple-touch-icon.png">
<link rel="stylesheet" href="{r}site/site.css">
<link rel="preload" href="{r}fonts/poppins-700-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{r}fonts/poppins-600-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{r}fonts/inter-latin.woff2" as="font" type="font/woff2" crossorigin>
{ld}</head>
<body>
<header class="entete"><div class="entete-in"><a class="marque" href="{jouer}"><img src="{r}icon-192.png" alt="" width="34" height="34">Yada</a><nav class="menu" aria-label="{nav_site}">{menu}</nav><a class="jouer" href="{jouer}">{jouer_mot}</a></div><nav class="menu-mobile" aria-label="{nav_mobile}">{menu}</nav><script>addEventListener("pageswap",function(e){{try{{var v=e.viewTransition,a=e.activation;if(!v||!a||!a.entry)return;var u=a.entry.url.split(/[?#]/)[0],r=new URL("{r}"||"./",location.href).href;if(u===r||u===r+"index.html")v.skipTransition()}}catch(x){{}}}});</script></header>
{haut}<main class="contenu">
{fil}{corps}
</main>
{pied}
<script src="{r}site/quiz.js" defer></script>
</body>
</html>
""".format(lang=T["html"], titre=attr(titre), desc=attr(description), url=SITE + chemin, site=SITE, r=r, ld=ld_html, menu=menu, haut=haut,
           fil=fil, corps=corps, pied=pied, hote=HOTE, alt=liens_langues(alternates), locale=T["locale"], jouer=jouer,
           jouer_mot=el(T["jouer"]), nav_site=attr(T["nav_site"]), nav_mobile=attr(T["nav_mobile"]))
    doc = habille(doc.replace("@@MAJ@@", el(date_l(date_page(chemin, doc), lg))))
    ecrire(chemin + "index.html", doc)
    PAGES.append((chemin, priorite))

def question_l(q, num, lg):
    """Une question dans sa langue, ses propositions mêlées EXACTEMENT comme sur la page française."""
    T = L10N[lg]
    opts_fr, b = melange(q)
    perm = [q["options"].index(o) for o in opts_fr]
    t = traduite(q, lg)
    opts = [t["options"][j] for j in perm]
    assert opts[b] == t["correct"], (lg, q["q"])
    lab, pts = NIV[q["tier"]]
    lis = "".join('<li><span class="l">%s</span><span>%s</span></li>' % ("ABCD"[i], el(o)) for i, o in enumerate(opts))
    return ('<article class="q" id="q-%s-%d" data-b="%d">'
            '<p class="q-tete"><span>%s</span><span>%s · %d pts</span></p>'
            '<h3>%s</h3><ol class="q-options">%s</ol>'
            '<details class="q-rep"><summary>%s</summary>'
            '<p class="bonne">%s<span>%s</span></p>'
            '<div class="savais"><span class="ico" aria-hidden="true">%s</span><div><p class="titre">%s</p><p>%s</p></div></div>'
            '</details></article>\n') % (q["tier"], q["i"], b, el(T["question"] % num), el(T["niveaux"][q["tier"]]), pts, el(t["q"]), lis,
                                         el(T["voir"]), el(T["reponse"]), el(t["correct"]), LIVRE_ICO, el(T["savais"]), el(t["fact"]))
def bloc_l(qs, lg, prefixe=""):
    T = L10N[lg]
    out, nav, num = [], [], 0
    for k, lab, pts in NIVEAUX:
        l = [q for q in qs if q["tier"] == k]
        if not l: continue
        nav.append('<li><a href="#%s%s">%s · %d</a></li>' % (prefixe, k, el(T["niveaux"][k]), len(l)))
        out.append('<h2 id="%s%s">%s <span class="note">(%d)</span></h2>\n' % (prefixe, k, el(T["titres_niv"][k]), len(l)))
        for q in l:
            num += 1
            out.append(question_l(q, num, lg))
    return '<ul class="niveaux" aria-label="%s">%s</ul>\n' % (attr(T["niveaux_aria"]), "".join(nav)), "".join(out)

for lg, T in L10N.items():
    racine = T["dossier"]
    def nom_l(l): return NOMS_L[lg][l["nom"]]
    for idx, l in enumerate(LIVRES):
        qs = PAR_LIVRE[l["nom"]]
        n = len(qs)
        sec = SECTIONS[l["section"]]
        chemin = "%s%s/" % (racine, slug_l(l, lg))
        b = nom_l(l)
        nav, corps_q = bloc_l(qs, lg)
        c = COMPTES[l["code"]]
        v = {"b": b, "n": nombre_l(n, lg), "o": ordinal_l(idx + 1, lg), "t": T["testaments"][sec["testament"]], "s": T["sections"][l["section"]][:1].lower() + T["sections"][l["section"]][1:], "S": T["sections"][l["section"]]}
        chiffres = ('<ul class="chiffres"><li>%s <span>%s</span></li><li>%d <span>%s</span></li><li><span>%s</span> %d <span>%s</span></li></ul>'
                    % (nombre_l(n, lg), el(T["qs"][n > 1]), c["chapitres"], el(T["chap"][c["chapitres"] > 1]), el(T["livre_de"]), idx + 1, el(T["sur_66"])))
        autres = [x for x in LIVRES if x["section"] == l["section"] and x["slug"] != l["slug"]]
        voisins = ('<h2 class="voisins-titre">%s</h2>\n<ul class="livres">%s</ul>\n' % (el(T["autres"]), "".join(
                   '<li><a href="../%s/"><b>%s</b><span>%s %s</span></a></li>' % (slug_l(x, lg), el(nom_l(x)), nombre_l(len(PAR_LIVRE[x["nom"]]), lg), el(T["qs"][1])) for x in autres))) if autres else ""
        avant = LIVRES[idx - 1] if idx > 0 else None
        apres = LIVRES[idx + 1] if idx < 65 else None
        suite = '<nav class="suite" aria-label="%s">' % attr(T["voisins_aria"])
        if avant: suite += '<a href="../%s/"><span>%s</span><b>%s</b></a>' % (slug_l(avant, lg), el(T["avant"]), el(nom_l(avant)))
        if apres: suite += '<a class="apres" href="../%s/"><span>%s</span><b>%s</b></a>' % (slug_l(apres, lg), el(T["apres"]), el(nom_l(apres)))
        suite += "</nav>\n"
        corps = (nav + '<p class="consigne">%s</p>\n' % el(T["consigne"]) + corps_q
                 + '<div class="score" hidden role="status" aria-live="polite">%s</div>\n' % T["score"]
                 + '<p class="note">%s</p>\n' % el((T["phrase_seul"] if l["section"] in ("actes", "apocalypse") else T["phrase_livre"]) % v)
                 + '<div class="appel"><p><b>%s</b>%s</p><a class="jouer grand" href="../../../?lang=%s">%s</a></div>\n' % (el(T["appel"][0]), el(T["appel"][1]), lg, el(T["appel"][2]))
                 + voisins + suite)
        titre = next(t % v for t in T["titre_livre"] if len(t % v) <= TITRE_MAX)
        ld_quiz = {"@context": "https://schema.org", "@type": "Quiz", "name": T["h1_livre"] % v, "url": SITE + chemin, "inLanguage": lg,
                   "isAccessibleForFree": True, "about": {"@type": "Thing", "name": b},
                   "isPartOf": {"@type": "WebSite", "name": "Yada", "url": SITE},
                   "hasPart": [{"@type": "Question", "eduQuestionType": "Multiple choice", "position": i + 1, "text": traduite(q, lg)["q"],
                                "suggestedAnswer": [{"@type": "Answer", "text": o} for o in traduite(q, lg)["options"] if o != traduite(q, lg)["correct"]],
                                "acceptedAnswer": {"@type": "Answer", "text": traduite(q, lg)["correct"], "answerExplanation": {"@type": "Comment", "text": traduite(q, lg)["fact"]}}}
                               for i, q in enumerate(qs)]}
        page_l(lg, chemin, titre, desc_courte(T["desc_livre"] % v), corps, priorite="0.7", jsonld=[ld_quiz],
               bandeau=("%s · %s" % (T["testaments"][sec["testament"]], T["sections"][l["section"]]), T["h1_livre"] % v, T["chapeau_livre"] % v, chiffres),
               miettes=[("", "Yada"), (racine, T["menu"]), (chemin, b)],
               alternates=[("fr", "quiz-biblique/%s/" % l["slug"]), ("en", "en/bible-quiz/%s/" % slug_l(l, "en")), ("es", "es/quiz-biblico/%s/" % slug_l(l, "es"))])
    # le sommaire
    v = {"n": nombre_l(TOTAL, lg)}
    corps = []
    for test in ("at", "nt"):
        nb_l = sum(1 for l in LIVRES if SECTIONS[l["section"]]["testament"] == test)
        nb_q = sum(len(PAR_LIVRE[l["nom"]]) for l in LIVRES if SECTIONS[l["section"]]["testament"] == test)
        corps.append('<h2 id="%s">%s <span class="note">(%d %s, %s %s)</span></h2>\n' % (test, el(T["testaments"][test]), nb_l, el(T["livres_mot"]), nombre_l(nb_q, lg), el(T["qs"][1])))
        for sid, s_ in SECTIONS.items():
            if s_["testament"] != test: continue
            ls = [l for l in LIVRES if l["section"] == sid]
            corps.append("<h3>%s</h3>\n" % el(T["sections"][sid]))
            corps.append('<ul class="livres">' + "".join('<li><a href="%s/"><b>%s</b><span>%s %s · %d %s</span></a></li>' % (
                slug_l(l, lg), el(NOMS_L[lg][l["nom"]]), nombre_l(len(PAR_LIVRE[l["nom"]]), lg), el(T["qs"][1]), COMPTES[l["code"]]["chapitres"],
                el(T["chap"][COMPTES[l["code"]]["chapitres"] > 1])) for l in ls) + "</ul>\n")
    m = T["methode"]
    corps.append('<div class="carte" id="methode"><h2>%s</h2><p>%s</p><p>%s</p><p>%s</p></div>\n' % (el(m[0]), el(m[1] % v), el(m[2]), el(m[3])))
    nav_g, corps_g = bloc_l(SANS_LIVRE, lg, "general-")
    corps.append('<h2 id="culture-generale">%s</h2>\n<p>%s</p>\n' % (el(T["general"][0]), el(T["general"][1])) + corps_g)
    corps.append('<div class="score" hidden role="status" aria-live="polite">%s</div>\n' % T["score"])
    corps.append('<div class="appel"><p><b>%s</b>%s</p><a class="jouer grand" href="../../?lang=%s">%s</a></div>\n' % (el(T["appel_index"][0]), el(T["appel_index"][1]), lg, el(T["appel_index"][2])))
    page_l(lg, racine, T["titre_index"] % v, desc_courte(T["desc_index"] % v), "".join(corps), priorite="0.9",
           bandeau=(T["sur_index"], T["h1_index"] % v, T["chapeau_index"],
                    '<ul class="chiffres"><li>%s <span>%s</span></li><li>66 <span>%s</span></li><li>3 <span>%s</span></li></ul>' % (nombre_l(TOTAL, lg), el(T["qs"][1]), el(T["livres_mot"]), el(T["niveaux_mot"]))
                    + '<div class="actions"><a class="jouer grand" href="../../?lang=%s">%s</a><a class="bouton-clair" href="#methode">%s</a></div>' % (lg, el(T["jouer_jeu"]), el(T["comment"]))),
           miettes=[("", "Yada"), (racine, T["menu"])],
           alternates=[("fr", "quiz-biblique/"), ("en", "en/bible-quiz/"), ("es", "es/quiz-biblico/")])

# ---------------------------------------------------------------- les pages écrites à la main
def entete(fragment):
    m = re.match(r"\s*<!--(\{.*?\})-->\s*", fragment, re.S)
    return json.loads(m.group(1)), fragment[m.end():]

LEGALES = ("mentions-legales", "contact")   # (v380) chacune sa page
for nom in ("guide", "a-propos", "nouveautes") + LEGALES:
    meta, corps = entete(lire(os.path.join(ICI, "pages", nom + ".html")))
    corps = typo_html(corps.replace("1 796", nombre(TOTAL)))
    ch = meta["chemin"]
    legale = nom in LEGALES
    page(ch, meta["titre"], meta["description"], corps, rubrique=ch if not legale else None,
         priorite="0.8" if nom == "guide" else ("0.3" if legale else "0.6"),
         bandeau=(meta.get("sur_titre"), meta["h1"], meta.get("chapeau"), '<div class="actions"><a class="jouer grand" href="../">Jouer à Yada</a></div>' if nom not in ("nouveautes",) + LEGALES else ""),
         miettes=[("", "Yada"), (ch, meta["titre_court"])], alternates=alternates_de(nom) if nom in PAGES_L["fr"] else ())

# (v380) LA PAGE INTROUVABLE. Une adresse qui n'existe pas montrait la page
# d'erreur de l'hébergeur, sans un lien : elle ramène maintenant au jeu et au
# site. Jamais indexée ; ses liens sont absolus (elle peut
# être servie à n'importe quelle profondeur).
page("404/", "Page introuvable | Yada", "Cette page n'existe pas, ou plus. Retrouve le quiz biblique Yada, ses quiz par livre, son guide et ses questions fréquentes.",
     '<p>%s</p>\n<ul class="liste-liens"><li><a href="%s">%s</a></li><li><a href="%squiz-biblique/">%s</a></li><li><a href="%squestions/">%s</a></li><li><a href="%sguide/">%s</a></li><li><a href="%sfaq/">%s</a></li></ul>\n'
     % (e("L'adresse demandée ne mène à aucune page de Yada. Voici par où reprendre :"), SITE, e("Jouer à Yada"), SITE, e("Les quiz bibliques, livre par livre"), SITE, e("Les questions sur la Bible"), SITE, e("Le guide du jeu"), SITE, e("Les questions fréquentes")),
     bandeau=("Erreur 404", "Page introuvable", None, ""), index=False, fichier="404.html", racine=SITE)

faq = json.loads(lire(os.path.join(ICI, "pages", "faq.json")))
items = []
ld_q = []
for qu, rep in faq["questions"]:
    rep = rep.replace("1 796", nombre(TOTAL))
    items.append("<details><summary>%s</summary><div>%s</div></details>\n" % (e(qu), typo_html(rep)))
    ld_q.append({"@type": "Question", "name": typo(qu), "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", " ", typo(rep)).replace("  ", " ").strip()}})
page(faq["chemin"], faq["titre"], faq["description"], '<div class="faq">' + "".join(items) + "</div>\n"
     + appel("Le plus simple, c'est d'essayer", "Une partie dure quelques minutes. Pas de compte, rien à installer.", "Jouer à Yada", "../"),
     rubrique=faq["chemin"], priorite="0.6",
     bandeau=(faq["sur_titre"], faq["h1"], faq["chapeau"], ""),
     miettes=[("", "Yada"), (faq["chemin"], faq["titre_court"])], alternates=alternates_de("faq"),
     jsonld=[{"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": ld_q}])

# (v425) LES MÊMES PAGES EN ANGLAIS ET EN ESPAGNOL (voir PAGES_L).
JOUER_L = {"en": "Play Yada", "es": "Jugar a Yada"}
APPEL_FAQ = {"en": ("The simplest way is to try it", "A game takes a few minutes. No account, nothing to install.", "Play Yada"),
             "es": ("Lo más sencillo es probarlo", "Una partida dura unos minutos. Sin cuenta, nada que instalar.", "Jugar a Yada")}
for lg in ("en", "es"):
    nb = nombre_l(TOTAL, lg)
    for nom in ("guide", "a-propos", "contact"):
        meta, corps = entete(lire(os.path.join(ICI, "pages", lg, nom + ".html")))
        assert meta["chemin"] == PAGES_L[lg][nom], (lg, nom)
        corps = corps.replace("1,796", nb).replace("1796", nb)
        ch = meta["chemin"]
        page_l(lg, ch, meta["titre"], meta["description"], corps, rubrique=ch if nom != "contact" else None,
               priorite="0.8" if nom == "guide" else ("0.3" if nom == "contact" else "0.6"),
               bandeau=(meta.get("sur_titre"), meta["h1"], meta.get("chapeau"),
                        '<div class="actions"><a class="jouer grand" href="../../?lang=%s">%s</a></div>' % (lg, el(JOUER_L[lg])) if nom != "contact" else ""),
               miettes=[("", "Yada"), (ch, meta["titre_court"])], alternates=alternates_de(nom))
    fq = json.loads(lire(os.path.join(ICI, "pages", lg, "faq.json")))
    assert fq["chemin"] == PAGES_L[lg]["faq"], lg
    items, ld_l = [], []
    for qu, rep_ in fq["questions"]:
        rep_ = rep_.replace("1,796", nb).replace("1796", nb)
        items.append("<details><summary>%s</summary><div>%s</div></details>\n" % (el(qu), rep_))
        ld_l.append({"@type": "Question", "name": qu, "acceptedAnswer": {"@type": "Answer", "text": re.sub(r"<[^>]+>", " ", rep_).replace("  ", " ").strip()}})
    a = APPEL_FAQ[lg]
    page_l(lg, fq["chemin"], fq["titre"], fq["description"], '<div class="faq">' + "".join(items) + "</div>\n"
           + '<div class="appel"><p><b>%s</b>%s</p><a class="jouer grand" href="../../?lang=%s">%s</a></div>\n' % (el(a[0]), el(a[1]), lg, el(a[2])),
           rubrique=fq["chemin"], priorite="0.6", bandeau=(fq["sur_titre"], fq["h1"], fq["chapeau"], ""),
           miettes=[("", "Yada"), (fq["chemin"], fq["titre_court"])], alternates=alternates_de("faq"),
           jsonld=[{"@context": "https://schema.org", "@type": "FAQPage", "inLanguage": lg, "mainEntity": ld_l}])

# ---------------------------------------------------------------- les fichiers communs
os.makedirs(os.path.join(DEPOT, "site"), exist_ok=True)
ecrire("site/site.css", "/* Généré par contenu/genere.py — modifier contenu/site/*.css */\n"
       + lire(os.path.join(ICI, "site", "polices.css")) + "\n" + lire(os.path.join(ICI, "site", "base.css")))
ecrire("site/quiz.js", lire(os.path.join(ICI, "site", "quiz.js")))

# (v386) LLMS.TXT : le site résumé pour les moteurs qui répondent par une IA (le format de
# llmstxt.org : un titre, une phrase, puis des listes de liens commentés). Il ne remplace rien
# — Google ne le lit pas —, il donne aux autres une porte d'entrée exacte : ce qu'est Yada, et
# où se trouvent les réponses.
L = ["# Yada, le quiz biblique gratuit", "",
     "> %s" % typo("Yada est un quiz biblique gratuit, en français, en anglais et en espagnol : %s questions sur les 66 livres de la Bible, un Parcours de la Genèse à l'Apocalypse, cinq jeux, des parties entre amis ou en ligne. Il se joue dans le navigateur ou s'installe comme une application, sans compte. Sur ce site, les citations bibliques sont celles de la Louis Segond 1910." % nombre(TOTAL)).replace(NB, " "), "",
     "## Jouer", "", "- [Yada](%s) : le jeu, pour jouer tout de suite." % SITE, "",
     "## Questions sur la Bible", ""]
for x in QB.QUESTIONS:
    L.append("- [%s](%squestions/%s/) : %s" % (x["q"], SITE, x["slug"], remplir(x, x["court"])))
L += ["", "## Versets bibliques par thème", "",
      "- [Versets bibliques par thème](%sversets-bibliques/) : %d thèmes, chaque passage cité en entier (Louis Segond 1910)." % (SITE, len(VT.THEMES))]
for t in VT.THEMES:
    L.append("- [%s](%sversets-bibliques/%s/) : %d passages, dont %s." % (t["titre"], SITE, t["slug"], len(t["refs"]), ref_lisible(t["refs"][0])))
L += ["", "## Quiz bibliques par thème", "",
      "- [Quiz bibliques par thème](%squiz/) : %d quiz, par personnage, par fête, par grand thème ou par niveau." % (SITE, len(QT.THEMES))]
for t in QT.THEMES:
    L.append("- [%s](%squiz/%s/) : %d questions, avec la réponse et l'explication de chacune." % (t["titre"], SITE, t["slug"], len(QQ[t["slug"]])))
L += ["", "## Le quiz biblique, livre par livre", "", "- [Les 66 quiz bibliques](%squiz-biblique/) : %s questions, avec la réponse, l'explication et la référence de chacune." % (SITE, nombre(TOTAL).replace(NB, " "))]
for l in LIVRES:
    L.append("- [Quiz %s](%squiz-biblique/%s/) : %d questions." % (l["sur"], SITE, l["slug"], len(PAR_LIVRE[l["nom"]])))
L += ["", "## In English", "", "- [Bible quiz, book by book](%sen/bible-quiz/): %s questions on the 66 books of the Bible, with answers and explanations (King James Version)." % (SITE, "{:,}".format(TOTAL)),
      # (v426) le guide, les questions fréquentes et l'À propos existent aussi dans ces deux langues
      "- [How to play Yada](%sen/guide/): every mode, the Path, the games." % SITE,
      "- [Frequently asked questions](%sen/faq/)" % SITE,
      "- [About](%sen/about/): who makes Yada, how the questions are written." % SITE,
      "", "## En español", "", "- [Quiz bíblico, libro por libro](%ses/quiz-biblico/): %d preguntas sobre los 66 libros de la Biblia, con respuestas y explicaciones (Reina-Valera 1909)." % (SITE, TOTAL),
      "- [Cómo jugar a Yada](%ses/guia/): cada modo, el Camino, los juegos." % SITE,
      "- [Preguntas frecuentes](%ses/preguntas-frecuentes/)" % SITE,
      "- [Acerca de](%ses/acerca-de/): quién hace Yada, cómo se escriben las preguntas." % SITE]
L += ["", "## Le jeu", "", "- [Guide du jeu](%sguide/) : chaque mode, le Parcours, les jeux." % SITE,
      "- [Questions fréquentes](%sfaq/)" % SITE, "- [Nouveautés](%snouveautes/) : le journal des versions." % SITE,
      "- [À propos](%sa-propos/) : qui fait Yada, comment les questions sont écrites." % SITE, ""]
ecrire("llms.txt", "\n".join(L).replace(NB, " ") + "\n")

urls = [("", "1.0")] + PAGES + [("confidentialite", "0.3")]
plan = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
date_page("confidentialite", lire(os.path.join(DEPOT, "confidentialite.html")))
for ch, prio in urls:
    plan.append("  <url><loc>%s%s</loc><lastmod>%s</lastmod><priority>%s</priority></url>" % (SITE, ch, DATES_NEUVES[ch]["date"] if ch in DATES_NEUVES else DATE, prio))
plan.append("</urlset>")
ecrire("sitemap.xml", "\n".join(plan) + "\n")
# (v380) Les dossiers de travail (bancs, SQL, sources du site, scripts des
# Bibles) ne sont pas des pages : fermés aux robots. Tout ce que les pages
# chargent (img/, fonts/, site/, questions-*.js) reste ouvert. L'ancienne page
# d'essai reste ouverte, elle : Google doit pouvoir y lire qu'elle renvoie au
# jeu et ne s'indexe pas, pour l'oublier.
ecrire("robots.txt", "# Yada — yadaquiz.app\nUser-agent: *\nAllow: /\n"
       + "".join("Disallow: /%s/\n" % d for d in ("banc-essai", "comptes", "groupes", "erreurs", "contenu", "bibles", "notifications"))
       + "\nSitemap: %ssitemap.xml\n" % SITE)
# Une page par ligne : un changement se lit d'un coup d'œil dans l'historique.
io.open(DATES_F, "w", encoding="utf-8", newline="\n").write("{\n" + ",\n".join(
    "%s: %s" % (json.dumps(k, ensure_ascii=False), json.dumps(DATES_NEUVES[k], ensure_ascii=False, sort_keys=True)) for k in sorted(DATES_NEUVES)) + "\n}\n")
print("pages :", len(PAGES), "· questions :", TOTAL, "· sans livre :", len(SANS_LIVRE), "· plan :", len(urls), "adresses")
