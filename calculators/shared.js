/* Shared by the calculators: remembers the numbers in this browser and reads them from a link.
   Nothing is sent anywhere. A link keeps its numbers after the #, which browsers never send to a server. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  window.Calc = {
    $: $,
    load: function (key, defaults) {
      var s = Object.assign({}, defaults), saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || '{}'); } catch (e) { /* private browsing */ }
      new URLSearchParams(window.calcHash || '').forEach(function (v, k) { if (k in defaults) saved[k] = typeof defaults[k] === 'number' ? parseFloat(v) : v; });
      Object.keys(defaults).forEach(function (k) {
        var v = saved[k]; if (v === undefined || typeof v !== typeof defaults[k] || (typeof v === 'number' && !isFinite(v))) return; s[k] = v;
      });
      return s;
    },
    save: function (key, s) { try { localStorage.setItem(key, JSON.stringify(s)); } catch (e) { /* private browsing */ } },
    forget: function (key) { try { localStorage.removeItem(key); } catch (e) { /* private browsing */ } },
    link: function (path, s) { return location.origin + path + '#' + new URLSearchParams(s).toString(); },
    copy: function (btn, text) {
      var was = btn.textContent, say = function (t) { btn.textContent = t; setTimeout(function () { btn.textContent = was; }, 2200); };
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { say('Copied'); }, function () { prompt('Copy this link:', text); }); else prompt('Copy this link:', text);
    },
    el: function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; },
    seg: function (id, value, fn) {
      var b = [].slice.call($(id).querySelectorAll('button')), set = function (v) { b.forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.v === v)); }); };
      set(value); b.forEach(function (x) { x.addEventListener('click', function () { set(x.dataset.v); fn(x.dataset.v); }); });
    }
  };
})();
