/* LE CAMÉLÉON DE FACE. Une tête dessinée une fois, des humeurs par réglages :
   la couleur (un caméléon change de couleur !), les paupières, le regard, la bouche. */
const PAL = {
  vert:{ fond:"#0FA968", tete:"#6FE05A", clair:"#B9F25C", creux:"#1FC46C", trait:"#0B5B3C", crete:"#22C76C" },
  bleu:{ fond:"#2F7FD6", tete:"#7CC4F2", clair:"#BFE6FB", creux:"#4BA3E6", trait:"#153A78", crete:"#55ACEA" },
  rouge:{ fond:"#D63A1E", tete:"#FF8A4C", clair:"#FFC46B", creux:"#F0613A", trait:"#6E1710", crete:"#F46A3E" },
  gris:{ fond:"#7E8C86", tete:"#B9C7BE", clair:"#DDE5DD", creux:"#98A79F", trait:"#3E4A45", crete:"#A2B1A8" }
};
const HUMEURS = {
  neutre:{ pal:"vert", haut:0.24, pente:0, regard:[0, 8], bouche:"plate" },
  content:{ pal:"vert", haut:0.06, pente:0, regard:[0, 0], bouche:"sourire" },
  triste:{ pal:"bleu", haut:0.24, pente:-20, regard:[0, 34], bouche:"triste", larme:1 },
  pleure:{ pal:"bleu", haut:0.34, pente:-24, regard:[0, 30], bouche:"pleure", larme:2 },
  fache:{ pal:"rouge", haut:0.3, pente:22, regard:[0, 6], bouche:"fachee" },
  oublie:{ pal:"gris", haut:0.52, pente:-6, regard:[0, 30], bouche:"plate" }
};
function cameleon(h, o){
  o = o || {}; const H = typeof h === "string" ? HUMEURS[h] : h, P = PAL[H.pal], id = (o.id || "c") + Math.random().toString(36).slice(2, 7);
  const R = 172, yeux = [[270, 520, 1], [754, 520, -1]], CREME = "#FFF9EC", NUIT = "#0B1540";
  const oeil = ([x, y, s], i) => { const px = x + s * 30 + H.regard[0], py = y + H.regard[1], yl = y - R + 2 * R * H.haut;
    return `<clipPath id="${id}o${i}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath>
    <circle cx="${x - s * 16}" cy="${y - 20}" r="${R + 32}" fill="${P.creux}"/>
    <circle cx="${x}" cy="${y}" r="${R}" fill="${CREME}"/>
    <g clip-path="url(#${id}o${i})"><ellipse cx="${px}" cy="${py}" rx="100" ry="106" fill="${NUIT}"/><circle cx="${px + 34}" cy="${py - 38}" r="34" fill="${CREME}"/>
      ${H.larme ? `<path d="M${x - 200} ${y + 124}q100 -40 200 -14t200 -6v140h-400z" fill="#CFF0FF"/>` : ""}
      <g transform="rotate(${s * H.pente} ${x} ${yl})"><rect x="${x - 330}" y="${yl - 460}" width="660" height="460" fill="${P.tete}"/><rect x="${x - 330}" y="${yl - 12}" width="660" height="24" fill="${P.trait}"/></g></g>`; };
  const B = { plate:`<path d="M330 842C392 872 448 860 512 860S632 872 694 842"/>`, sourire:`<path d="M316 800C372 900 448 916 512 916S652 900 708 800"/>`, triste:`<path d="M356 880C410 838 460 834 512 834S614 838 668 880"/>`,
    pleure:`<path d="M364 842C404 812 452 806 512 806S620 812 660 842C668 894 622 926 512 926S356 894 364 842Z" fill="${P.trait}"/><path d="M420 912C440 880 476 872 512 872S584 880 604 912C580 922 550 926 512 926S444 922 420 912Z" fill="#FF7B6B" stroke="none"/>`, fachee:`<path d="M356 872C410 852 458 846 512 846S614 852 668 872"/>` }[H.bouche];
  const goutte = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 -66C28 -20 46 4 46 34a46 46 0 0 1-92 0C-46 4 -28 -20 0 -66Z" fill="#EAF9FF"/><path d="M-22 36a24 24 0 0 0 18 25" fill="none" stroke="#86D0F4" stroke-width="11" stroke-linecap="round"/></g>`;
  const larmes = !H.larme ? "" : (H.larme > 1 ? [[196, 742, 1.35], [828, 742, 1.35], [150, 912, .9], [874, 912, .9]] : [[186, 762, 1.35]]).map(a => goutte(...a)).join("");
  const raie = (d) => `<path d="${d}" fill="${P.crete}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${P.fond}"/><g transform="translate(512 560) scale(1.07) translate(-512 -560)">
  <g fill="${P.tete}"><path d="M512 34C592 34 640 110 684 210C730 314 760 420 760 560H264C264 420 294 314 340 210C384 110 432 34 512 34Z"/>
    <circle cx="248" cy="500" r="254"/><circle cx="776" cy="500" r="254"/><ellipse cx="512" cy="820" rx="640" ry="420"/></g>
  <path d="M512 96C560 96 584 176 594 262C606 366 574 450 512 520C450 450 418 366 430 262C440 176 464 96 512 96Z" fill="${P.crete}"/>
  ${raie("M652 236C676 284 696 334 708 384C670 372 640 336 632 292C627 262 634 242 652 236Z")}${raie("M372 236C348 284 328 334 316 384C354 372 384 336 392 292C397 262 390 242 372 236Z")}
  <path d="M512 606C560 606 588 690 650 716C760 762 900 690 1100 640V1100H-76V640C124 690 264 762 374 716C436 690 464 606 512 606Z" fill="${P.clair}"/>
  ${yeux.map(oeil).join("")}
  <ellipse cx="470" cy="716" rx="15" ry="22" fill="${P.creux}" transform="rotate(-20 470 716)"/><ellipse cx="554" cy="716" rx="15" ry="22" fill="${P.creux}" transform="rotate(20 554 716)"/>
  <g fill="none" stroke="${P.trait}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round">${B}</g>${larmes}</g></svg>`;
}
if(typeof module !== "undefined") module.exports = { cameleon, HUMEURS, PAL };
