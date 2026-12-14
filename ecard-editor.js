/* THEIDO e-card editor. Depends on data.js, script.js (THEIDO helpers) and ecard-data.js. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var T = window.THEIDO;

  document.addEventListener('DOMContentLoaded', function () { (window.ECARD_READY || Promise.resolve()).then(start, start); });
  function start() {
    var q = new URLSearchParams(location.search), form = $('#ec-form'), frame = $('#ec-frame'), ready = false, timer = null;
    var L = window.ECardLive || {};
    var inv = window.ECARD_PRELOAD || (q.get('i') ? ECardStore.get(q.get('i')) : null), tpl;
    if (inv) tpl = ecardGetTemplate(inv.templateId, inv.templateVersion);
    else {
      tpl = ecardCatalogue().filter(function (t) { return t.id === q.get('t'); })[0] || ecardCatalogue()[0];
      var lang = 'en';
      inv = { slug: '', templateId: tpl.id, templateVersion: tpl.version, lang: lang, published: false,
        data: ecardDefaults(lang, tpl.id), photos: [], music: ECARD_DEFAULT_MUSIC,
        gift: { enabled: false, qrs: [{ label: '', account: '', img: '' }, { label: '', account: '', img: '' }, { label: '', account: '', img: '' }] }, rsvps: [], wishes: [] };
    }
    var islamic = tpl.collection === 'islamic', unlocked = !!(inv.gift && inv.gift.enabled);
    try { unlocked = sessionStorage.getItem('theido_gift') === '1'; } catch (e) {}
    $('#tpl-name').textContent = tpl.name + ' (' + ECARD_COLLECTIONS.filter(function (c) { return c.id === tpl.collection; })[0].name + ', version ' + tpl.version + ')';
        $('#hijri-box').style.display = islamic ? '' : 'none';

    /* ---- fill the form ---- */
    function fillTypes() {
      var cur = inv.data.type, list = ECARD_TYPES[inv.lang === 'ms' ? 'ms' : 'en'].slice();
      if (list.indexOf(cur) < 0) list.unshift(cur);
      $('#type').innerHTML = list.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
    }
    function fillForm() {
      Object.keys(inv.data).forEach(function (k) { if (form.elements[k] && k !== 'type') form.elements[k].value = inv.data[k]; });
      form.elements.lang.value = inv.lang; fillTypes();
    }
    fillForm();

    /* ---- preview ---- */
    function push() { if (!ready) return; frame.contentWindow.postMessage({ theido: 'ecard', type: 'update', invite: inv }, location.origin); }
    function pushSoon() { clearTimeout(timer); timer = setTimeout(push, 140); }
    window.addEventListener('message', function (e) { if (e.origin === location.origin && e.data && e.data.theido === 'ecard' && e.data.type === 'ready') { ready = true; push(); } });
    frame.src = 'ecard.html?preview=1&t=' + encodeURIComponent(tpl.id) + '&lang=' + inv.lang;
    $('#btn-replay').addEventListener('click', function () { frame.contentWindow.postMessage({ theido: 'ecard', type: 'replay' }, location.origin); });

    form.addEventListener('input', function (e) {
      var n = e.target.name; if (n && n !== 'lang' && n in inv.data) { inv.data[n] = e.target.value; pushSoon(); }
    });
    form.addEventListener('change', function (e) {
      var n = e.target.name; if (n === 'type') { inv.data.type = e.target.value; pushSoon(); }
    });
    form.elements.lang.addEventListener('change', function (e) {
      var old = inv.lang, nw = e.target.value; inv.lang = nw;
      var dOld = ecardDefaults(old, tpl.id), dNew = ecardDefaults(nw, tpl.id);
      ['type', 'message', 'doa', 'programme'].forEach(function (k) { if (inv.data[k] === dOld[k]) inv.data[k] = dNew[k]; });
      fillForm(); push(); T.toast(nw === 'ms' ? 'Kad kini dalam Bahasa Melayu.' : 'The card is now in English.');
    });

    /* ---- photos (resized so they load fast on phones) ---- */
    function shrink(file, cb) {
      var r = new FileReader();
      r.onload = function () {
        var im = new Image();
        im.onload = function () {
          var s = Math.min(1, 900 / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          cb(c.toDataURL('image/jpeg', 0.72));
        };
        im.onerror = function () { cb(''); }; im.src = r.result;
      };
      r.readAsDataURL(file);
    }
    function drawPhotos() {
      $('#photo-list').innerHTML = inv.photos.map(function (p, i) { return '<div><img src="' + p + '" alt="Photo ' + (i + 1) + '"><button type="button" data-rm="' + i + '" aria-label="Remove photo ' + (i + 1) + '">&times;</button></div>'; }).join('');
    }
    $('#photos').addEventListener('change', function (e) {
      var files = Array.prototype.slice.call(e.target.files).slice(0, 6 - inv.photos.length), left = files.length;
      if (!files.length) { T.toast('You can add up to 6 photos.'); return; }
      files.forEach(function (f) { shrink(f, function (u) { if (u) inv.photos.push(u); if (--left === 0) { drawPhotos(); push(); e.target.value = ''; } }); });
    });
    $('#photo-list').addEventListener('click', function (e) { var b = e.target.closest('[data-rm]'); if (b) { inv.photos.splice(+b.dataset.rm, 1); drawPhotos(); push(); } });
    drawPhotos();

    /* ---- music: pick a track, then show the credit pop-up ---- */
    var snd = new Audio(), playing = '';
    function drawMusic() {
      $('#music-list').innerHTML = '<label><input type="radio" name="music" value="none"' + (inv.music === 'none' ? ' checked' : '') + '><span class="t">No music</span></label>' +
        ECARD_MUSIC.map(function (m) { return '<label><input type="radio" name="music" value="' + m.id + '"' + (inv.music === m.id ? ' checked' : '') + '><span class="t">' + esc(m.title) + '<small>' + esc(m.artist) + '</small></span><button type="button" data-play="' + m.id + '" aria-label="Play sample of ' + esc(m.title) + '">' + (playing === m.id ? '&#9632;' : '&#9654;') + '</button></label>'; }).join('');
    }
    function creditPopup(tr) {
      var lines = ecardCreditLines(tr);
      T.modal('<div class="ec-credit-pop"><h3>Music credit</h3><p>You selected this track. Please keep this credit with your invitation.</p><div class="box">' + esc(lines[0]) + '<br>Source: <a href="' + esc(tr.source) + '" target="_blank" rel="noopener">' + esc(tr.source) + '</a><br>' + esc(lines[2]) + '</div><p class="hint">This credit is shown at the bottom of your invitation.</p><button class="btn btn-primary" id="credit-ok" type="button">OK</button></div>');
      var ok = $('#credit-ok'); if (ok) ok.addEventListener('click', T.closeModal);
    }
    $('#music-list').addEventListener('change', function (e) {
      if (e.target.name !== 'music') return; inv.music = e.target.value; push();
      var tr = ecardTrack(inv.music); if (tr) creditPopup(tr);
    });
    $('#music-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-play]'); if (!b) return; e.preventDefault(); e.stopPropagation();
      var id = b.dataset.play;
      if (playing === id) { snd.pause(); playing = ''; } else { snd.src = ecardTrack(id).file; snd.play().catch(function () {}); playing = id; }
      var checked = $('#music-list input:checked'); drawMusic(); if (checked) { var c = $('#music-list input[value="' + checked.value + '"]'); if (c) c.checked = true; }
    });
    snd.addEventListener('ended', function () { playing = ''; drawMusic(); });
    drawMusic();

    /* ---- Money Gift add-on (same demo purchase as the classic editor) ---- */
    /* Demo QR (cannot be scanned). Same idea as the classic editor's "Use sample" button. */
    function sampleQR(seed) {
      var h = 2166136261, x, y, n = 25, cells = '';
      String(seed).split('').forEach(function (ch) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); });
      function rnd() { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
        var on, fx = x < 7 ? 0 : (x >= n - 7 ? n - 7 : -1), fy = y < 7 ? 0 : (y >= n - 7 ? n - 7 : -1);
        if ((fx > -1 && fy === 0) || (fx === 0 && fy > -1)) { var a = x - fx, b = y - fy; on = (a === 0 || a === 6 || b === 0 || b === 6) || (a >= 2 && a <= 4 && b >= 2 && b <= 4); }
        else if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) on = false;
        else on = rnd() > 0.52;
        if (on) cells += "<rect x='" + x + "' y='" + y + "' width='1' height='1'/>";
      }
      var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='-2 -2 29 29'><rect x='-2' y='-2' width='29' height='29' fill='#fff'/><g fill='#30312E'>" + cells + "</g></svg>";
      return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
    }
    function drawGift() {
      $('#gift-locked').style.display = unlocked ? 'none' : 'block'; $('#gift-unlocked').style.display = unlocked ? 'block' : 'none';
      $('#qr-list').innerHTML = inv.gift.qrs.map(function (g, i) {
        return '<div class="qr-slot" data-i="' + i + '"><div class="qr-thumb"' + (g.img ? ' style="background-image:url(\'' + g.img + '\')"' : '') + '>' + (g.img ? '' : 'QR ' + (i + 1)) + '</div><div>' +
          '<input type="text" data-f="label" placeholder="e.g. Maybank / Touch \'n Go" value="' + esc(g.label) + '"><input type="text" data-f="account" placeholder="Account holder name" value="' + esc(g.account) + '">' +
          '<div class="qr-btns"><label class="btn btn-sm">Upload QR<input type="file" accept="image/*" data-f="file" hidden></label><button type="button" class="btn btn-sm" data-sample="' + i + '">Use sample</button></div></div></div>';
      }).join('');
      inv.gift.enabled = unlocked && inv.gift.qrs.some(function (g) { return g.img; });
    }
    $('#qr-list').addEventListener('input', function (e) {
      var s = e.target.closest('.qr-slot'), f = e.target.dataset.f; if (s && (f === 'label' || f === 'account')) { inv.gift.qrs[+s.dataset.i][f] = e.target.value; pushSoon(); }
    });
    $('#qr-list').addEventListener('change', function (e) {
      if (e.target.dataset.f !== 'file' || !e.target.files[0]) return; var i = +e.target.closest('.qr-slot').dataset.i;
      shrink(e.target.files[0], function (u) { inv.gift.qrs[i].img = u; drawGift(); push(); });
    });
    $('#qr-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sample]'); if (!b) return; var i = +b.dataset.sample;
      if (!inv.gift.qrs[i].label) inv.gift.qrs[i].label = ['Maybank', "Touch 'n Go", 'DuitNow'][i] || 'Bank ' + (i + 1);
      if (!inv.gift.qrs[i].account) inv.gift.qrs[i].account = 'Sample Account Holder';
      inv.gift.qrs[i].img = sampleQR((inv.gift.qrs[i].label || 'qr') + i); drawGift(); push();
    });
    $('#gift-unlock').addEventListener('click', function () {
      T.demoCheckout({ title: 'Money Gift Add-on', desc: 'One-time fee for this invitation', amount: MONEY_GIFT.price, onPaid: function () {
        unlocked = true; try { sessionStorage.setItem('theido_gift', '1'); } catch (e) {} drawGift(); push(); T.toast('Money Gift unlocked. Add your QR codes below.');
      } });
    });
    drawGift();

    /* ---- save, publish, responses ---- */
    function save(publish) {
      var d = inv.data;
      if (publish && (!d.bride.trim() || !d.groom.trim())) { T.toast('Please enter the bride\'s and groom\'s full names first.'); return false; }
      if (!inv.slug) inv.slug = ECardStore.slugFor(d.bride || 'bride', d.groom || 'groom');
      if (publish) inv.published = true;
      var old = ECardStore.get(inv.slug);
      if (old) { inv.rsvps = old.rsvps || []; inv.wishes = old.wishes || []; } /* keep replies that arrived since this page opened */
      if (!ECardStore.put(inv)) { T.toast('Your browser storage is full. Remove a photo and try again.'); return false; }
      if (history.replaceState) history.replaceState(null, '', 'ecard-editor.html?i=' + encodeURIComponent(inv.slug));
      return true;
    }
    function linkFor() { return new URL('ecard.html?i=' + encodeURIComponent(inv.slug), location.href).href; }
    /* Logged in: save to the account. Logged out: keep a draft in this browser and ask to log in */
    var busy = false;
    function saveLive(publish) {
      if (busy) return Promise.reject(new Error('busy')); busy = true;
      var btn = $(publish ? '#btn-publish' : '#btn-save'), label = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…';
      return L.save(inv, publish).then(function () {
        busy = false; btn.disabled = false; btn.textContent = label;
        if (history.replaceState) history.replaceState(null, '', 'ecard-editor.html?i=' + encodeURIComponent(inv.slug));
        drawPhotos(); drawGift(); push();
      }, function (e) {
        busy = false; btn.disabled = false; btn.textContent = label;
        T.toast('Could not save. ' + (e && e.message ? e.message : 'Please try again.')); throw e;
      });
    }
    function needLogin() {
      save(false);
      T.modal('<div class="center"><h3>Log in to save your e-card</h3><p style="margin:.6rem 0 1.2rem">Your draft is kept in this browser. Log in or create a free account to save it and get a link for your guests.</p>' +
        '<div class="btn-row" style="justify-content:center"><a class="btn btn-primary" href="login.html?next=' + encodeURIComponent('ecard-editor.html?i=' + inv.slug) + '">Log In</a><a class="btn" href="register.html">Create Account</a></div></div>');
    }
    $('#btn-save').addEventListener('click', function () {
      if (!L.me) { if (save(false)) T.toast('Draft saved in this browser. Log in to save it to your account.'); return; }
      saveLive(false).then(function () { T.toast('Draft saved to your account.'); }, function () {});
    });
    $('#btn-publish').addEventListener('click', function () {
      var d = inv.data;
      if (!d.bride.trim() || !d.groom.trim()) { T.toast('Please enter the bride\'s and groom\'s full names first.'); return; }
      if (!L.me) { needLogin(); return; }
      saveLive(true).then(published, function () {});
    });
    function published() {
      var link = linkFor();
      T.modal('<div class="center"><div style="font-size:2.6rem;color:var(--sage-d)">&#10003;</div><h3>Your e-card is published</h3>' +
        '<p style="margin:.6rem 0">Share this link with your guests. It opens on any phone.</p>' +
        '<div class="demo-link">' + esc(link) + '</div>' +
        '<div class="btn-row" style="justify-content:center;margin-top:1rem"><button class="btn btn-primary" id="copy-link" type="button">Copy Link</button><a class="btn" href="' + esc(link) + '" target="_blank" rel="noopener">Open Invitation</a></div></div>');
      $('#copy-link').addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { T.toast('Link copied.'); }, function () { T.toast('Copy the link from the box above.'); }); });
    }
    $('#btn-resp').addEventListener('click', function () {
      if (inv.dbId && L.responses) { L.responses(inv).then(showResp, function () { T.toast('Could not load replies.'); }); return; }
      var s = inv.slug ? ECardStore.get(inv.slug) : null;
      if (!s) { T.toast('Save or publish first. Guest replies are linked to your saved invitation.'); return; }
      showResp(s);
    });
    function showResp(s) {
      var r = s.rsvps || [], w = s.wishes || [];
      var att = r.filter(function (x) { return x.attending; }).reduce(function (a, x) { return a + (+x.guests || 1); }, 0);
      T.modal('<h3>RSVP responses</h3><p class="hint">' + att + ' guests attending &middot; ' + r.filter(function (x) { return !x.attending; }).length + ' not attending &middot; ' + w.length + ' wishes</p>' +
        (r.length ? '<table class="ec-resp"><thead><tr><th>Name</th><th>Reply</th><th>Guests</th><th>Message</th></tr></thead><tbody>' + r.map(function (x) { return '<tr><td>' + esc(x.name) + '</td><td>' + (x.attending ? 'Attending' : 'Not attending') + '</td><td>' + (x.guests || '-') + '</td><td>' + esc(x.message || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p>No replies yet.</p>') +
        (w.length ? '<h3 style="margin-top:1.2rem">Wishes</h3>' + w.map(function (x) { return '<p><b>' + esc(x.name) + '</b>: ' + esc(x.text) + '</p>'; }).join('') : ''));
    }
  }
})();
