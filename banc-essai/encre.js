/* ====== L'ENCRE D'UN DESSIN (v432) — un outil des bancs, pas un banc ======
   Depuis la v432 les icônes sont PLEINES. Les bancs des icônes (objectifs,
   logos-groupe, jeux-icones) mesuraient la boîte des tracés (getBBox), qui
   ignore l'épaisseur d'un trait et surestime une forme tournée. On mesure ce
   qui se voit : le dessin est peint à dix fois sa grille de 24, et on relève
   la boîte de ses pixels.
   page.evaluate(ENCRE) pose window.__encre(svg) → { x, y, w, h } sur 24. */
module.exports = `window.__encre = async (svg) => {
  const d = document.createElement('div'); d.innerHTML = svg; const s = d.firstElementChild;
  s.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); s.setAttribute('width', '240'); s.setAttribute('height', '240'); s.setAttribute('style', 'color:#000');
  const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); await im.decode();
  const c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const p = g.getImageData(0, 0, 240, 240).data; let x0 = 240, y0 = 240, x1 = -1, y1 = -1;
  for (let y = 0; y < 240; y++) for (let x = 0; x < 240; x++) if (p[(y * 240 + x) * 4 + 3] > 90) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0 / 10, y: y0 / 10, w: (x1 - x0 + 1) / 10, h: (y1 - y0 + 1) / 10 };
};`;
