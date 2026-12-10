/* Animated e-card catalogue shown on invitations.html. Reads everything from ecard-data.js. */
(function () {
  'use strict';
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  document.addEventListener('DOMContentLoaded', function () {
    var host = document.getElementById('ec-catalogue'); if (!host) return;
    var cur = new URLSearchParams(location.search).get('c') || 'all';
    if (cur !== 'all' && !ECARD_COLLECTIONS.some(function (c) { return c.id === cur; })) cur = 'all';
    host.innerHTML = '<div class="ecat"><span class="eyebrow">3D</span><h2>Animated E-Cards</h2><p>Interactive invitations that open like an envelope, with music, countdown, RSVP and more. Guests open them straight from a link on their phone. No app and no sign-up.</p>' +
      '<div class="chips" id="ec-chips"></div><div id="ec-list"></div></div>';
    var chips = document.getElementById('ec-chips'), list = document.getElementById('ec-list');
    function draw() {
      var cat = ecardCatalogue();
      chips.innerHTML = '<button class="chip' + (cur === 'all' ? ' on' : '') + '" data-c="all">All</button>' + ECARD_COLLECTIONS.map(function (c) {
        var n = cat.filter(function (t) { return t.collection === c.id; }).length;
        return '<button class="chip' + (cur === c.id ? ' on' : '') + '" data-c="' + c.id + '">' + esc(c.name.replace(' Collection', '')) + '<small>' + (n || 'soon') + '</small></button>';
      }).join('');
      var shown = cat.filter(function (t) { return cur === 'all' || t.collection === cur; });
      var coming = ECARD_COLLECTIONS.filter(function (c) { return (cur === 'all' || cur === c.id) && !cat.some(function (t) { return t.collection === c.id; }); });
      list.innerHTML = '<div class="ec-grid">' + shown.map(function (t) {
        var col = ECARD_COLLECTIONS.filter(function (c) { return c.id === t.collection; })[0];
        var th = t.theme;
        return '<article class="ec-tcard"><div class="ec-thumb" style="background:' + th.bg + '">' + t.art() + (t.heroArt ? '<div class="ec-thumb-hero">' + t.heroArt() + '</div>' : '') + (t.bismillah ? '<div class="ba" lang="ar" style="color:' + th.accent + '">بِسْمِ ٱللَّٰهِ</div>' : '') + '<div class="nm" style="color:' + (th.names || '#FFF4D2') + ';text-shadow:' + (th.namesShadow || '0 2px 12px rgba(0,0,0,.4)') + '">Adam<i style="color:' + th.accent + '">&amp;</i>Hawa</div></div>' +
          '<div class="body"><span class="tag">' + esc(col.name) + '</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.desc) + '</p>' +
          '<div class="actions"><button class="btn btn-sm" data-prev="' + t.id + '">Preview</button> <a class="btn btn-sm btn-primary" href="ecard-editor.html?t=' + t.id + '">Use This Design</a></div></div></article>';
      }).join('') + '</div>' + coming.map(function (c) { return '<div class="ec-soon" style="margin-top:1rem"><b>' + esc(c.name) + '</b><br>Designs coming soon.</div>'; }).join('');
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('[data-c]'); if (b) { cur = b.getAttribute('data-c'); draw(); } });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('[data-prev]'); if (!b) return;
      var t = ecardGetTemplate(b.getAttribute('data-prev')), isl = t.collection === 'islamic';
      function show(lang) {
        window.THEIDO_modal('<h3 style="margin-bottom:.3rem">' + esc(t.name) + '</h3><p class="meta" style="margin-bottom:.8rem">Tap Open on the card to see the animation.</p>' +
          '<div class="btn-row" style="justify-content:center;margin-bottom:.8rem"><button class="btn btn-sm' + (lang === 'en' ? ' btn-primary' : '') + '" data-l="en">English</button><button class="btn btn-sm' + (lang === 'ms' ? ' btn-primary' : '') + '" data-l="ms">Bahasa Melayu</button></div>' +
          '<div class="ec-frame-wrap"><div class="ec-phone"><iframe title="Preview of ' + esc(t.name) + '" src="ecard.html?preview=1&sample=1&t=' + t.id + '&lang=' + lang + '"></iframe></div></div>' +
          '<div class="btn-row mt" style="justify-content:center"><a class="btn btn-primary" href="ecard-editor.html?t=' + t.id + '">Use This Design</a></div>');
        Array.prototype.forEach.call(document.querySelectorAll('#modal-body [data-l]'), function (x) { x.addEventListener('click', function () { show(x.getAttribute('data-l')); }); });
      }
      show('en');
    });
    draw();
  });
})();
