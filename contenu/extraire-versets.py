#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""(v386) LES VERSETS DES QUESTIONS SUR LA BIBLE, lus dans le texte.

Usage : python3 contenu/extraire-versets.py <fraLSG_vpl.txt>
(le texte « VPL » de la Louis Segond 1910 publié par eBible.org :
https://ebible.org/Scriptures/fraLSG_vpl.zip, une ligne par verset,
« GEN 9:29 Tous les jours de Noé… »).

Écrit contenu/questions-versets.json, que lit genere.py :
  - le texte de chaque verset que citent les pages (contenu/questions_bible.py,
    et depuis la v388 les versets par thème, contenu/versets_themes.py) ;
  - la Bible en chiffres, COMPTÉE dans ce texte : versets, chapitres et mots
    de chaque livre, le chapitre du milieu, les plus longs et les plus courts ;
  - la vérification de chaque citation : tout ce qui est écrit entre « » dans
    une page (réponses, explications) doit se lire mot pour mot dans ce texte,
    sauf les quelques expressions qui ne sont pas des citations (EXPRESSIONS).
Le programme s'arrête si une page affirme ce que le texte ne dit pas : le
plus long livre, le plus court chapitre, le plus court verset, etc.

Les mots se comptent comme le fait un traitement de texte : un mot est ce qui
est séparé par des espaces (« l'Éternel » est un mot). D'où « environ » sur
les pages : une autre façon de compter donne d'autres nombres."""
import io, os, re, sys, json, unicodedata

ICI = os.path.dirname(os.path.abspath(__file__))
SOURCE = sys.argv[1]
sys.dont_write_bytecode = True       # rien à ranger dans contenu/ (__pycache__)
sys.path.insert(0, ICI)
import questions_bible as QB
import versets_themes as VT
import quiz_themes as QT

# ------------------------------------------------------------ le texte
V, ORDRE = {}, []
for ligne in io.open(SOURCE, encoding="utf-8"):
    m = re.match(r"^([0-9A-Z]{3}) (\d+):(\d+) (.*)$", ligne.rstrip("\n"))
    if not m: continue
    k = (m.group(1), int(m.group(2)), int(m.group(3)))
    assert k not in V, k
    V[k] = m.group(4).strip()
    ORDRE.append(k)
POS = {k: i for i, k in enumerate(ORDRE)}

def propre(t):
    """L'apostrophe droite, comme partout sur le site."""
    return t.replace("’", "'").replace("‘", "'")

def ref_cles(r):
    """« GEN 9:28-29 » → les clés des versets 9:28 et 9:29."""
    m = re.match(r"^([0-9A-Z]{3}) (\d+):(\d+)(?:-(\d+))?$", r)
    assert m, r
    b, c, v1 = m.group(1), int(m.group(2)), int(m.group(3))
    v2 = int(m.group(4)) if m.group(4) else v1
    cles = [(b, c, v) for v in range(v1, v2 + 1)]
    for k in cles: assert k in V, (r, k)
    return cles

LIVRES = json.load(io.open(os.path.join(ICI, "livres.json"), encoding="utf-8"))
CODES = [l["code"] for l in LIVRES["livres"]]
TESTAMENT = {s["id"]: s["testament"] for s in LIVRES["sections"]}
AT = [l["code"] for l in LIVRES["livres"] if TESTAMENT[l["section"]] == "at"]
NT = [l["code"] for l in LIVRES["livres"] if TESTAMENT[l["section"]] == "nt"]
livres_du_texte = []
for k in ORDRE:
    if not livres_du_texte or livres_du_texte[-1] != k[0]: livres_du_texte.append(k[0])
assert livres_du_texte == CODES, "les livres du texte ne sont pas ceux de livres.json"

# ------------------------------------------------------------ les comptes
def mots(t):
    return len([x for x in t.split() if re.search(r"\w", x)])
def lettres(t):
    return sum(1 for ch in t if ch.isalpha())

par_livre = {}
chapitres = []          # dans l'ordre de la Bible
par_chapitre = {}
for k in ORDRE:
    b, c, v = k
    d = par_livre.setdefault(b, {"versets": 0, "chapitres": 0, "mots": 0})
    d["versets"] += 1
    d["mots"] += mots(V[k])
    if (b, c) not in par_chapitre:
        par_chapitre[(b, c)] = 0
        chapitres.append((b, c))
        d["chapitres"] += 1
    par_chapitre[(b, c)] += 1

S = {}
S["livres"] = len(CODES)
S["at_livres"], S["nt_livres"] = len(AT), len(NT)
S["versets"] = len(ORDRE)
S["at_versets"] = sum(par_livre[b]["versets"] for b in AT)
S["nt_versets"] = sum(par_livre[b]["versets"] for b in NT)
S["chapitres"] = len(chapitres)
for b in ("PSA", "GEN", "JER", "EZE", "2JO", "3JO", "OBA", "PHM", "JUD"):
    p = b.lower().replace("2jo", "jo2").replace("3jo", "jo3")
    S[p + "_versets"] = par_livre[b]["versets"]
    S[p + "_mots_exact"] = par_livre[b]["mots"]
# Le livre le plus long, de toutes les façons de compter.
par_versets = sorted(CODES, key=lambda b: -par_livre[b]["versets"])
par_mots = sorted(CODES, key=lambda b: -par_livre[b]["mots"])
par_chap = sorted(CODES, key=lambda b: -par_livre[b]["chapitres"])
assert par_versets[0] == par_mots[0] == par_chap[0] == "PSA", (par_versets[:3], par_mots[:3], par_chap[:3])
assert par_mots[1:4] == ["JER", "EZE", "GEN"], par_mots[:5]
assert par_versets[1] == "GEN", par_versets[:3]
assert par_livre["PSA"]["chapitres"] == 150
# Le plus court : 2 Jean en versets, 3 Jean en mots.
moins_versets = sorted(CODES, key=lambda b: par_livre[b]["versets"])
moins_mots = sorted(CODES, key=lambda b: par_livre[b]["mots"])
assert moins_versets[:2] == ["2JO", "3JO"] and moins_mots[:2] == ["3JO", "2JO"], (moins_versets[:4], moins_mots[:4])
assert moins_versets[2] == "OBA" and par_livre["PHM"]["versets"] == par_livre["JUD"]["versets"] and moins_versets[3:5] in (["PHM", "JUD"], ["JUD", "PHM"]), moins_versets[:6]
# Les chapitres : le plus long, le deuxième, le plus court, celui du milieu.
long_ch = sorted(chapitres, key=lambda x: -par_chapitre[x])
court_ch = sorted(chapitres, key=lambda x: par_chapitre[x])
assert long_ch[0] == ("PSA", 119) and long_ch[1] == ("NUM", 7), long_ch[:3]
assert court_ch[0] == ("PSA", 117) and par_chapitre[court_ch[1]] > 2, court_ch[:3]
S["psa119"] = par_chapitre[("PSA", 119)]
assert S["psa119"] == 176 and S["psa119"] == 22 * 8
S["num7"] = par_chapitre[("NUM", 7)]
rang = chapitres.index(("PSA", 117)) + 1
assert len(chapitres) % 2 == 1 and rang == (len(chapitres) + 1) // 2, (rang, len(chapitres))
S["milieu_rang"], S["milieu_avant"] = rang, rang - 1
# Le verset le plus court (en lettres) : Jean 11:35, puis le suivant.
court_v = sorted(ORDRE, key=lambda k: (lettres(V[k]), POS[k]))
assert court_v[0] == ("JOH", 11, 35) and V[court_v[0]] == "Jésus pleura.", court_v[:3]
assert lettres(V[court_v[1]]) > lettres(V[court_v[0]])
S["court_lettres"] = lettres(V[court_v[0]])
S["court2"] = propre(V[court_v[1]])
S["court2_k"] = list(court_v[1])
assert all(V[k] for k in ORDRE), "un verset vide"

# ------------------------------------------------------------ les versets cités
CITES = {}
for q in QB.QUESTIONS:
    for r in list(q.get("refs", [])) + [x[1] for x in q.get("liste", [])]:
        for k in ref_cles(r):
            CITES["%s %d:%d" % k] = propre(V[k])

# ------------------------------------------------------------ (v388) les versets par thème
# Chaque passage d'un thème est lu ici, comme ceux des questions. Il doit porter un des
# mots du thème (« paix », « repos »…) — une référence fausse d'un verset montre un
# autre texte, qui ne les porte pas — ou être admis pour une raison dite (hors) ; les
# versets pour les enfants, eux, doivent être courts.
SLUGS = [t["slug"] for t in VT.THEMES]
assert len(SLUGS) == len(set(SLUGS)), "deux thèmes à la même adresse"
assert sorted(x for g, l in VT.GROUPES for x in l) == sorted(SLUGS), "un thème hors du sommaire, ou deux fois"
for t in VT.THEMES:
    assert len(t["refs"]) == len(set(t["refs"])) and 12 <= len(t["refs"]) <= 16, (t["slug"], len(t["refs"]))
    assert len(t["voisins"]) == 4 and all(v in SLUGS and v != t["slug"] for v in t["voisins"]), t["slug"]
    assert all(r in t["refs"] for r in t.get("hors", {})), t["slug"]
    assert len(t["intro"]) == 2 and t["quiz"], t["slug"]
    for r in t["refs"]:
        ks = ref_cles(r)
        for k in ks: CITES["%s %d:%d" % k] = propre(V[k])
        txt = propre(" ".join(V[k] for k in ks))
        if t.get("court"):
            assert mots(txt) <= t["court"], ("verset trop long pour un enfant", t["slug"], r, mots(txt))
        else:
            assert any(m.lower() in txt.lower() for m in t["mots"]) or r in t.get("hors", {}), ("verset sans un mot du thème", t["slug"], r, txt[:80])

# ------------------------------------------------------------ chaque citation, mot pour mot
# Ce qui est entre « » sur une page est une citation de la Bible, sauf ces
# expressions (un proverbe, un nom d'usage, un mot expliqué) :
EXPRESSIONS = {"vieux comme Mathusalem", "table des peuples", "apocalypse", "révélation"}
def norm(t):
    t = propre(t).replace(" ", " ").replace(" ", " ")
    t = unicodedata.normalize("NFC", t).lower()
    t = re.sub(r"[«»\"“”.,;:!?()…\-–—]", " ", t)
    return re.sub(r"\s+", " ", t).strip()
TOUT = norm(" ".join(V[k] for k in ORDRE))
LIVRE_N = {}
for k in ORDRE: LIVRE_N.setdefault(k[0], []).append(V[k])
def textes(q):
    yield q["court"]
    if q.get("suite"): yield q["suite"]
    for p in q.get("contexte", []): yield p
    for lab, r in q.get("liste", []): yield lab
for q in QB.QUESTIONS:
    for t in textes(q):
        for cit in re.findall(r"«\s*([^»]+?)\s*»", t):
            if cit.startswith("{"): continue          # un nombre calculé (Jean 11:35 et son suivant)
            c = norm(cit)
            if cit in EXPRESSIONS or not c: continue
            assert c in TOUT, ("citation introuvable dans la Louis Segond 1910", q["slug"], cit)
    # Les éléments d'une liste citent leur verset (ou le résumer de ses mots).
    for lab, r in q.get("liste", []):
        mots_lab = [w for w in norm(lab).split() if len(w) > 3]
        txt = norm(" ".join(V[k] for k in ref_cles(r)))
        manque = [w for w in mots_lab if w not in txt]
        assert len(manque) <= 1, ("élément de liste loin de son verset", q["slug"], lab, r, manque)

# (v388) Les thèmes : leurs citations, leurs mots absents, leurs comptes.
def compter(mot, motif):
    """Les versets où revient un mot (un nom propre : sa majuscule compte), combien de livres,
    et le livre où on le lit le plus souvent — ou les deux, à égalité (« foi » : Romains et Hébreux)."""
    rx = re.compile(motif, 0 if mot[:1].isupper() else re.I)
    par_l = {}
    for k in ORDRE:
        if rx.search(propre(V[k])): par_l[k[0]] = par_l.get(k[0], 0) + 1
    n = sum(par_l.values())
    assert n >= 10, ("trop peu de versets pour le dire", mot, n)
    m = max(par_l.values())
    haut = [b for b in CODES if par_l.get(b) == m]
    assert len(haut) <= 2, ("trop de livres à égalité", mot, haut)
    return rx, dict(compte=n, livres=len(par_l), haut=haut, haut_n=m)
THEMES = {}
for t in VT.THEMES:
    absents = t.get("absents", [])
    for a in absents:
        assert not re.search(r"(?<!\w)%s" % re.escape(norm(a)[:-2] if a.endswith("er") else norm(a)), TOUT), ("un mot dit absent est dans le texte", t["slug"], a)
    for par in t["intro"]:
        for cit in re.findall(r"«\s*([^»]+?)\s*»", par):
            if cit in absents: continue
            assert norm(cit) in TOUT, ("citation introuvable dans la Louis Segond 1910", t["slug"], cit)
    d = {"passages": len(t["refs"])}
    if t.get("compte"):
        rx, c = compter(*t["compte"][:2])
        d.update(c)
        n = c["compte"]
        if t.get("dont"):
            rd = re.compile(t["dont"][1], re.I)
            d["dont"] = sum(1 for k in ORDRE if rx.search(propre(V[k])) and rd.search(propre(V[k])))
            assert 0 < d["dont"] < n, (t["slug"], d["dont"])
    THEMES[t["slug"]] = d

# (v389) Les noms des quiz par thème, comptés de la même façon.
QUIZ = {}
QSLUGS = [t["slug"] for t in QT.THEMES]
assert len(QSLUGS) == len(set(QSLUGS)), "deux quiz à la même adresse"
assert sorted(x for g, l in QT.GROUPES for x in l) == sorted(QSLUGS), "un quiz hors du sommaire, ou deux fois"
for t in QT.THEMES:
    assert all(v in SLUGS for v in t["versets"]), (t["slug"], t["versets"])
    if t.get("compte"): QUIZ[t["slug"]] = compter(*t["compte"][:2])[1]

sortie = {
    "source": "Louis Segond 1910, texte publié par eBible.org (fraLSG_vpl.txt)",
    "versets": CITES,
    "stats": S,
    "livres": {b: par_livre[b] for b in CODES},
    "themes": THEMES,
    "quiz": QUIZ,
}
io.open(os.path.join(ICI, "questions-versets.json"), "w", encoding="utf-8", newline="\n").write(
    json.dumps(sortie, ensure_ascii=False, indent=1, sort_keys=False) + "\n")
print("thèmes :", len(THEMES), "· passages :", sum(d["passages"] for d in THEMES.values()))
print("versets cités :", len(CITES), "· versets :", S["versets"], "· chapitres :", S["chapitres"],
      "· milieu :", S["milieu_rang"], "· verset suivant le plus court :", S["court2"], S["court2_k"])
