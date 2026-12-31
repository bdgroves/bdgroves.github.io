/* Journal lightbox: tap any photo, map or flag in a story to see it full screen.
   Tap the enlarged picture to zoom to full size (handy for maps), arrows or swipe
   to move between pictures, Esc / × / tap outside to close. No dependencies.

   Hero pictures too (Dec 30, 2026): js/site-menu.js loads this file, with
   data-only="heroes", on any page that has one, so a new page needs nothing
   extra. On a phone held upright a wide hero opens as tall as the screen, at the
   spot that was tapped; swipe to look around, tap to see all of it. */
(function () {
  var HERO = '.hero-pic, .page-cover, .tp-hero img, .post-cover img, .hand-cover img, .oa-cover, img[width="1672"], .ru-ch figure img, .hh-part figure img';
  var ONLY = document.currentScript && document.currentScript.getAttribute('data-only') === 'heroes';
  var SEL = '.article-body img, .photo-block img, .flag-block img, .voyage-wrap figure img, .article-wrap figure img';
  var css = ''
    + '.lb-able{cursor:zoom-in}'
    + '#lb{position:fixed;inset:0;z-index:2147483000;background:rgb(20,18,15);display:none;flex-direction:column;align-items:center;justify-content:center}'
    + '#lb.open{display:flex}'
    + '#lb .lb-stage{flex:1;width:100%;overflow:auto;display:flex;align-items:center;justify-content:center;-webkit-overflow-scrolling:touch}'
    + '#lb img{max-width:96vw;max-height:calc(100vh - 7rem);width:auto;height:auto;cursor:zoom-in;background:#f5f0e8;box-shadow:0 10px 40px rgba(0,0,0,.5)}'
    + '#lb.zoom .lb-stage{display:block}'
    + '#lb.zoom img{max-width:none;max-height:none;cursor:zoom-out;margin:1rem}'
    + '#lb.tall .lb-stage{display:block;overflow:auto hidden;order:0}'
    + '#lb.tall img{height:100%;max-width:none;max-height:none;margin:0;box-shadow:none;cursor:zoom-out}'
    + '#lb.tall .lb-hint{position:static;order:1;padding:.8rem 1rem 0}#lb.tall .lb-cap{order:2}'
    + '#lb .lb-cap{color:#e8e2d6;font:0.72rem/1.5 "DM Mono",monospace;letter-spacing:.05em;max-width:52rem;padding:.6rem 1rem 1rem;text-align:center}'
    + '#lb .lb-cap a{color:#e8c37a}'
    + '#lb button{position:absolute;background:rgba(20,18,15,.6);color:#fdfaf4;border:1px solid rgba(253,250,244,.35);font:1.3rem/1 system-ui,sans-serif;width:2.6rem;height:2.6rem;border-radius:50%;cursor:pointer}'
    + '#lb button:focus-visible{outline:2px solid #e8c37a;outline-offset:2px}'
    + '#lb .lb-x{top:.8rem;right:.8rem}#lb .lb-prev{left:.6rem;top:50%}#lb .lb-next{right:.6rem;top:50%}'
    + '#lb .lb-hint{position:absolute;top:1.1rem;left:1rem;color:#bdb5a6;font:0.62rem "DM Mono",monospace;letter-spacing:.08em}'
    + '@media (max-width:600px){#lb .lb-prev,#lb .lb-next{display:none}}'
    + '@media (max-height:500px){#lb:not(.zoom) img{max-width:100vw;max-height:100vh;max-height:100dvh}#lb .lb-cap,#lb .lb-hint{display:none}}';  // phone on its side: all picture
  function init() {
    var imgs = [].slice.call(document.querySelectorAll(ONLY ? HERO : HERO + ', ' + SEL)).filter(function (i) {
      return !i.closest('a, button, .ru-slice, .hh-ba') && !i.closest('#lb') && !i.closest('.live-map') && (i.naturalWidth === 0 || i.naturalWidth > 120);
    });
    if (!imgs.length) return;
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var lb = document.createElement('div'); lb.id = 'lb';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Enlarged picture');
    lb.innerHTML = '<span class="lb-hint">Tap picture to zoom</span><div class="lb-stage"><img alt=""></div><div class="lb-cap"></div>'
      + '<button class="lb-prev" aria-label="Previous picture">‹</button><button class="lb-next" aria-label="Next picture">›</button><button class="lb-x" aria-label="Close">×</button>';
    document.body.appendChild(lb);
    var big = lb.querySelector('img'), cap = lb.querySelector('.lb-cap'), stage = lb.querySelector('.lb-stage');
    var hint = lb.querySelector('.lb-hint'), cur = 0, last = null, sx = null, at = .5;
    // A wide hero on an upright phone: "tall" fills the height and scrolls sideways.
    function canTall() {
      var i = imgs[cur], w = big.naturalWidth || i.naturalWidth, h = big.naturalHeight || i.naturalHeight;
      return i.matches(HERO) && innerHeight > innerWidth * 1.2 && w > h * 1.2;
    }
    function tall(on, fx) {
      lb.classList.toggle('tall', on);
      hint.textContent = on ? 'Swipe to look around. Tap to see it all.' : 'Tap picture to zoom';
      if (on) stage.scrollLeft = fx * stage.scrollWidth - stage.clientWidth / 2;
    }
    big.addEventListener('load', function () { if (lb.classList.contains('open')) tall(canTall(), at); });
    window.addEventListener('resize', function () { if (lb.classList.contains('open') && !lb.classList.contains('zoom') && lb.classList.contains('tall') !== canTall()) tall(canTall(), .5); });
    function largest(i) {
      var best = i.currentSrc || i.src, bw = 0;
      (i.getAttribute('srcset') || '').split(',').forEach(function (c) {
        var p = c.trim().split(/\s+/), w = parseInt(p[1], 10) || 0;
        if (p[0] && w > bw) { bw = w; best = new URL(p[0], document.baseURI).href; }
      });
      return best;
    }
    function caption(i) {
      var box = i.closest('.photo-block, .flag-block, figure');
      var c = box && box.querySelector('.photo-caption, figcaption');
      return c ? c.innerHTML : (i.alt || '');
    }
    function show(n) {
      cur = (n + imgs.length) % imgs.length; var i = imgs[cur];
      lb.classList.remove('zoom', 'tall'); hint.textContent = 'Tap picture to zoom'; big.src = largest(i); big.alt = i.alt || '';
      cap.innerHTML = caption(i);
      lb.querySelector('.lb-prev').style.visibility = lb.querySelector('.lb-next').style.visibility = imgs.length > 1 ? 'visible' : 'hidden';
    }
    function open(n, fx) { last = document.activeElement; at = fx === undefined ? .5 : fx; lb.classList.add('open'); show(n); document.documentElement.style.overflow = 'hidden'; lb.querySelector('.lb-x').focus(); if (big.complete && big.naturalWidth) tall(canTall(), at); }
    function close() { lb.classList.remove('open', 'zoom', 'tall'); document.documentElement.style.overflow = ''; if (last && last.focus) last.focus(); }
    imgs.forEach(function (i, n) {
      i.classList.add('lb-able'); i.setAttribute('tabindex', '0'); i.setAttribute('role', 'button');
      i.setAttribute('aria-label', 'Enlarge: ' + (i.alt || 'picture'));
      i.addEventListener('click', function (e) { var r = i.getBoundingClientRect(); open(n, (e.clientX - r.left) / r.width); });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n); } });
    });
    big.addEventListener('click', function (e) {
      e.stopPropagation();
      var r = big.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
      if (canTall()) { tall(!lb.classList.contains('tall'), fx); return; }
      lb.classList.toggle('zoom');
      if (lb.classList.contains('zoom')) { stage.scrollLeft = fx * stage.scrollWidth - stage.clientWidth / 2; stage.scrollTop = fy * stage.scrollHeight - stage.clientHeight / 2; }
    });
    stage.addEventListener('click', function (e) { if (e.target === stage) close(); });
    lb.querySelector('.lb-x').addEventListener('click', close);
    lb.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
    lb.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1);
    });
    stage.addEventListener('touchstart', function (e) { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null || lb.classList.contains('zoom') || lb.classList.contains('tall')) return;
      var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60 && imgs.length > 1) show(cur + (dx < 0 ? 1 : -1)); sx = null;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
