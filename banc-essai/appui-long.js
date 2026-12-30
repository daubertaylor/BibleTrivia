/* ====== BANC « L'APPUI LONG NE VIBRE PLUS » (v423) ======
   « Sur Android, la vibration n'a pas été retirée… je l'ai ressentie quand
     j'ouvre un volet déroulant, ou lorsque je fais un appui prolongé. »
   Chrome vibre quand la page « prend » un appui long — et refuser le menu
   contextuel, c'est le prendre. Ce banc exige :
     1. au doigt, sur une surface sans lien ni image (une carte, une bulle),
        le menu contextuel n'est PAS refusé : il n'y a rien à ouvrir, Chrome
        ne prend rien, ne vibre pas ;
     2. au doigt, sur un lien ou une image, il l'est toujours (sinon le menu
        « Ouvrir dans un onglet » s'ouvrirait) ;
     3. à la souris (clic droit d'ordinateur), il l'est toujours, partout ;
     4. dans un champ de saisie, il ne l'est jamais (coller, copier) ;
     5. un lien tenu du doigt perd son adresse le temps de l'appui long (rien
        à proposer pour Chrome), et la retrouve au lâcher, avant le clic ;
     6. rien ne se traîne : ni image ni lien (dragstart refusé) ;
     7. le site dans le jeu reçoit les mêmes protections ;
     8. aucune erreur.
   Usage : node banc-essai/appui-long.js [url] */
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const URL = process.argv[2] || 'http://127.0.0.1:8099/index.html';
const AND = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36';
let ko = 0;
const dit = (m, ok, d) => { if (!ok) ko++; console.log('  ' + (ok ? 'OK' : 'KO') + '  ' + m + (d ? '   (' + d + ')' : '')); };
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errs = [];
  try {
    const ctx = await nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: AND, serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/supabase-js@2*', r => r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
    await p.route(/supabase\.co|googlesyndication/, r => r.abort());
    await p.addInitScript(() => { localStorage.setItem('bt_profile', JSON.stringify({ name: 'Taylor', color: '#4C86E8' })); localStorage.setItem('bt_fs_hint', '1'); });
    await p.goto(URL);
    await p.waitForFunction(() => { try { return state.screen === 'mode'; } catch (e) { return false; } }, null, { timeout: 25000 });
    await p.waitForTimeout(500);
    const r = await p.evaluate(async () => {
      const zone = document.createElement('div');
      zone.innerHTML = '<div id="t-carte" style="height:60px">carte</div><a id="t-lien" href="#ailleurs" style="display:block;height:40px">lien</a><img id="t-img" alt="" width="20" height="20" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><input id="t-champ">';
      document.body.appendChild(zone);
      const menu = (el, doigt) => {
        if (doigt) el.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true, clientX: 5, clientY: 5 }));
        else el.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
        const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
        el.dispatchEvent(ev);
        el.dispatchEvent(new PointerEvent('pointerup', { pointerType: doigt ? 'touch' : 'mouse', bubbles: true }));
        return ev.defaultPrevented;
      };
      const carte = document.getElementById('t-carte'), lien = document.getElementById('t-lien'), img = document.getElementById('t-img'), champ = document.getElementById('t-champ');
      doigtAppuiLong = 0;
      const auDoigt = { carte: menu(carte, true), lien: menu(lien, true), img: menu(img, true), champ: menu(champ, true) };
      await new Promise(res => setTimeout(res, 2600));   // plus de doigt récent : la souris décide
      doigtAppuiLong = 0;
      const souris = { carte: menu(carte, false), lien: menu(lien, false), champ: menu(champ, false) };
      /* 5. un lien tenu */
      lien.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true, clientX: 5, clientY: 5 }));
      await new Promise(res => setTimeout(res, 420));
      const tenu = !lien.hasAttribute('href') && lien.getAttribute('data-href-tenu') === '#ailleurs';
      lien.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', bubbles: true }));
      const rendu = lien.getAttribute('href') === '#ailleurs' && !lien.hasAttribute('data-href-tenu');
      /* 6. rien ne se traîne */
      const glisse = (el) => { const ev = new DragEvent('dragstart', { bubbles: true, cancelable: true }); el.dispatchEvent(ev); return ev.defaultPrevented; };
      const traine = { img: glisse(img), lien: glisse(lien), champ: glisse(champ) };
      const style = getComputedStyle(img).webkitUserDrag || getComputedStyle(img).getPropertyValue('-webkit-user-drag');
      zone.remove();
      return { auDoigt, souris, tenu, rendu, traine, style };
    });
    dit('1. au doigt, sur une carte, le menu n\'est pas refusé (Chrome ne prend rien, ne vibre pas)', r.auDoigt.carte === false, JSON.stringify(r.auDoigt));
    dit('2. au doigt, sur un lien ou une image, il l\'est toujours', r.auDoigt.lien === true && r.auDoigt.img === true, JSON.stringify(r.auDoigt));
    dit('3. à la souris, il l\'est partout hors des champs', r.souris.carte === true && r.souris.lien === true, JSON.stringify(r.souris));
    dit('4. dans un champ, jamais', r.auDoigt.champ === false && r.souris.champ === false);
    dit('5. un lien tenu perd son adresse pendant l\'appui long et la retrouve au lâcher', r.tenu && r.rendu, JSON.stringify({ tenu: r.tenu, rendu: r.rendu }));
    dit('6. rien ne se traîne (image, lien), un champ garde son glisser', r.traine.img && r.traine.lien && !r.traine.champ && r.style === 'none', JSON.stringify(r.traine) + ' style ' + r.style);
    const site = await p.evaluate(async () => {
      const f = document.createElement('iframe'); f.src = 'faq/'; document.body.appendChild(f);
      await new Promise(res => f.addEventListener('load', res, { once: true }));
      brancherSite(document.createElement('div'), f);
      const d = f.contentDocument, a = d.querySelector('a[href]');
      const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      d.body.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true }));
      d.body.dispatchEvent(ev);
      const out = { protege: !!d._appuiLong, corps: ev.defaultPrevented, style: [...d.querySelectorAll('style')].some(s => /user-drag:none/.test(s.textContent)), lien: !!a };
      f.remove();
      return out;
    });
    dit('7. le site dans le jeu reçoit les mêmes protections', site.protege && site.corps === false && site.style, JSON.stringify(site));
  } catch (e) { ko++; console.log('  KO  le banc s\'est arrêté : ' + e.message); }
  dit('8. aucune erreur', !errs.length, errs.slice(0, 3).join(' | '));
  await nav.close();
  console.log(ko ? '\n  ' + ko + ' défaut(s)' : '\n  OK — l\'appui long ne vibre plus');
  process.exit(ko ? 1 : 0);
})();
