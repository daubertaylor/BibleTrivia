/* L'ÉCRAN DE CHARGEMENT (v436) : la tête du caméléon seule, de face, refermée sous le menton, les deux yeux
   en calques (ils bougent chacun de leur côté), et « Yada » en tracé (la Poppins 700 du jeu, sans attendre
   la police). Le même fragment sert à la page (#depart, dans index.html), aux images de lancement de
   l'iPhone et à l'image des liens partagés (voir contenu/icones.js).
   Usage : node contenu/depart.js   écrit le fragment et ses règles, à reporter dans index.html */
const mot = {"d": ["M664 58 421 528V760H250V528L7 58H201L337 352L472 58Z", "M905 194Q964 194 1008 218Q1053 242 1077 281V202H1248V760H1077V681Q1052 720 1008 744Q963 768 904 768Q836 768 780 732Q724 697 692 632Q659 566 659 480Q659 394 692 329Q724 264 780 229Q836 194 905 194ZM955 343Q904 343 868 380Q833 416 833 480Q833 544 868 582Q904 619 955 619Q1006 619 1042 582Q1077 545 1077 481Q1077 417 1042 380Q1006 343 955 343Z", "M1576 194Q1631 194 1676 217Q1722 240 1748 279V20H1919V760H1748V680Q1724 720 1680 744Q1635 768 1576 768Q1507 768 1451 732Q1395 697 1362 632Q1330 566 1330 480Q1330 394 1362 329Q1395 264 1451 229Q1507 194 1576 194ZM1626 343Q1575 343 1540 380Q1504 416 1504 480Q1504 544 1540 582Q1575 619 1626 619Q1677 619 1712 582Q1748 545 1748 481Q1748 417 1712 380Q1677 343 1626 343Z", "M2247 194Q2306 194 2350 218Q2395 242 2419 281V202H2590V760H2419V681Q2394 720 2350 744Q2305 768 2246 768Q2178 768 2122 732Q2066 697 2034 632Q2001 566 2001 480Q2001 394 2034 329Q2066 264 2122 229Q2178 194 2247 194ZM2297 343Q2246 343 2210 380Q2175 416 2175 480Q2175 544 2210 582Q2246 619 2297 619Q2348 619 2384 582Q2419 545 2419 481Q2419 417 2384 380Q2348 343 2297 343Z"], "w": 2644};   // « Yada », quatre tracés, sur 800 de haut
/* (v437) LES HUMEURS. Le même visage ; seuls changent la couleur (c'est un caméléon), les paupières, le
   regard et la bouche. Les réglages sont ceux de contenu/cameleon.js (HUMEURS), la règle du choix est dans
   le jeu (humeurYada). Les autres bouches attendent dans le dessin, invisibles. */
const { HUMEURS, PAL } = require("./cameleon.js");
const BOUCHES = `<path class="b-sourire" d="M316 800C372 900 448 916 512 916S652 900 708 800"/><path class="b-triste" d="M356 880C410 838 460 834 512 834S614 838 668 880"/><g class="b-pleure"><path d="M364 842C404 812 452 806 512 806S620 812 660 842C668 894 622 926 512 926S356 894 364 842Z" fill="currentColor"/><path d="M420 912C440 880 476 872 512 872S584 880 604 912C580 922 550 926 512 926S444 922 420 912Z" fill="#FF7B6B" stroke="none"/></g><path class="b-fachee" d="M356 872C410 852 458 846 512 846S614 852 668 872"/>`;
const VERT = { tete:"#6FE05A", clair:"#B9F25C", creux:"#1FC46C", trait:"#0B5B3C", crete:"#22C76C" };
function tete(o){
  o = o || {}; const P = VERT, CREME = "#FFF9EC", NUIT = "#0B1540", R = 172, H = 0.24;
  const oeil = (x, y, s, i) => { const px = x + s * 30, py = y + 8, yl = y - R + 2 * R * H;
    return `<clipPath id="yo${i}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath><circle cx="${x - s * 16}" cy="${y - 20}" r="${R + 32}" fill="${P.creux}"/><circle cx="${x}" cy="${y}" r="${R}" fill="${CREME}"/>
    <g clip-path="url(#yo${i})"><g class="yp yp${i}"><ellipse cx="${px}" cy="${py}" rx="100" ry="106" fill="${NUIT}"/><circle cx="${px + 34}" cy="${py - 38}" r="34" fill="${CREME}"/></g><g class="yl"><rect x="${x - 330}" y="${yl - 460}" width="660" height="460" fill="${P.tete}"/><rect x="${x - 330}" y="${yl - 12}" width="660" height="24" fill="${P.trait}"/></g></g>`; };
  const sansYeux = !!o.sansYeux;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 20 1064 1000" ${o.attr || 'class="tete"'} aria-hidden="true"><defs><clipPath id="dpm"><path d="M-6 500C-6 640 30 770 130 870C230 965 370 1010 512 1010S794 965 894 870C994 770 1030 640 1030 500Z"/></clipPath></defs>
  <g class="h1" fill="${P.tete}"><path d="M512 34C592 34 640 110 684 210C730 314 760 420 760 660H264C264 420 294 314 340 210C384 110 432 34 512 34Z"/><circle cx="248" cy="500" r="254"/><circle cx="776" cy="500" r="254"/><path d="M-6 500C-6 640 30 770 130 870C230 965 370 1010 512 1010S794 965 894 870C994 770 1030 640 1030 500Z"/></g>
  <path class="h5" d="M512 96C560 96 584 176 594 262C606 366 574 450 512 520C450 450 418 366 430 262C440 176 464 96 512 96Z" fill="${P.crete}"/>
  <path class="h5" d="M652 236C676 284 696 334 708 384C670 372 640 336 632 292C627 262 634 242 652 236ZM372 236C348 284 328 334 316 384C354 372 384 336 392 292C397 262 390 242 372 236Z" fill="${P.crete}"/>
  <path class="h2" clip-path="url(#dpm)" d="M512 606C560 606 588 690 650 716C760 762 900 690 1100 640V1100H-76V640C124 690 264 762 374 716C436 690 464 606 512 606Z" fill="${P.clair}"/>
  ${sansYeux ? `<g class="h3" fill="${P.creux}"><circle cx="254" cy="500" r="204"/><circle cx="770" cy="500" r="204"/></g>` : oeil(270, 520, 1, 0) + oeil(754, 520, -1, 1)}
  <g class="h3" fill="${P.creux}"><ellipse cx="470" cy="716" rx="15" ry="22" transform="rotate(-20 470 716)"/><ellipse cx="554" cy="716" rx="15" ry="22" transform="rotate(20 554 716)"/></g>
  <g class="h4" fill="none" stroke="${P.trait}" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"><path class="b-plate" d="M352 842C408 870 456 860 512 860S616 870 672 842"/>${o.humeurs ? BOUCHES : ""}</g></svg>`;
}
const net=s=>s.replace(/\n\s*/g,'').replace(/\s*xmlns="[^"]*"/,'');
const X0=-20,Y0=20,W=1064,H=1000,pc=(v,t)=>+(v/t*100).toFixed(3)+'%';
function humeurs(){
  const bl = 344 * 1.14 + 12, l = [];
  l.push(`  .dp-tete .h1{ fill:var(--h1, #6FE05A); } .dp-tete .h2{ fill:var(--h2, #B9F25C); } .dp-tete .h3{ fill:var(--h3, #1FC46C); } .dp-tete .h4{ stroke:var(--h4, #0B5B3C); color:var(--h4, #0B5B3C); } .dp-tete .h5{ fill:var(--h5, #22C76C); }`);
  l.push(`  .dp-tete .h4 > *{ opacity:0; } .dp-tete .h4 > .b-plate{ opacity:var(--b-plate, 1); } .dp-tete .h4 > .b-sourire{ opacity:var(--b-sourire, 0); } .dp-tete .h4 > .b-triste{ opacity:var(--b-triste, 0); } .dp-tete .h4 > .b-pleure{ opacity:var(--b-pleure, 0); } .dp-tete .h4 > .b-fachee{ opacity:var(--b-fachee, 0); }`);
  /* Les larmes : des calques, pas du dessin repeint. L'eau au bord de l'œil, puis les gouttes. */
  l.push(`  .dp-oeil::after{ content:""; position:absolute; left:-12%; right:-12%; top:85%; height:40%; border-radius:50% 50% 0 0 / 34% 34% 0 0; background:#CFF0FF; opacity:var(--eau, 0); }`);
  l.push(`  .dp-tete > u{ display:none; position:absolute; width:8%; aspect-ratio:1; border-radius:0 52% 52% 52%; background:linear-gradient(135deg, #FFFFFF, #CFEFFF); rotate:45deg; }`);
  const gouttes = [[186, 752], [838, 752], [236, 872], [788, 872]];
  gouttes.forEach(([x, y], i) => l.push(`  .dp-tete > u:nth-of-type(${i + 1}){ left:${pc(x - X0 - 42, W)}; top:${pc(y - Y0, H)}; }`));
  for(const n in HUMEURS){ if(n === "neutre") continue; const u = HUMEURS[n], P = PAL[u.pal], v = [];
    if(u.pal !== "vert") v.push(`--h1:${P.tete}`, `--h2:${P.clair}`, `--h3:${P.creux}`, `--h4:${P.trait}`, `--h5:${P.crete}`);
    const pau = (u.haut - 0.24) * 344 / bl * 100; if(Math.abs(pau) > 0.05) v.push(`--pau:${+pau.toFixed(2)}%`);
    if(u.pente) v.push(`--pente:${u.pente}deg`);
    const reg = (u.regard[1] - 8) / 212 * 100; if(Math.abs(reg) > 0.05) v.push(`--reg:${+reg.toFixed(2)}%`);
    if(u.bouche !== "plate") v.push("--b-plate:0", `--b-${u.bouche}:1`);
    if(u.larme) v.push("--eau:1");
    l.push(`  .hum-${n}{ ${v.join("; ")}; }`);
    if(u.larme) l.push(`  .hum-${n} .dp-tete > u:nth-of-type(-n + ${u.larme > 1 ? 4 : 1}){ display:block; }`);
  }
  return l.join("\n");
}
const css=`  #depart, .redem-veil{ position:fixed; inset:0; z-index:9000; background:#0FA968; overflow:hidden; --dp-l:min(46vw, 25vh); contain:strict; -webkit-user-select:none; user-select:none; }
  .dp-tete{ display:block; position:absolute; left:50%; top:47%; width:var(--dp-l); aspect-ratio:${W}/${H}; margin:calc(var(--dp-l) * -${(H/W/2).toFixed(4)}) 0 0 calc(var(--dp-l) * -0.5); }
  .dp-tete > svg{ position:absolute; inset:0; width:100%; height:100%; display:block; }
  .dp-oeil{ position:absolute; top:${pc(520-172-Y0,H)}; width:${pc(344,W)}; height:${pc(344,H)}; border-radius:50%; overflow:hidden; background:#FFF9EC; }
  .dp-g{ left:${pc(270-172-X0,W)}; } .dp-d{ left:${pc(754-172-X0,W)}; }
  .dp-oeil > i{ position:absolute; top:${pc(172+8-106,344)}; width:${pc(200,344)}; height:${pc(212,344)}; border-radius:50%; background:#0B1540; }
  .dp-g > i{ left:${pc(172+30-100,344)}; } .dp-d > i{ left:${pc(172-30-100,344)}; }
  .dp-oeil > i::after{ content:""; position:absolute; left:50%; top:${pc(106-38-34,212)}; width:34%; height:${pc(68,212)}; border-radius:50%; background:#FFF9EC; }
  .dp-oeil > b{ position:absolute; left:-50%; right:-50%; top:${pc(-344*0.9,344)}; height:${pc(344*0.9+344*0.24+12,344)}; background:linear-gradient(0deg, var(--h4, #0B5B3C) ${pc(24,344*1.14+12)}, var(--h1, #6FE05A) 0); transform-origin:50% ${pc(344*1.14,344*1.14+12)}; translate:0 var(--pau, 0%); rotate:var(--pente, 0deg); }
  .dp-d > b{ rotate:calc(var(--pente, 0deg) * -1); }
  .dp-oeil > i{ translate:0 var(--reg, 0%); }
  .dp-mot{ position:absolute; left:50%; bottom:8.4vh; width:calc(var(--dp-l) * 0.98); height:auto; transform:translateX(-50%); display:block; fill:#FFF9EC; }
${humeurs()}`;
const html=`<span class="dp-tete">${net(tete({sansYeux:1,humeurs:1,attr:'focusable="false"'}))}<span class="dp-oeil dp-g"><i></i><b></b></span><span class="dp-oeil dp-d"><i></i><b></b></span><u></u><u></u><u></u><u></u></span><svg class="dp-mot" viewBox="0 0 ${mot.w} 800" aria-hidden="true">${mot.d.map(d=>`<path d="${d}"/>`).join('')}</svg>`;
const TAILLES = [[320, 568, 2], [375, 667, 2], [414, 736, 3], [375, 812, 3], [414, 896, 2], [414, 896, 3], [390, 844, 3], [428, 926, 3], [393, 852, 3], [430, 932, 3], [402, 874, 3], [440, 956, 3], [420, 912, 3], [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2], [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2]];   // les iPhone et iPad : largeur, hauteur, densité
module.exports = { css, html, tete, TAILLES };
if(require.main === module) console.log(css + "\n\n" + html);
