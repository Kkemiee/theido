/* THEIDO batik effects: colourways, medallion, marquee, spotlight, tilt, reveal, cursor.
   Works on every page except the e-card viewer. Respects "reduce motion". */
(function () {
  var root = document.documentElement;
  var KW = [
    { id: 'blush', name: 'Blush', a: '#E7C6C2', b: '#C9A86C', d: '#5B4148' },
    { id: 'sage', name: 'Sage', a: '#C9DBC5', b: '#BFA36A', d: '#3F5245' },
    { id: 'lilac', name: 'Lilac', a: '#DACDE8', b: '#C4A876', d: '#4B4060' },
    { id: 'biru', name: 'Biru (powder blue)', a: '#C6D9E8', b: '#C2A66D', d: '#34485A' }
  ];
  try { var saved = localStorage.getItem('theido_kw2'); if (saved && saved !== 'blush' && /^(sage|lilac|biru)$/.test(saved)) root.setAttribute('data-kw', saved); } catch (e) {}
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && matchMedia('(pointer: fine)').matches;

  function ready(fn) { if (document.readyState !== 'loading') setTimeout(fn, 0); else document.addEventListener('DOMContentLoaded', function () { setTimeout(fn, 0); }); }

  ready(function () {
    /* scroll progress */
    var bar = document.createElement('div'); bar.className = 'bk-progress'; document.body.appendChild(bar);
    function prog() { var h = document.documentElement.scrollHeight - innerHeight; bar.style.width = (h > 0 ? scrollY / h * 100 : 0) + '%'; }
    addEventListener('scroll', prog, { passive: true }); prog();

    /* colourway switcher */
    var cur = root.getAttribute('data-kw') || 'blush';
    var sw = document.createElement('div'); sw.className = 'bk-kw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Batik colour');
    sw.innerHTML = '<span>Batik</span>' + KW.map(function (k) {
      return '<button type="button" data-kw="' + k.id + '" title="' + k.name + '" aria-label="' + k.name + '" aria-pressed="' + (k.id === cur) + '" style="--a:' + k.a + ';--b:' + k.b + ';--d:' + k.d + '"></button>';
    }).join('');
    document.body.appendChild(sw);
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var small = matchMedia('(max-width: 600px)').matches;
      if (small && !sw.classList.contains('open')) { sw.classList.add('open'); return; }
      sw.classList.remove('open');
      var id = b.getAttribute('data-kw');
      if (id === 'blush') root.removeAttribute('data-kw'); else root.setAttribute('data-kw', id);
      try { localStorage.setItem('theido_kw2', id); } catch (er) {}
      [].forEach.call(sw.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b); });
      var r = b.getBoundingClientRect(); bloom(r.left + r.width / 2, r.top + r.height / 2, 14);
    });

    /* medallion in the hero and the call to action */
    var SPR = window.BATIK_SPRAY || '';
    function spray(cls) { return SPR ? '<svg class="pb-spray ' + cls + '" viewBox="0 0 200 200" aria-hidden="true">' + SPR + '</svg>' : ''; }
    var hv = document.getElementById('hero-visual');
    if (hv) hv.insertAdjacentHTML('afterbegin', '<div class="pb-arch" aria-hidden="true"></div>' + spray('s1') + spray('s2') + '<i class="pb-spk" style="--x:8%;--y:30%;--s:14px;--d:3.2s;--w:0s"></i><i class="pb-spk" style="--x:88%;--y:22%;--s:12px;--d:2.6s;--w:1.1s"></i><i class="pb-spk" style="--x:80%;--y:78%;--s:16px;--d:3.6s;--w:0.5s"></i><i class="pb-spk" style="--x:14%;--y:88%;--s:10px;--d:2.8s;--w:1.8s"></i><i class="pb-spk" style="--x:50%;--y:4%;--s:11px;--d:3s;--w:2.4s"></i><i class="pb-spk" style="--x:95%;--y:55%;--s:9px;--d:2.4s;--w:0.8s"></i>');
    var cta = document.querySelector('.cta');
    if (cta) cta.insertAdjacentHTML('afterbegin', spray('s1'));

    /* petals drifting down through the hero */
    var heroEl = document.querySelector('.hero');
    if (heroEl && !reduce) {
      var fall = document.createElement('div'); fall.className = 'pb-fall'; fall.setAttribute('aria-hidden', 'true');
      heroEl.insertBefore(fall, heroEl.firstChild);
      var on = true, cols = ['var(--k-main)', 'var(--k-red)', 'var(--k-main2)', 'var(--k-leaf)', 'var(--k-gold)'];
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { on = es[0].isIntersecting; }).observe(heroEl);
      function drop() {
        if (on && !document.hidden && fall.childElementCount < 16) {
          var p = document.createElement('i'), h = heroEl.offsetHeight + 60;
          p.style.left = (Math.random() * 100) + '%';
          p.style.setProperty('--s', (9 + Math.random() * 11).toFixed(0) + 'px');
          p.style.setProperty('--c', cols[Math.floor(Math.random() * cols.length)]);
          p.style.setProperty('--d', (10 + Math.random() * 8).toFixed(1) + 's');
          p.style.setProperty('--dx', ((Math.random() - .5) * 160).toFixed(0) + 'px');
          p.style.setProperty('--h', h + 'px');
          p.addEventListener('animationend', function () { p.remove(); });
          fall.appendChild(p);
        }
        setTimeout(drop, 700 + Math.random() * 700);
      }
      drop();
    }

    /* marquee bands under the hero */
    var hero = document.querySelector('.hero');
    if (hero && document.body.getAttribute('data-page') === 'home') {
      var w1 = ['Akad Nikah', 'Sanding', 'Kenduri', 'Pelamin', 'Hantaran', 'Bunga Manggar', 'Merisik', 'Bertunang'];
      var w2 = ['Digital invitations', 'Trusted vendors', 'Wedding inspiration', 'RSVP made easy', 'Money gift QR', 'Plan together'];
      function band(words, alt) {
        var s = words.map(function (w) { return '<span>' + w + '</span><i></i>'; }).join('');
        return '<div class="bk-marquee' + (alt ? ' alt' : '') + '" aria-hidden="true"><div class="bk-track">' + s + s + s + s + '</div></div>';
      }
      hero.insertAdjacentHTML('afterend', band(w1, false) + band(w2, true));
    }

    /* numbered section heads */
    var n = 0;
    [].forEach.call(document.querySelectorAll('main .sec-head'), function (h) { n++; h.setAttribute('data-num', (n < 10 ? '0' : '') + n); });

    /* spotlight that follows the pointer (drifts on its own when idle) */
    [].forEach.call(document.querySelectorAll('.hero,.page-head'), function (el) {
      var tx = 72, ty = 45, x = 72, y = 45, last = 0, t0 = performance.now();
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 100; ty = (e.clientY - r.top) / r.height * 100; last = performance.now();
      });
      if (reduce) return;
      (function loop(now) {
        if (now - last > 2500) { var k = (now - t0) / 4000; tx = 50 + 35 * Math.sin(k); ty = 45 + 25 * Math.sin(k * 1.7); }
        x += (tx - x) * 0.08; y += (ty - y) * 0.08;
        el.style.setProperty('--mx', x.toFixed(2) + '%'); el.style.setProperty('--my', y.toFixed(2) + '%');
        requestAnimationFrame(loop);
      })(performance.now());
    });

    /* medallion parallax */
    if (hv && fine && !reduce) {
      var rings = hv.querySelectorAll('.pb-arch,.pb-spray');
      hv.addEventListener('pointermove', function (e) {
        var r = hv.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - .5, dy = (e.clientY - r.top) / r.height - .5;
        [].forEach.call(rings, function (g, i) { g.style.translate = (dx * (i + 1) * 8) + 'px ' + (dy * (i + 1) * 8) + 'px'; });
      });
      hv.addEventListener('pointerleave', function () { [].forEach.call(rings, function (g) { g.style.translate = ''; }); });
    }

    /* drag to scroll the template strip */
    [].forEach.call(document.querySelectorAll('.hscroll'), function (strip) {
      /* arrows so people can see the row scrolls sideways */
      var wrap = document.createElement('div'); wrap.className = 'hs-wrap';
      strip.parentNode.insertBefore(wrap, strip); wrap.appendChild(strip);
      var chev = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };
      var prev = document.createElement('button'), next = document.createElement('button');
      prev.type = next.type = 'button'; prev.className = 'hs-btn prev'; next.className = 'hs-btn next';
      prev.setAttribute('aria-label', 'Scroll left'); next.setAttribute('aria-label', 'Scroll right');
      prev.innerHTML = chev(-1); next.innerHTML = chev(1);
      wrap.appendChild(prev); wrap.appendChild(next);
      function step(d) { strip.scrollBy({ left: d * Math.max(220, strip.clientWidth * 0.8), behavior: reduce ? 'auto' : 'smooth' }); }
      prev.addEventListener('click', function () { step(-1); }); next.addEventListener('click', function () { step(1); });
      function upd() {
        var max = strip.scrollWidth - strip.clientWidth - 4;
        prev.disabled = strip.scrollLeft <= 12; next.disabled = strip.scrollLeft >= max - 8;
        wrap.classList.toggle('more-r', strip.scrollLeft < max); wrap.classList.toggle('more-l', strip.scrollLeft > 12);
      }
      strip.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd(); setTimeout(upd, 600);
      var down = false, sx = 0, sl = 0, moved = false;
      strip.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = strip.scrollLeft; });
      addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - sx; if (Math.abs(d) > 4) { moved = true; strip.classList.add('dragging'); } strip.scrollLeft = sl - d; });
      addEventListener('pointerup', function () { down = false; strip.classList.remove('dragging'); });
      strip.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    });

    /* reveal, tilt and magnetic buttons, also for cards added later */
    var io = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' }) : null;
    function prep(scope) {
      [].forEach.call(scope.querySelectorAll('.sec-head,.feature,.card,.cat,.state,.cta,.hero-stats div'), function (el) {
        if (el.__bk) return; el.__bk = 1;
        if (io && !el.closest('.modal-box')) {
          var sib = el.parentNode ? [].indexOf.call(el.parentNode.children, el) : 0;
          el.style.setProperty('--i', Math.min(sib, 8)); el.classList.add('bk-rv'); io.observe(el);
        }
        if (fine && !reduce && el.matches('.feature,.card,.cat')) {
          el.addEventListener('pointermove', function (e) {
            var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
            el.style.setProperty('--ry', (px * 8).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-py * 8).toFixed(2) + 'deg');
          });
          el.addEventListener('pointerleave', function () { el.style.setProperty('--ry', '0deg'); el.style.setProperty('--rx', '0deg'); });
        }
      });
      if (fine && !reduce) [].forEach.call(scope.querySelectorAll('.btn-primary,.btn-gold'), function (b) {
        if (b.__mg) return; b.__mg = 1;
        b.addEventListener('pointermove', function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + 'px ' + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + 'px'; });
        b.addEventListener('pointerleave', function () { b.style.translate = ''; });
      });
    }
    prep(document);
    var main = document.querySelector('main') || document.body, pend = null;
    new MutationObserver(function () { clearTimeout(pend); pend = setTimeout(function () { prep(main); }, 60); }).observe(main, { childList: true, subtree: true });

    /* cursor ring and click bloom */
    function bloom(x, y, count) {
      if (reduce) return;
      var cols = ['var(--k-gold)', 'var(--k-main)', 'var(--k-red)', 'var(--k-main2)'];
      for (var i = 0; i < (count || 8); i++) {
        var p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 50;
        p.className = 'bk-petal'; p.style.left = (x - 6) + 'px'; p.style.top = (y - 6) + 'px';
        p.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px'); p.style.setProperty('--dy', (Math.sin(a) * d).toFixed(0) + 'px');
        p.style.setProperty('--pcol', cols[i % cols.length]);
        document.body.appendChild(p); setTimeout(function (q) { return function () { q.remove(); }; }(p), 850);
      }
    }
    if (fine && !reduce) {
      var c = document.createElement('div'); c.className = 'bk-cursor'; document.body.appendChild(c);
      var cx = -100, cy = -100, mx = -100, my = -100;
      addEventListener('pointermove', function (e) {
        mx = e.clientX; my = e.clientY;
        var hot = e.target.closest && e.target.closest('a,button,.cat,.card,.feature,input,select,textarea,label');
        c.classList.toggle('hot', !!hot);
      }, { passive: true });
      (function mv() { cx += (mx - cx) * .22; cy += (my - cy) * .22; c.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)'; requestAnimationFrame(mv); })();
      addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') bloom(e.clientX, e.clientY, 8); });
      document.addEventListener('mouseleave', function () { mx = my = -100; });
    }
  });
})();
