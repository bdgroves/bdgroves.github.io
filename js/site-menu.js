/* The site menu on phones and tablets: one ☰ button and one drawer, the same on
   every page. scripts/site_nav.py writes the tag for this file inside each page's
   menu, so it runs before the page is drawn and nothing jumps.

   The drawer is made from the page's own menu (the lists come from the homepage,
   through site_nav.py), so there is no second copy to keep in step. With a mouse
   and room the page shows the ordinary dropdowns instead; the switch between the
   two is in css/site-footer.css ("SITE MENU"). Without JavaScript the doors stay
   plain links. */
(function () {
  var nav = document.currentScript && document.currentScript.parentElement;
  if (!nav || !window.HTMLDialogElement) return;
  var root = document.documentElement;
  root.classList.add('sm-on');

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sm-btn';
  btn.setAttribute('aria-label', 'Menu');
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.innerHTML = '<span></span><span></span><span></span>';
  // The homepage's menu sits under its big nameplate; its button goes in the top row.
  var top = nav.classList.contains('section-nav') && document.querySelector('.masthead-top');
  (top || nav).appendChild(btn);

  var box;
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function build() {
    box = el('dialog', 'sm-drawer');
    box.setAttribute('aria-label', 'Menu');
    var head = el('div', 'sm-head'), close = el('button', 'sm-close', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close menu');
    close.onclick = function () { box.close(); };
    head.appendChild(el('span', 'sm-title', 'Menu'));
    head.appendChild(close);
    box.appendChild(head);

    var form = nav.querySelector('form.nav-search');
    if (form) {
      form = form.cloneNode(true);
      form.className = 'sm-search';
      box.appendChild(form);
    }
    nav.querySelectorAll('.sn-item, .section-nav-item').forEach(function (item) {
      var door = item.querySelector('a'), name = door.textContent.trim();
      var sec = el('details', 'sm-sec');
      sec.name = 'site-menu';                       // opening one closes the others
      if (door.getAttribute('aria-current')) sec.open = true;
      var sum = el('summary', '', name);
      sec.appendChild(sum);
      var drop = item.querySelector('.sn-drop, .dropdown');
      if (!drop.querySelector('a[href="' + door.getAttribute('href') + '"]')) {
        var all = el('a', '', name + ' overview →');
        all.href = door.href;
        sec.appendChild(all);
      }
      Array.prototype.forEach.call(drop.children, function (c) {
        var n = c.cloneNode(true);
        n.className = n.tagName === 'A' ? (/contact/.test(c.className) ? 'sm-contact' : '') : 'sm-label';
        sec.appendChild(n);
      });
      box.appendChild(sec);
    });
    var toggle = document.getElementById('theme-toggle');
    if (toggle) {
      var t = el('button', 'sm-theme', '◑ Light or dark');
      t.type = 'button';
      t.onclick = function () { toggle.click(); };
      box.appendChild(t);
    }
    // A tap outside the drawer, or on any link in it, closes it.
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('a')) box.close();
    });
    box.addEventListener('close', function () { root.classList.remove('sm-open'); });
    document.body.appendChild(box);
  }
  btn.onclick = function () {
    if (!box) build();
    root.classList.add('sm-open');
    box.showModal();
  };
})();

/* Tap a hero picture to see it big: loads js/lightbox.js on pages that have one.
   The list of what counts as a hero is in that file; this is only a quick check. */
(function () {
  var me = document.currentScript;
  function look() {
    if (document.querySelector('script[src*="lightbox.js"]')) return;
    if (!document.querySelector('.hero-pic, .page-cover, .tp-hero img, .post-cover img, .hand-cover img, .oa-cover, img[width="1672"], .hh-part figure img')) return;
    var s = document.createElement('script');
    s.src = me ? me.src.replace('site-menu.js', 'lightbox.js') : '/js/lightbox.js';
    s.setAttribute('data-only', 'heroes');
    document.body.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', look); else look();
})();
