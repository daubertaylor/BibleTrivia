#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""(v386) LES VERSETS DES QUESTIONS SUR LA BIBLE, lus dans le texte.

Usage : python3 contenu/extraire-versets.py <fraLSG_vpl.txt>
(le texte « VPL » de la Louis Segond 1910 publié par eBible.org :
https://ebible.org/Scriptures/fraLSG_vpl.zip, une ligne par verset,
« GEN 9:29 Tous les jours de Noé… »).

Écrit contenu/questions-versets.json, que lit genere.py :
  - le texte de chaque verset que citent les pages (contenu/questions_bible.py) ;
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

sortie = {
    "source": "Louis Segond 1910, texte publié par eBible.org (fraLSG_vpl.txt)",
    "versets": CITES,
    "stats": S,
    "livres": {b: par_livre[b] for b in CODES},
}
io.open(os.path.join(ICI, "questions-versets.json"), "w", encoding="utf-8", newline="\n").write(
    json.dumps(sortie, ensure_ascii=False, indent=1, sort_keys=False) + "\n")
print("versets cités :", len(CITES), "· versets :", S["versets"], "· chapitres :", S["chapitres"],
      "· milieu :", S["milieu_rang"], "· verset suivant le plus court :", S["court2"], S["court2_k"])
