#!/usr/bin/env python3
"""L'IMAGE DES LIENS PARTAGÉS (v435) — site/apercu.jpg, 1200 × 630.

« Sur cette image elle est mal cadrée. Et peut-être que ça serait mieux d'avoir
l'icône du jeu en elle-même. » (Taylor, la feuille de partage de l'iPhone.)
L'ancienne (site/partage.jpg) portait une carte et du texte à gauche ; or chaque
application coupe à sa façon : l'iPhone ne garde que le CARRÉ DU MILIEU, d'où un
bout de carte et « ada ». Ici, le carré du milieu EST l'icône du jeu, au pixel
près ; les côtés prolongent son bleu nuit. Aucun texte : le titre du lien
s'affiche déjà à côté ou dessous.

Un nouveau nom de fichier, parce que les messageries gardent longtemps une image
qu'elles connaissent ; l'ancienne reste servie pour les liens déjà envoyés.

Usage : python3 contenu/partage.py   (il faut Pillow)"""
import os
from PIL import Image, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); DEPOT = os.path.dirname(ICI)
L, H = 1200, 630
icone = Image.open(os.path.join(DEPOT, "icon-512.png")).convert("RGB").resize((H, H), Image.LANCZOS)
cote = (L - H) // 2
# Les côtés prolongent les bords de l'icône : sa dernière colonne, telle quelle
# au contact, puis de plus en plus lissée en hauteur. Aucun raccord visible.
def cote_lisse(colonne, versGauche):
    bande = Image.new("RGB", (cote, H))
    for i in range(cote):                                   # i : la distance à l'icône
        r = min(60, i * 0.5)
        x = cote - 1 - i if versGauche else i
        bande.paste(flou(colonne, r), (x, 0))
    return bande
def flou(colonne, r):
    if r < 0.5: return colonne
    # Les bouts se prolongent, pour que le flou ne s'assombrisse pas au bord.
    m = int(r * 3); haut, bas = colonne.getpixel((0, 0)), colonne.getpixel((0, H - 1))
    grand = Image.new("RGB", (1, H + 2 * m), haut); grand.paste(bas, (0, m + H, 1, H + 2 * m)); grand.paste(colonne, (0, m))
    return grand.resize((3, H + 2 * m)).filter(ImageFilter.GaussianBlur((0, r))).crop((1, m, 2, m + H))
gauche = icone.crop((0, 0, 3, H)).resize((1, H), Image.BOX)
droite = icone.crop((H - 3, 0, H, H)).resize((1, H), Image.BOX)
# La queue du caméléon touche le bord gauche de l'icône, tout en bas : coupée
# net par le bord, elle laisserait une trace verte. Elle se fond dans le bleu
# d'au-dessus sur ses quarante derniers points, et le côté garde ce bleu.
y0 = int(H * 0.885); bleu = icone.getpixel((1, y0 - 12)); ic = icone.load()
for y in range(y0 - 12, H):
    for x in range(40):
        k = (1 - x / 40) * min(1, (y - y0 + 12) / 12); k = k * k * (3 - 2 * k)
        ic[x, y] = tuple(round(a + (b - a) * k) for a, b in zip(ic[x, y], bleu))
gauche.paste(bleu, (0, y0 - 12, 1, H))
image = Image.new("RGB", (L, H))
image.paste(cote_lisse(gauche, True), (0, 0)); image.paste(cote_lisse(droite, False), (cote + H, 0))
image.paste(icone, (cote, 0))
image.save(os.path.join(DEPOT, "site", "apercu.jpg"), "JPEG", quality=90, optimize=True, progressive=True)
print("site/apercu.jpg", os.path.getsize(os.path.join(DEPOT, "site", "apercu.jpg")), "octets")
