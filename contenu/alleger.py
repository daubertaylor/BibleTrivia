#!/usr/bin/env python3
"""Allège les PNG de l'identité : des aplats, donc une palette, sans tramage (après contenu/icones.js)."""
import glob, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for f in sorted(glob.glob(R + "/icon-*.png") + [R + "/apple-touch-icon.png"] + glob.glob(R + "/site/depart/*.png")):
    i = Image.open(f)
    if i.mode != "P": i.convert("RGB").quantize(128 if "depart" not in f else 64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f, optimize=True)
