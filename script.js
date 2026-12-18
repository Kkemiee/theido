/* THEIDO – shared interactions. Vanilla JS. Depends on data.js */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function param(k) { return new URLSearchParams(location.search).get(k); }
  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-MY', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function initials(n) { return n.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function digits(p) { return String(p).replace(/\D/g, ''); }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function modal(html, wide) {
    var m = $('#modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'modal'; m.className = 'modal';
      m.innerHTML = '<div class="modal-box"><button class="modal-close" aria-label="Close">&times;</button><div id="modal-body"></div></div>';
      document.body.appendChild(m);
      m.addEventListener('click', function (e) { if (e.target === m || e.target.classList.contains('modal-close')) closeModal(); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
    }
    $('.modal-box', m).className = 'modal-box' + (wide ? ' wide' : '');
    $('#modal-body').innerHTML = html;
    m.classList.add('open');
  }
  function closeModal() { var m = $('#modal'); if (m) m.classList.remove('open'); }
  window.THEIDO_modal = modal;


  function rm(n) { n = Number(n); return 'RM' + (Math.round(n * 100) % 100 ? n.toFixed(2) : n.toFixed(0)); }
  /* ---------- vendor account: register first, then the business form ---------- */
  var VACC = 'theido_vendor_account';
  function vendorAccount() { try { return JSON.parse(localStorage.getItem(VACC) || 'null'); } catch (e) { return null; } }
  function usernameProblem(u) {
    if (!/^[A-Za-z0-9_]{4,20}$/.test(u)) return 'Username must be 4 to 20 letters, numbers or _ (no spaces).';
    if (/^ADMIN/i.test(u)) return 'Usernames starting with ADMIN are reserved for the THEIDO team.';
    return '';
  }
  function saveVendorAccount(email, username) {
    var old = vendorAccount() || {};
    try { localStorage.setItem(VACC, JSON.stringify({ email: email || old.email || '', username: username || old.username || '', created: old.created || new Date().toISOString() })); } catch (e) {}
    if (window.TD) { var db = TD.db(); db.session.role = 'vendor'; TD.save(); }
  }
  function vendorSignup() {
    modal('<div class="vsign"><span class="eyebrow">Step 1 of 2</span><h3>Register first to list your business</h3>' +
      '<p>Create your THEIDO vendor account. Your email is used to recover your account.</p>' +
      '<form id="vs-form" novalidate><div class="field"><label for="vs-email">Email</label><input id="vs-email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="vs-user">Create a username</label><input id="vs-user" autocomplete="username" autocapitalize="none" maxlength="20" required><div class="hint">4 to 20 letters, numbers or _. You can log in with this or your email.</div></div>' +
      '<div class="field"><label for="vs-pw">Password</label><input id="vs-pw" type="password" autocomplete="new-password" minlength="8" required><div class="hint">At least 8 characters.</div></div>' +
      '<div class="field"><label for="vs-pw2">Confirm password</label><input id="vs-pw2" type="password" autocomplete="new-password" minlength="8" required></div>' +
      '<label class="chk agree"><input type="checkbox" id="vs-agree"> <span>I agree to the <a href="info.html?p=terms" target="_blank">Terms &amp; Conditions</a> and <a href="info.html?p=privacy" target="_blank">Privacy Policy</a>.</span></label>' +
      '<p class="vs-err" id="vs-err" role="alert"></p>' +
      '<button class="btn btn-primary btn-block" type="submit">Create Account &amp; Continue</button></form>' +
      '<p class="hint center" style="margin-top:.9rem">Step 2 is your business details. Already have an account? <a href="login.html?as=vendor&amp;next=vendor-registration" style="color:var(--gold-t);font-weight:600">Log in</a></p>' +
      '</div>');
    var f = $('#vs-form'), err = $('#vs-err');
    setTimeout(function () { $('#vs-email').focus(); }, 50);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var em = $('#vs-email').value.trim(), un = $('#vs-user').value.trim(), p1 = $('#vs-pw').value, p2 = $('#vs-pw2').value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { err.textContent = 'Please enter a valid email address.'; return; }
      if (usernameProblem(un)) { err.textContent = usernameProblem(un); return; }
      if (p1.length < 8) { err.textContent = 'Your password needs at least 8 characters.'; return; }
      if (p1 !== p2) { err.textContent = 'The passwords do not match.'; return; }
      if (!$('#vs-agree').checked) { err.textContent = 'Please tick the box to agree to the Terms & Conditions and Privacy Policy.'; return; }
      if (!window.THEIDO_auth || !THEIDO_auth.ready) { err.textContent = 'Accounts are unavailable right now. Please try again later.'; return; }
      var btn = f.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Creating account…'; err.textContent = '';
      THEIDO_auth.signUp({ email: em, username: un, password: p1, role: 'vendor' }).then(function (r) {
        if (!r.ok) { err.textContent = r.error; btn.disabled = false; btn.textContent = 'Create Account & Continue'; return; }
        saveVendorAccount(em, un);
        if (r.needsConfirm) { f.innerHTML = '<div class="center"><div style="font-size:2.2rem;color:var(--gold-t)">&#10003;</div><h3>Check your email</h3><p>We sent a link to ' + esc(em) + '. Confirm your email, then log in to add your business details.</p></div>'; return; }
        f.innerHTML = '<div class="center"><div style="font-size:2.2rem;color:var(--gold-t)">&#10003;</div><h3>Account created</h3><p>Taking you to your business details&hellip;</p></div>';
        setTimeout(function () { location.href = 'vendor-registration.html'; }, 1100);
      });
    });
  }
  window.THEIDO_vendorSignup = vendorSignup;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="vendor-registration.html"]');
    if (!a || vendorAccount()) return;
    e.preventDefault(); vendorSignup();
  });

  /* ---------- header / footer ---------- */
  function renderChrome() {
    var nav = document.body.getAttribute('data-nav') || '';
    var links = [['index.html', 'Home', 'home'], ['invitations.html', 'Digital Invitations', 'invitations'], ['vendors.html', 'Wedding Vendors', 'vendors'], ['inspiration.html', 'Inspiration', 'inspiration'], ['login.html', 'Log In', 'login']];
    var h = $('#site-header');
    if (h) {
      h.className = 'header';
      var statesDD = (typeof STATES !== 'undefined') ? '<li class="has-dd"><button type="button" class="dd-btn" aria-expanded="false" aria-haspopup="true">States <span aria-hidden="true">&#9662;</span></button><div class="dd" role="menu">' +
        Object.keys(STATES).map(function (st) { return '<a role="menuitem" href="vendors.html?state=' + encodeURIComponent(st) + '">' + esc(st) + '</a>'; }).join('') + '</div></li>' : '';
      h.innerHTML = '<div class="container nav"><a class="logo logo-img" href="index.html" aria-label="THEIDO home"><img src="assets/theido-wordmark.png" alt="THEIDO" width="502" height="222"></a>' +
        '<button class="hamburger" aria-label="Menu" aria-expanded="false"><span></span></button>' +
        '<ul class="nav-links">' + links.map(function (l) { return '<li><a href="' + l[0] + '"' + (nav === l[2] ? ' class="active"' : '') + '>' + l[1] + '</a></li>'; }).join('') +
        '<li><a class="nav-vendor' + (nav === 'vendorReg' ? ' active' : '') + '" href="vendor-registration.html">For Vendors</a></li>' +
        '<li><a class="btn btn-primary" href="invitations.html">Create Free Invitation</a></li></ul>' +
        '<div class="bell-wrap"><button class="bell" id="bell" aria-label="Notifications" aria-haspopup="true" aria-expanded="false"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg><span class="bell-count" id="bell-count" hidden></span></button><div class="bell-drop" id="bell-drop" role="menu"></div></div></div>';
      setupBell();
      var hb = $('.hamburger', h), ul = $('.nav-links', h);
      hb.addEventListener('click', function () { var o = ul.classList.toggle('open'); hb.classList.toggle('open', o); hb.setAttribute('aria-expanded', o); });
      $$('a', ul).forEach(function (a) { a.addEventListener('click', function () { ul.classList.remove('open'); hb.classList.remove('open'); }); });
      var dd = $('.has-dd', h);
      if (dd) {
        var ddb = $('.dd-btn', dd);
        ddb.addEventListener('click', function (e) { e.stopPropagation(); var o = dd.classList.toggle('open'); ddb.setAttribute('aria-expanded', o); });
        document.addEventListener('click', function (e) { if (!dd.contains(e.target)) { dd.classList.remove('open'); ddb.setAttribute('aria-expanded', 'false'); } });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { dd.classList.remove('open'); ddb.setAttribute('aria-expanded', 'false'); } });
      }
      /* app-style tab bar for phones */
      if (!document.body.classList.contains('no-tabbar') && !$('.side')) {
        var ic = {
          home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
          inv: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
          ven: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9h16v3a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 15a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 12z"/><path d="M5.5 14v6h13v-6"/>',
          ins: '<path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z"/>',
          acc: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
        };
        var tabs = [['index.html', 'Home', 'home', ic.home], ['invitations.html', 'Invitations', 'invitations', ic.inv], ['vendors.html', 'Vendors', 'vendors', ic.ven], ['inspiration.html', 'Ideas', 'inspiration', ic.ins], ['login.html', 'Account', 'login', ic.acc]];
        var tb = document.createElement('nav'); tb.className = 'tabbar'; tb.setAttribute('aria-label', 'Main');
        tb.innerHTML = tabs.map(function (t) { return '<a href="' + t[0] + '"' + (nav === t[2] || (t[2] === 'login' && nav === 'register') ? ' class="on" aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + t[3] + '</svg><span>' + t[1] + '</span></a>'; }).join('');
        document.body.appendChild(tb); document.body.classList.add('has-tabbar');
      }
    }
    var f = $('#site-footer');
    if (f) {
      f.className = 'footer';
      f.innerHTML = '<div class="container"><div class="foot-grid">' +
        '<div><a class="logo logo-img" href="index.html" aria-label="THEIDO home"><img src="assets/theido-wordmark-light.png" alt="THEIDO" width="502" height="222"></a><div class="tagline">Create. Discover. Celebrate.</div><p>A digital wedding platform for modern couples.</p>' +
        '<div class="socials"><a href="#" data-demo="Demo: social media link" aria-label="Instagram">IG</a><a href="#" data-demo="Demo: social media link" aria-label="Facebook">FB</a><a href="#" data-demo="Demo: social media link" aria-label="TikTok">TT</a><a href="#" data-demo="Demo: social media link" aria-label="YouTube">YT</a></div></div>' +
        '<div><h4>For Couples</h4><ul><li><a href="invitations.html">Digital Invitations</a></li><li><a href="vendors.html">Find Wedding Vendors</a></li><li><a href="info.html?p=help">Help &amp; Support</a></li></ul></div>' +
        '<div><h4>For Wedding Vendors</h4><ul><li><a href="info.html?p=services">Our Services</a></li><li><a href="vendor-registration.html">Join as a Vendor</a></li><li><a href="info.html?p=vendor-support">Vendor Support</a></li></ul></div>' +
        '<div><h4>About Us</h4><ul><li><a href="info.html?p=about">About The I Do</a></li><li><a href="info.html?p=story">Our Story &amp; Vision</a></li><li><a href="info.html?p=team">Our Team</a></li><li><a href="info.html?p=contact">Contact Us</a></li></ul></div>' +
        '<div><h4>Legal</h4><ul><li><a href="info.html?p=privacy">Privacy Policy</a></li><li><a href="info.html?p=terms">Terms &amp; Conditions</a></li><li><a href="info.html?p=cookies">Cookie Policy</a></li></ul></div></div>' +
        '<div class="copy"><span>&copy; ' + new Date().getFullYear() + ' THEIDO. All rights reserved.</span><span>Preview version. Some vendor listings are examples.</span></div></div>';
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-demo]');
      if (a) { e.preventDefault(); toast(a.getAttribute('data-demo')); }
    });
  }

  /* ---------- notification bell (all pages) ---------- */
  var ROLE_LABEL = { couple: 'Couple', vendor: 'Vendor', admin: 'Admin' };
  function dashFor(role) { return role === 'vendor' ? 'vendor-dashboard.html' : role === 'admin' ? 'admin-dashboard.html' : 'couple-dashboard.html'; }
  function ago(t) {
    var m = Math.round((TD.now() - t) / 60000);
    if (m < 1) return 'just now'; if (m < 60) return m + ' min ago';
    var h = Math.round(m / 60); if (h < 24) return h + ' h ago';
    var d = Math.round(h / 24); return d < 30 ? d + ' d ago' : new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function refreshBell() {
    if (!window.TD) return;
    var db = TD.db(), aud = TD.currentAud(), list = TD.notifsFor(aud), un = list.filter(function (n) { return !n.read; }).length;
    var c = $('#bell-count'); if (c) { c.hidden = !un; c.textContent = un > 9 ? '9+' : un; }
    var d = $('#bell-drop'); if (!d) return;
    var role = db.session.role;
    d.innerHTML = '<div class="bd-head"><b>Notifications</b><button type="button" class="linkish" id="bd-all">Mark all read</button></div>' +
            '<div class="bd-list">' + (list.length ? list.slice(0, 8).map(function (n) {
        return '<a href="' + esc(n.link || dashFor(role)) + '" class="bd-item' + (n.read ? '' : ' unread') + '" data-nid="' + n.id + '"><span class="bd-type">' + esc(n.type) + '</span><b>' + esc(n.title) + '</b>' + (n.body ? '<span>' + esc(n.body) + '</span>' : '') + '<small>' + ago(n.at) + '</small></a>';
      }).join('') : '<p class="hint" style="padding:1rem">No notifications yet.</p>') + '</div>' +
      '<a class="bd-foot" href="' + dashFor(role) + '#' + (role === 'vendor' ? 'v-notif' : role === 'admin' ? 'a-notif' : 'p-notif') + '">View all notifications</a>';
  }
  function setupBell() {
    var b = $('#bell'), d = $('#bell-drop'); if (!b || !window.TD) { if (b) b.style.display = 'none'; return; }
    refreshBell();
    b.addEventListener('click', function (e) { e.stopPropagation(); var o = d.classList.toggle('open'); b.setAttribute('aria-expanded', o); if (o) refreshBell(); });
    document.addEventListener('click', function (e) { if (!e.target.closest('.bell-wrap')) { d.classList.remove('open'); b.setAttribute('aria-expanded', false); } });
    d.addEventListener('click', function (e) {
      var it = e.target.closest('[data-nid]');
      if (it) { var n = TD.db().notifs.filter(function (x) { return x.id === it.getAttribute('data-nid'); })[0]; if (n) { n.read = true; TD.save(); } return; }
      if (e.target.id === 'bd-all') { TD.notifsFor(TD.currentAud()).forEach(function (n) { n.read = true; }); TD.save(); refreshBell(); }
    });
    d.addEventListener('change', function (e) {
      if (e.target.id !== 'bd-role') return;
      TD.db().session.role = e.target.value; TD.save(); toast('Demo role: ' + ROLE_LABEL[e.target.value]);
      setTimeout(function () { location.href = dashFor(e.target.value); }, 500);
    });
  }

  /* ---------- renderers ---------- */
  var INV_L = {
    en: { kicker: 'Wedding Invitation', bride: 'Bride', groom: 'Groom', tbc: 'Date to be confirmed', venue: 'Venue', map: 'View Map', rsvp: 'Kindly RSVP by ', rsvpTbc: 'RSVP details to follow', gift: 'Send a Gift', locale: 'en-MY' },
    ms: { kicker: 'Jemputan Perkahwinan', bride: 'Pengantin Perempuan', groom: 'Pengantin Lelaki', tbc: 'Tarikh akan dimaklumkan', venue: 'Tempat', map: 'Lihat Peta', rsvp: 'Sila sahkan kehadiran sebelum ', rsvpTbc: 'Butiran RSVP akan dimaklumkan', gift: 'Hantar Hadiah', locale: 'ms-MY' }
  };
  var INV_TYPES = {
    en: ['Wedding Reception', 'Akad Nikah', 'Akad Nikah & Reception', 'Sanding Ceremony', 'Engagement Ceremony', 'Thanksgiving Ceremony'],
    ms: ['Majlis Resepsi', 'Akad Nikah', 'Akad Nikah & Resepsi', 'Majlis Sanding', 'Majlis Pertunangan', 'Majlis Kesyukuran']
  };
  var INV_MSG = {
    en: 'With heartfelt gratitude, we warmly invite you to celebrate the wedding of our beloved children.',
    ms: 'Dengan penuh kesyukuran, kami menjemput Dato\' / Datin / Tuan / Puan / Encik / Cik ke majlis perkahwinan anakanda kami.'
  };
  function invDate(iso, L) {
    if (!iso) return '';
    var x = new Date(iso + 'T00:00:00'); if (isNaN(x)) return iso;
    return x.toLocaleDateString(L.locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  /* Only pictures and links that cannot run code are put on the page */
  function safeImg(u) {
    u = String(u || '');
    if (/^https:\/\/[a-z0-9.-]+\/[^"'<>\s\\]*$/i.test(u) && /\.supabase\.co\/storage\/v1\/object\//.test(u)) return u;
    if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/.test(u)) return u;
    if (/^data:image\/svg\+xml;utf8,[^"'<>\s\\]+$/.test(u)) return u;
    if (/^[a-z0-9_\/-]+\.(png|jpe?g|webp|svg)$/i.test(u)) return u;
    return '';
  }
  function safeLink(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s"'<>\\]+$/i.test(u) ? u : ''; }
  function renderInvitation(t, d) {
    var L = INV_L[d.lang === 'ms' ? 'ms' : 'en'];
    var style = '--inv-bg:' + t.bg + ';--inv-ink:' + t.ink + ';--inv-accent:' + t.ac + ';';
    if (t.motif) style += 'background-image:' + bg(t.motif, t.m1, t.m2, t.ac) + ';';
    var names = '<span>' + esc(d.bride || L.bride) + '</span><i>&amp;</i><span>' + esc(d.groom || L.groom) + '</span>';
    return '<div class="inv ' + t.cls + '" style="' + style + '">' + (t.deco || '') + '<div class="inv-inner">' +
      '<div class="inv-kicker">' + esc(d.type || L.kicker) + '</div>' +
      (safeImg(d.photo) ? '<img class="inv-photo" src="' + esc(safeImg(d.photo)) + '" alt="Couple photo">' : '') +
      (d.parents ? '<div class="inv-parents">' + esc(d.parents) + '</div>' : '') +
      '<h2 class="inv-names">' + names + '</h2>' +
      (d.message ? '<div class="inv-msg">' + esc(d.message) + '</div>' : '') +
      '<div class="inv-date">' + esc(invDate(d.date, L) || L.tbc) + (d.time ? '<br><small style="font-size:.65em;font-weight:400">' + esc(d.time) + '</small>' : '') + '</div>' +
      '<div class="inv-venue"><b>' + esc(d.venue || L.venue) + '</b>' + esc(d.address || '') + '</div>' +
      (safeLink(d.map) ? '<a class="inv-map" href="' + esc(safeLink(d.map)) + '" target="_blank" rel="noopener">' + L.map + '</a>' : '') +
      '<div class="inv-rsvp">' + (d.rsvp ? L.rsvp + esc(invDate(d.rsvp, L)) : L.rsvpTbc) + (d.phone ? '<br>' + esc(d.phone) : '') + '</div>' +
      (d.gift ? '<button type="button" class="inv-gift">' + L.gift + '</button>' : '') +
      '</div></div>';
  }
  function templateCard(t) {
    return '<article class="card tpl-card"><div class="tpl-stage">' + renderInvitation(t, SAMPLE_INV) + '</div>' +
      '<div class="body"><span class="tag">' + esc(t.style) + '</span><h3>' + esc(t.name) + '</h3><p>' + esc(t.desc) + '</p>' +
      '<div class="actions"><button class="btn btn-sm" data-preview="' + t.id + '">Preview</button><a class="btn btn-sm btn-primary" href="invitation-editor.html?t=' + t.id + '">Use This Template</a></div></div></article>';
  }
  function bindPreview(root) {
    $$('[data-preview]', root || document).forEach(function (b) {
      b.addEventListener('click', function () {
        var t = getTemplate(b.getAttribute('data-preview'));
        modal('<h3 style="margin-bottom:.3rem">' + esc(t.name) + '</h3><p class="meta" style="margin-bottom:1rem">' + esc(t.style) + ' &middot; sample content</p>' +
          '<div style="max-width:340px;margin:0 auto;font-size:.85rem">' + renderInvitation(t, SAMPLE_INV) + '</div>' +
          '<div class="btn-row mt" style="justify-content:center"><a class="btn btn-primary" href="invitation-editor.html?t=' + t.id + '">Use This Template</a></div>');
      });
    });
  }
  /* Live vendors can serve many states and districts */
  function serves(v, st, di) {
    if (!v.areas) return (!st || v.state === st) && (!di || v.district === di);
    return v.areas.some(function (a) { return (!st || a.state === st) && (!di || a.district === di); });
  }
  function placeText(v) {
    if (!v.areas) return v.district + ', ' + v.state;
    var sts = []; v.areas.forEach(function (a) { if (sts.indexOf(a.state) < 0) sts.push(a.state); });
    if (!sts.length) return 'Malaysia';
    if (sts.length === 1) { var n = v.areas.length; return n === 1 ? v.district + ', ' + v.state : v.state + ' (' + n + ' districts)'; }
    return 'Serves ' + sts.slice(0, 2).join(', ') + (sts.length > 2 ? ' +' + (sts.length - 2) + ' more' : '');
  }
  function socialUrl(k, val) {
    if (!val) return '';
    val = String(val).trim();
    if (/^https?:\/\//i.test(val)) return val;
    var h = val.replace(/^@/, '');
    if (k === 'ig') return 'https://instagram.com/' + h;
    if (k === 'tt') return 'https://www.tiktok.com/@' + h;
    if (k === 'fb') return 'https://' + (/facebook\.com/i.test(h) ? h : 'facebook.com/' + h);
    return 'https://' + h;
  }

  function vendorCard(v) {
    var c = catStyle(v.cat);
    var imgDiv = v.cover ? '<div class="img photo" style="--ph:url(&quot;' + esc(v.cover) + '&quot;)">' : '<div class="img" style="background-image:' + bg(c.motif, c.c1, c.c2) + '">';
    return '<article class="card">' + imgDiv +
      (v.featured ? '<span class="pill" style="position:absolute;top:12px;left:12px;background:var(--gold)">Featured</span>' : '') + '</div>' +
      '<div class="body"><span class="tag">' + esc(v.cat) + '</span><h3>' + esc(v.name) + '</h3><div class="meta">&#9679; ' + esc(placeText(v)) + '</div>' +
      '<div class="meta"><b style="color:var(--ink)">From ' + rm(vendorFrom(v)) + '</b>' + (window.TD && TD.responseStats(v.id).label ? ' &middot; ' + esc(TD.responseStats(v.id).label) : '') + '</div>' +
      (v.live ? '' : '<span class="sample-note">Sample listing &ndash; fictional business</span>') +
      '<div class="actions"><a class="btn btn-sm btn-primary" href="vendor-profile.html?id=' + v.id + '">View Profile</a></div></div></article>';
  }
  function vendorAd(v) {
    var c = catStyle(v.cat);
    return '<article class="card ad-card"><div class="img" style="background-image:' + bg(c.motif, c.c1, c.c2) + '"><span class="pill" style="position:absolute;top:12px;left:12px">Featured</span></div>' +
      '<div class="body"><span class="tag">' + esc(v.cat) + '</span><h3>' + esc(v.name) + '</h3><div class="meta">&#9679; ' + esc(v.district) + ', ' + esc(v.state) + '</div>' +
      '<div class="ad-price">From <b>' + rm(vendorFrom(v)) + '</b></div>' +
      '<div class="actions"><a class="btn btn-sm btn-primary" href="vendor-profile.html?id=' + v.id + '">View Profile</a></div></div></article>';
  }
  var CAT_ICONS = {
    'Wedding Planner': '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4"/><path d="M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    'Venue': '<path d="M3 21h18M5 21V11h14v10M4 11l8-6.5L20 11"/><path d="M9.5 21v-5a2.5 2.5 0 0 1 5 0v5"/>',
    'Catering': '<path d="M3 18h18M5 18a7 7 0 0 1 14 0M12 11V9M10 9h4"/><path d="M4 21h16"/>',
    'Decoration': '<circle cx="12" cy="6.6" r="2.6"/><circle cx="16.4" cy="9.8" r="2.6"/><circle cx="14.7" cy="14.9" r="2.6"/><circle cx="9.3" cy="14.9" r="2.6"/><circle cx="7.6" cy="9.8" r="2.6"/><circle cx="12" cy="11" r="1.1"/>',
    'Photographer': '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    'Videographer': '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',
    'Bridal Makeup': '<path d="M9 21h6v-8H9z"/><path d="M9 13V8.5L13 4l2 2.5V13"/><path d="M9 16.5h6"/>',
    'Bridal Boutique': '<path d="M9.5 3l1 4-3 3.5 2 1.5L5 21h14l-4.5-9 2-1.5-3-3.5 1-4"/><path d="M10.5 7h3"/>',
    'Wedding Attire': '<path d="M8 3l4 3.5L16 3l5 3-2 4.5-3-1.2V21H8V9.3l-3 1.2L3 6z"/><path d="M12 6.5V21"/>',
    'Wedding Gifts': '<rect x="4" y="10" width="16" height="11" rx="1"/><path d="M3 10h18M12 10v11"/><path d="M12 10c-1.5-4-6-4.5-6-1.5S12 10 12 10zM12 10c1.5-4 6-4.5 6-1.5S12 10 12 10z"/>',
    'Emcee': '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
    'Wedding Cake & Desserts': '<path d="M4 21h16M5 21v-6h14v6M7 15v-4h10v4"/><path d="M12 11V8"/><path d="M12 6.5c-.9-.9 0-2.3 0-3.5.9 1.2 1 2.6 0 3.5z"/>',
    _: '<path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z"/>'
  };
  function articleCard(a) {
    return '<article class="card' + (a.photo ? ' has-photo' : '') + '"><div class="img" style="' + (a.photo ? '--photo:url(' + a.photo + ')' : 'background-image:' + bg(a.motif, a.c1, a.c2)) + '"></div><div class="body"><span class="tag">' + esc(a.cat) + '</span><h3>' + esc(a.title) + '</h3><p>' + esc(a.excerpt) + '</p>' +
      '<div class="actions"><a class="btn btn-sm" href="article.html?id=' + a.id + '">Read More</a></div></div></article>';
  }
  function fillSelect(sel, items, first) {
    sel.innerHTML = '<option value="">' + first + '</option>' + items.map(function (i) { return '<option value="' + esc(i) + '">' + esc(i) + '</option>'; }).join('');
  }
  function catNames() { return VENDOR_CATS.map(function (c) { return c.name; }); }
  function setupPanels() {
    var btns = $$('.side button[data-panel]');
    function show(id) {
      btns.forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-panel') === id); });
      $$('.panel').forEach(function (p) { p.classList.toggle('on', p.id === id); });
      window.scrollTo({ top: 0 });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-panel')); }); });
    if (btns.length) show(btns[0].getAttribute('data-panel'));
    $$('[data-goto]').forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-goto')); }); });
  }


  /* ---------- money gift + demo checkout ---------- */
  function sampleQR(seed) {
    var h = 2166136261, i, x, y, n = 25, cells = '';
    String(seed).split('').forEach(function (ch) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); });
    function rnd() { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }
    function finder(ox, oy) { return (x >= ox && x < ox + 7 && y >= oy && y < oy + 7); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) {
      var on;
      if (finder(0, 0) || finder(n - 7, 0) || finder(0, n - 7)) {
        var ox = x < 8 ? 0 : n - 7, oy = y < 8 ? 0 : n - 7, a = x - ox, b = y - oy;
        on = (a === 0 || a === 6 || b === 0 || b === 6) || (a >= 2 && a <= 4 && b >= 2 && b <= 4);
      } else if ((x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9)) on = false;
      else on = rnd() > 0.52;
      if (on) cells += "<rect x='" + x + "' y='" + y + "' width='1' height='1'/>";
    }
    var svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='-2 -2 29 29'><rect x='-2' y='-2' width='29' height='29' fill='#fff'/><g fill='#30312E'>" + cells + "</g></svg>";
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg).replace(/'/g, '%27');
  }
  function openGiftModal() {
    var g = window.THEIDO_GIFT || { qrs: [] };
    modal('<h3>Send a Money Gift</h3><p style="margin:.4rem 0">Scan any QR code below with your banking or e-wallet app. Your gift goes directly to the couple. THEIDO does not process or hold gift money.</p>' +
      '<div class="qr-grid">' + (g.qrs.length ? g.qrs.map(function (q) { return '<div class="qr-card"><img src="' + esc(safeImg(q.img)) + '" alt="QR code"><b>' + esc(q.label || 'QR code') + '</b><span>' + esc(q.account || '') + '</span></div>'; }).join('') : '<p>No QR codes added yet.</p>') + '</div>' +
      '<p class="hint">Demo: sample QR codes are placeholders and cannot be scanned.</p>');
  }
  /* Demo checkout. In production, replace the body of pay() with a redirect to the
     chosen gateway (e.g. Billplz, ToyyibPay, SenangPay or Stripe with FPX) and
     confirm payment on the server via webhook before unlocking anything. */
  function demoCheckout(o) {
    modal('<h3>Checkout</h3><div class="alert" style="margin-top:.8rem">Demo checkout only. No payment is taken. In the live product this connects to a Malaysian payment gateway.</div>' +
      '<div class="order"><div><b>' + esc(o.title) + '</b><span>' + esc(o.desc || '') + '</span></div><strong>' + rm(o.amount) + '</strong></div>' +
      '<div class="pay-opts"><label><input type="radio" name="pay" checked> FPX Online Banking</label><label><input type="radio" name="pay"> Credit / Debit Card</label><label><input type="radio" name="pay"> DuitNow QR / E-wallet</label></div>' +
      '<button class="btn btn-primary btn-block" id="pay-now" type="button">Pay ' + rm(o.amount) + ' (Demo)</button>');
    $('#pay-now').addEventListener('click', function () {
      var b = this; b.disabled = true; b.textContent = 'Processing…';
      setTimeout(function () {
        var ref = 'TD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
        modal('<div class="center"><div style="font-size:2.6rem;color:var(--sage-d)">&#10003;</div><h3>Payment successful (demo)</h3><p style="margin:.6rem 0">' + esc(o.title) + ' &middot; ' + rm(o.amount) + '<br>Reference: <b>' + ref + '</b></p><p class="hint">No real money was charged.</p><button class="btn btn-primary" id="pay-done" style="margin-top:1rem">Continue</button></div>');
        $('#pay-done').addEventListener('click', function () { closeModal(); if (o.onPaid) o.onPaid(ref); });
      }, 1200);
    });
  }

  /* ---------- pages ---------- */
  var pages = {};

  pages.home = function () {
    $('#hero-visual').style.backgroundImage = bg('arch', '#3B2F63', '#E08DB0', '#FFF4FA');
    $('#hero-inv1').innerHTML = renderInvitation(getTemplate('batik-kain'), SAMPLE_INV);
    $('#hero-inv2').innerHTML = renderInvitation(getTemplate('batik-nila'), SAMPLE_INV);
    $('#feat-1').style.backgroundImage = bg('floral', '#F8F3FF', '#E9DDFB', '#9B8CFF');
    $('#feat-2').style.backgroundImage = bg('arch', '#FDF1F5', '#F2C4D5', '#FFFFFF');
    $('#feat-3').style.backgroundImage = bg('dots', '#9B8CFF', '#F0A3BF', '#FFFFFF');
    $('#ib-2d-count').textContent = TEMPLATES.length + ' designs, more coming';
    $('#home-cats').innerHTML = VENDOR_CATS.map(function (c, i) {
      return '<a class="cat-ic" href="vendors.html?cat=' + encodeURIComponent(c.name) + '"><span class="ci ci' + (i % 4) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + (CAT_ICONS[c.name] || CAT_ICONS._) + '</svg></span><b>' + esc(c.name) + '</b></a>';
    }).join('');
    fillSelect($('#hs-state'), Object.keys(STATES), 'All States');
    fillSelect($('#hs-cat'), catNames(), 'All Categories');
    $('#home-search').addEventListener('submit', function (e) {
      e.preventDefault();
      var p = new URLSearchParams();
      if ($('#hs-q').value) p.set('q', $('#hs-q').value);
      if ($('#hs-state').value) p.set('state', $('#hs-state').value);
      if ($('#hs-cat').value) p.set('cat', $('#hs-cat').value);
      location.href = 'vendors.html?' + p.toString();
    });
    /* featured spots rotate daily: in a real launch these are the vendors who paid for that day */
    var pool = VENDORS.slice(), day = Math.floor((Date.now() + 8 * 3600e3) / 864e5), start = day % pool.length;
    var order = pool.slice(start).concat(pool.slice(0, start));
    var spot = order[0], sc = catStyle(spot.cat);
    $('#home-spot').innerHTML = '<a class="spot" href="vendor-profile.html?id=' + spot.id + '"><div class="spot-img" style="--c1:' + sc.c1 + ';--c2:' + sc.c2 + '"><span class="pill">Vendor of the Day</span></div>' +
      '<div class="spot-body"><span class="tag">' + esc(spot.cat) + '</span><h3>' + esc(spot.name) + '</h3><div class="meta">&#9679; ' + esc(spot.district) + ', ' + esc(spot.state) + '</div>' +
      '<div class="spot-price">From <b>' + rm(vendorFrom(spot)) + '</b></div><span class="btn btn-primary btn-sm">View Profile</span>' +
      '<small class="spot-date">Featured on ' + new Date(day * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + '</small></div></a>';
    $('#home-vendors').innerHTML = order.slice(1, 9).map(vendorAd).join('');
    $('#home-articles').innerHTML = ARTICLES.map(articleCard).join('');
  };

  pages.invitations = function () {
    var grid = $('#tpl-grid'), q = $('#tpl-q'), chips = $('#tpl-chips'), cur = 'All';
    var styles = ['All'].concat(TEMPLATES.map(function (t) { return t.style; }));
    chips.innerHTML = styles.map(function (s) { return '<button class="chip' + (s === 'All' ? ' on' : '') + '" data-s="' + esc(s) + '">' + esc(s) + '</button>'; }).join('');
    function draw() {
      var term = q.value.trim().toLowerCase();
      var list = TEMPLATES.filter(function (t) { return (cur === 'All' || t.style === cur) && (!term || (t.name + t.style + t.desc).toLowerCase().indexOf(term) > -1); });
      grid.innerHTML = list.length ? list.map(templateCard).join('') : '<div class="empty">No templates match your search. Try another style.</div>';
      bindPreview(grid);
    }
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      cur = b.getAttribute('data-s'); $$('.chip', chips).forEach(function (c) { c.classList.toggle('on', c === b); }); draw();
    });
    q.addEventListener('input', draw); draw();
  };

  pages.editor = function () {
    var IL = window.InviteLive, pre = IL && IL.preload, live = !!IL;
    var t = getTemplate(pre ? pre.templateId : (param('t') || 'minimalist'));
    var form = $('#inv-form'), prev = $('#inv-preview'), photo = '', unlocked = false;
    try { unlocked = sessionStorage.getItem('theido_gift') === '1'; } catch (e) {}
    var qrs = []; for (var n = 0; n < MONEY_GIFT.minSlots; n++) qrs.push({ label: '', account: '', img: '' });
    /* Live: the invitation saved in the couple's account, or the unsaved work kept while they logged in */
    var inv = pre ? { dbId: pre.dbId, slug: pre.slug, templateId: pre.templateId, lang: pre.lang, published: pre.published } : { templateId: t.id, lang: 'en', published: false };
    var saved = pre ? pre.data : null;
    if (!saved && live) { try { var kept = JSON.parse(sessionStorage.getItem('theido_2d_draft') || 'null'); if (kept && kept.templateId === t.id) { saved = kept.data; inv.lang = kept.lang; } } catch (e) {} }
    if (saved) {
      photo = saved.photo || '';
      if (saved.gift) { if (saved.gift.enabled) unlocked = true; saved.gift.qrs.forEach(function (x, i) { qrs[i] = { label: x.label, account: x.account, img: x.img }; }); }
    }
    if (live && IL.notFound && param('i')) setTimeout(function () { toast('That invitation was not found in your account. You are starting a new one.'); }, 400);
    $('#tpl-name').textContent = t.name + ' (' + t.style + ')';
    var defaults = { bride: SAMPLE_INV.bride, groom: SAMPLE_INV.groom, parents: SAMPLE_INV.parents, type: SAMPLE_INV.type, date: SAMPLE_INV.date, time: SAMPLE_INV.time, venue: SAMPLE_INV.venue, address: SAMPLE_INV.address, map: '', message: SAMPLE_INV.message, rsvp: SAMPLE_INV.rsvp, phone: SAMPLE_INV.phone };
    function fillTypes(lang, cur) {
      var list = INV_TYPES[lang].slice(); if (cur && list.indexOf(cur) < 0) list.unshift(cur);
      form.elements.type.innerHTML = list.map(function (x) { return '<option' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join('');
    }
    if (saved) Object.keys(defaults).forEach(function (k) { if (saved.fields[k] != null) defaults[k] = saved.fields[k]; });
    else if (live && IL.me && IL.me.role === 'couple' && window.TD) { try { var w = TD.db().wedding; if (w && w.setupDone && w.email === IL.me.email) { defaults.bride = w.bride || defaults.bride; defaults.groom = w.groom || defaults.groom; } } catch (e) {} }
    form.elements.lang.value = inv.lang === 'ms' ? 'ms' : 'en';
    fillTypes(form.elements.lang.value, defaults.type);
    /* Real accounts start a new invitation with empty details; the sample wording is shown as a grey example */
    if (live && !saved) ['parents', 'date', 'time', 'venue', 'address', 'rsvp', 'phone'].forEach(function (k) { var el = form.elements[k]; if (el && el.type !== 'date') el.placeholder = 'e.g. ' + String(defaults[k] || '').replace(/\n/g, ' '); defaults[k] = ''; });
    Object.keys(defaults).forEach(function (k) { if (form.elements[k]) form.elements[k].value = defaults[k]; });
    form.elements.lang.addEventListener('change', function () {
      var nw = form.elements.lang.value, old = nw === 'ms' ? 'en' : 'ms', ti = INV_TYPES[old].indexOf(form.elements.type.value);
      fillTypes(nw, ti >= 0 ? INV_TYPES[nw][ti] : form.elements.type.value);
      if (form.elements.message.value === INV_MSG[old]) form.elements.message.value = INV_MSG[nw];
      draw(); toast(nw === 'ms' ? 'Kad kini dalam Bahasa Melayu.' : 'The card is now in English.');
    });
    function filled() { return qrs.filter(function (q) { return q.img; }); }
    function data() { var d = {}; Object.keys(defaults).forEach(function (k) { d[k] = form.elements[k].value; }); d.lang = form.elements.lang.value; d.photo = photo; d.gift = unlocked && filled().length > 0; return d; }
    function draw() { window.THEIDO_GIFT = { qrs: unlocked ? filled() : [] }; prev.innerHTML = renderInvitation(t, data()); }
    function renderGift() {
      $('#gift-locked').style.display = unlocked ? 'none' : 'block';
      $('#gift-unlocked').style.display = unlocked ? 'block' : 'none';
      $('#qr-list').innerHTML = qrs.map(function (q, i) {
        return '<div class="qr-slot" data-i="' + i + '"><div class="qr-thumb"' + (q.img ? ' style="background-image:url(\'' + q.img + '\')"' : '') + '>' + (q.img ? '' : 'QR ' + (i + 1)) + '</div><div>' +
          '<input type="text" data-f="label" placeholder="e.g. Maybank / Touch \'n Go" value="' + esc(q.label) + '">' +
          '<input type="text" data-f="account" placeholder="Account holder name" value="' + esc(q.account) + '">' +
          '<div class="qr-btns"><label class="btn btn-sm">Upload QR<input type="file" accept="image/*" data-f="file" hidden></label><button type="button" class="btn btn-sm" data-sample="' + i + '">Use sample</button></div></div></div>';
      }).join('');
      $('#qr-add').style.display = qrs.length >= MONEY_GIFT.maxQr ? 'none' : '';
      $('#qr-status').textContent = filled().length + ' of ' + qrs.length + ' QR codes added (up to ' + MONEY_GIFT.maxQr + ')';
    }
    form.addEventListener('input', function (e) {
      var f = e.target.getAttribute('data-f'), slot = e.target.closest('.qr-slot');
      if (slot && (f === 'label' || f === 'account')) qrs[+slot.getAttribute('data-i')][f] = e.target.value;
      draw();
    });
    $('#qr-list').addEventListener('change', function (e) {
      if (e.target.getAttribute('data-f') !== 'file' || !e.target.files[0]) return;
      var i = +e.target.closest('.qr-slot').getAttribute('data-i');
      if (live) { IL.shrink(e.target.files[0], true).then(function (u) { qrs[i].img = u; renderGift(); draw(); }, function (er) { toast(er.message); }); return; }
      var r = new FileReader();
      r.onload = function () { qrs[i].img = r.result; renderGift(); draw(); };
      r.readAsDataURL(e.target.files[0]);
    });
    $('#qr-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-sample]'); if (!b) return;
      var i = +b.getAttribute('data-sample'); qrs[i].img = sampleQR((qrs[i].label || 'qr') + i); renderGift(); draw();
    });
    $('#qr-add').addEventListener('click', function () { if (qrs.length < MONEY_GIFT.maxQr) { qrs.push({ label: '', account: '', img: '' }); renderGift(); } });
    $('#gift-unlock').addEventListener('click', function () {
      demoCheckout({ title: 'Money Gift Add-on', desc: 'One-time fee for this invitation', amount: MONEY_GIFT.price, onPaid: function () {
        unlocked = true; try { sessionStorage.setItem('theido_gift', '1'); } catch (e) {} renderGift(); draw(); toast('Money Gift unlocked. Add your QR codes below.');
      } });
    });
    $('#gift-reset').addEventListener('click', function () { unlocked = false; try { sessionStorage.removeItem('theido_gift'); } catch (e) {} renderGift(); draw(); toast('Demo reset: add-on locked again.'); });
    function photoBtn() { $('#photo-rm').style.display = photo ? '' : 'none'; }
    form.elements.photo.addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) { photo = ''; draw(); photoBtn(); return; }
      if (live) { IL.shrink(f).then(function (u) { photo = u; draw(); photoBtn(); }, function (er) { toast(er.message); }); return; }
      var r = new FileReader(); r.onload = function () { photo = r.result; draw(); photoBtn(); }; r.readAsDataURL(f);
    });
    $('#photo-rm').addEventListener('click', function () { photo = ''; form.elements.photo.value = ''; draw(); photoBtn(); });
    photoBtn();
    renderGift(); draw();
    $('#btn-preview').addEventListener('click', function () {
      modal('<h3 style="margin-bottom:1rem">Invitation Preview</h3><div style="max-width:360px;margin:0 auto;font-size:.95rem">' + renderInvitation(t, data()) + '</div>');
    });
    if (live) { liveEditor(); return; }
    $('#btn-publish').addEventListener('click', function () {
      var d = data();
      if (!d.bride.trim() || !d.groom.trim()) { toast('Please enter the bride\'s and groom\'s names first.'); return; }
      var slug = (d.bride.split(' ').pop() + '-' + d.groom.split(' ').pop()).toLowerCase().replace(/[^a-z0-9-]/g, '');
      modal('<div class="center"><div style="font-size:2.6rem;color:var(--sage-d)">&#10003;</div><h3>Your invitation is ready (demo)</h3>' +
        '<p style="margin:.6rem 0">This is a prototype. The link below is a <b>demo link</b> and does <b>not</b> create a permanent public invitation.</p>' +
        '<div class="demo-link">https://theido.demo/i/' + esc(slug) + '-demo</div>' +
        '<p class="hint">Money Gift: ' + (d.gift ? 'enabled with ' + filled().length + ' QR code(s)' : (unlocked ? 'unlocked, no QR codes added yet' : 'not added (RM19.90 add-on)')) + '</p>' +
        '<div class="btn-row" style="justify-content:center;margin-top:1rem"><button class="btn btn-primary" id="copy-demo">Copy Demo Link</button><a class="btn" href="couple-dashboard.html">View Demo Dashboard</a></div></div>');
      var c = $('#copy-demo');
      if (c) c.addEventListener('click', function () {
        var txt = 'https://theido.demo/i/' + slug + '-demo';
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function () {});
        toast('Demo link copied.');
      });
    });

    /* ---------- live: save to the couple's account ---------- */
    function liveEditor() {
      $('#photo-hint').textContent = 'Resized automatically and uploaded when you save. Guests will see it on your invitation.';
      $('#btn-save').style.display = '';
      function record() {
        var d = data();
        var fields = {}; Object.keys(defaults).forEach(function (k) { fields[k] = d[k]; });
        return { fields: fields, photo: photo, gift: { enabled: unlocked && filled().length > 0, qrs: qrs.map(function (q) { return { label: q.label, account: q.account, img: q.img }; }) } };
      }
      function status() {
        $('#pub-note').innerHTML = !inv.dbId ? 'Not saved yet. Save a draft to keep working later, or publish to get a link for your guests.'
          : inv.published ? '<span class="pill ok">Published</span> Guests can open your link. Changes show after you click Publish again.'
          : '<span class="pill warn">Draft</span> Only you can see this until you publish.';
        $('#btn-publish').textContent = inv.published ? 'Update Published Invitation' : 'Publish Invitation';
        $('#live-box').innerHTML = inv.dbId ? '<div class="btn-row" style="justify-content:center;margin-top:.4rem">' +
          (inv.published ? '<button class="btn btn-sm" type="button" id="lv-link">Share Link</button>' : '') +
          '<button class="btn btn-sm" type="button" id="lv-resp">Guest Replies</button>' +
          (inv.published ? '<button class="btn btn-sm" type="button" id="lv-unpub">Unpublish</button>' : '') + '</div>' : '';
        var l = $('#lv-link'); if (l) l.onclick = share;
        var rp = $('#lv-resp'); if (rp) rp.onclick = replies;
        var up = $('#lv-unpub'); if (up) up.onclick = function () {
          if (!window.confirm('Unpublish this invitation? Guests will no longer be able to open the link.')) return;
          IL.unpublish(inv).then(function () { toast('Invitation unpublished.'); status(); }, function (er) { toast(er.message); });
        };
      }
      function share() {
        var url = IL.linkFor(inv.slug), d = data();
        var msg = (d.lang === 'ms' ? 'Assalamualaikum. Dengan segala hormatnya kami menjemput anda ke majlis perkahwinan kami. Sila buka jemputan di sini: ' : 'Assalamualaikum. You are warmly invited to our wedding. Please open the invitation here: ') + url;
        modal('<div class="center"><div style="font-size:2.6rem;color:var(--sage-d)">&#10003;</div><h3>Your invitation is live</h3><p style="margin:.6rem 0">Share this link with your guests. They can RSVP and leave wishes, and you will see the replies here and in your dashboard.</p>' +
          '<div class="demo-link">' + esc(url) + '</div>' +
          '<div class="btn-row" style="justify-content:center;margin-top:1rem"><button class="btn" id="lv-copy">Copy Link</button><a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">Send on WhatsApp</a><a class="btn" target="_blank" rel="noopener" href="' + esc(url) + '">Open</a></div></div>');
        $('#lv-copy').addEventListener('click', function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { toast('Link copied.'); }, function () { toast('Please copy the link above.'); }); });
      }
      function replies() {
        modal('<h3>Guest Replies</h3><p class="hint">Loading…</p>', true);
        IL.responses(inv).then(function (r) {
          var going = r.rsvps.filter(function (x) { return x.attending; }), pax = going.reduce(function (a, x) { return a + (x.pax || 0); }, 0);
          var when = function (x) { return new Date(x.created_at).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }); };
          modal('<h3>Guest Replies</h3><p style="margin:.4rem 0 1rem"><b>' + pax + '</b> guests attending from ' + going.length + ' replies. ' + (r.rsvps.length - going.length) + ' cannot attend.</p>' +
            (r.rsvps.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>Name</th><th>Reply</th><th>Guests</th><th>Message</th><th>Date</th></tr></thead><tbody>' +
              r.rsvps.map(function (x) { return '<tr><td>' + esc(x.guest_name) + '</td><td>' + (x.attending ? '<span class="pill ok">Attending</span>' : '<span class="pill">Not attending</span>') + '</td><td>' + (x.attending ? x.pax : '-') + '</td><td>' + esc(x.message || '') + '</td><td>' + when(x) + '</td></tr>'; }).join('') +
              '</tbody></table></div>' : '<p class="hint">No RSVPs yet.</p>') +
            (r.wishes.length ? '<h4 style="margin:1.2rem 0 .4rem">Wishes</h4>' + r.wishes.map(function (x) { return '<p><b>' + esc(x.guest_name) + '</b>: ' + esc(x.message) + '</p>'; }).join('') : ''), true);
        }, function (er) { modal('<h3>Guest Replies</h3><p>' + esc(er.message) + '</p>'); });
      }
      function needLogin() {
        try { sessionStorage.setItem('theido_2d_draft', JSON.stringify({ templateId: t.id, lang: form.elements.lang.value, data: record() })); } catch (e) { }
        var next = 'invitation-editor.html?t=' + encodeURIComponent(t.id);
        modal('<div class="center"><h3>Log in to save your invitation</h3><p style="margin:.6rem 0 1.2rem">Your invitation is saved to your THEIDO couple account so you can edit it later and see guest replies. Your work on this page is kept while you log in.</p>' +
          '<div class="btn-row" style="justify-content:center"><a class="btn btn-primary" href="login.html?next=' + encodeURIComponent(next) + '">Log In</a><a class="btn" href="register.html">Create Account</a></div></div>');
      }
      async function go(publish, btn) {
        var d = data();
        if (!IL.me) { needLogin(); return; }
        if (IL.me.role !== 'couple') { toast('Please log in with a couple account to save invitations.'); return; }
        if (!d.bride.trim() || !d.groom.trim()) { toast('Please enter the bride\'s and groom\'s names first.'); return; }
        if (d.map && !IL.safeLink(d.map)) { toast('The Google Maps link must start with https://'); return; }
        var label = btn.textContent; btn.disabled = true; btn.textContent = 'Saving…';
        try {
          inv.lang = d.lang; inv.data = record();
          await IL.save(inv, publish);
          photo = inv.data.photo; inv.data.gift.qrs.forEach(function (x, i) { qrs[i].img = x.img; });
          try { sessionStorage.removeItem('theido_2d_draft'); } catch (e) { }
          if (history.replaceState) history.replaceState(null, '', 'invitation-editor.html?i=' + encodeURIComponent(inv.slug));
          status();
          if (publish) share(); else toast('Draft saved to your account.');
        } catch (er) { toast('Could not save. ' + (er.message || er)); }
        btn.disabled = false; btn.textContent = inv.published ? 'Update Published Invitation' : label;
        if (btn.id === 'btn-save') btn.textContent = 'Save Draft';
      }
      $('#btn-save').addEventListener('click', function () { go(false, $('#btn-save')); });
      $('#btn-publish').addEventListener('click', function () { go(true, $('#btn-publish')); });
      status();
    }
  };

  pages.vendors = function () {
    var F = { q: $('#f-q'), cat: $('#f-cat'), state: $('#f-state'), dist: $('#f-dist'), sort: $('#f-sort'), date: $('#f-date'), budget: $('#f-budget') };
    F.budget.innerHTML = BUDGET_RANGES.map(function (b) { return '<option value="' + b[0] + '">' + b[1] + '</option>'; }).join('');
    F.date.min = TD.isoDay(TD.now());
    function inBudget(v) { if (!F.budget.value) return true; var r = F.budget.value.split('-').map(Number); return vendorPackages(v).some(function (p) { return p.price >= r[0] && p.price <= r[1]; }); }
    fillSelect(F.cat, catNames(), 'All Categories');
    fillSelect(F.state, Object.keys(STATES), 'All States');
    function fillDist() { fillSelect(F.dist, F.state.value ? STATES[F.state.value] : [], 'All Districts'); F.dist.disabled = !F.state.value; }
    F.q.value = param('q') || ''; F.cat.value = param('cat') || ''; F.state.value = param('state') || ''; fillDist();
    function draw() {
      var term = F.q.value.trim().toLowerCase();
      var list = VENDORS.filter(function (v) {
        return (!F.cat.value || v.cat === F.cat.value) && serves(v, F.state.value, F.dist.value) &&
          (!F.date.value || TD.isAvailable(v.id, F.date.value)) && inBudget(v) &&
          (!term || (v.name + v.cat + v.desc + v.state + v.district + (v.areas ? v.areas.map(function (a) { return a.state + a.district; }).join('') : '')).toLowerCase().indexOf(term) > -1);
      });
      var s = F.sort.value;
      list.sort(function (a, b) {
        if (s === 'name') return a.name.localeCompare(b.name);
        if (s === 'location') return (a.state + a.district).localeCompare(b.state + b.district);
        return (b.featured - a.featured) || ((b.live ? 1 : 0) - (a.live ? 1 : 0)) || a.name.localeCompare(b.name);
      });
      $('#v-count').textContent = list.length + ' vendor' + (list.length === 1 ? '' : 's') + ' found' + (F.date.value ? ' available on ' + TD.fmtLongDate(F.date.value) : '');
      $('#v-grid').innerHTML = list.length ? list.map(function (v) { return vendorCard(v).replace('View Profile', 'View Details').replace('vendor-profile.html?id=' + v.id, 'vendor-profile.html?id=' + v.id + (F.date.value ? '&amp;date=' + F.date.value : '')); }).join('') : '<div class="empty">No vendors match your filters yet. Try a different category or location.</div>';
    }
    F.state.addEventListener('change', function () { fillDist(); draw(); });
    F.date.value = param('date') || ''; F.budget.value = param('budget') || '';
    ['q', 'cat', 'dist', 'sort', 'date', 'budget'].forEach(function (k) { F[k].addEventListener(k === 'q' ? 'input' : 'change', draw); });
    $('#f-reset').addEventListener('click', function () { F.q.value = ''; F.cat.value = ''; F.state.value = ''; F.date.value = ''; F.budget.value = ''; fillDist(); F.sort.value = 'featured'; draw(); });
    draw();
  };

  pages.vendorProfile = function () {
    var v = getVendor(param('id')) || VENDORS[0], c = catStyle(v.cat), pk = vendorPackages(v), rs = TD.responseStats(v.id);
    document.title = v.name + ' – THEIDO';
    var cov = $('#vp-cover');
    if (v.cover) { cov.style.setProperty('--ph', 'url("' + v.cover + '")'); cov.classList.add('photo'); }
    else cov.style.backgroundImage = bg(c.motif, c.c1, c.c2);
    var logo = $('#vp-logo');
    if (v.live) { var sn = document.querySelector('.vend-head .sample-note'); if (sn) { if (sn.previousSibling && sn.previousSibling.nodeType === 3) sn.previousSibling.textContent = ' '; sn.remove(); } }
    if (v.logo) { logo.style.setProperty('--ph', 'url("' + v.logo + '")'); logo.classList.add('photo'); logo.textContent = ''; }
    else { logo.style.backgroundImage = bg('dots', c.c2, c.c1); logo.textContent = initials(v.name); }
    $('#vp-name').textContent = v.name; $('#vp-cat').textContent = v.cat;
    /* social media builds trust. Sample handles only: the links do not open real accounts in the demo */
    var slug = v.name.toLowerCase().replace(/[^a-z0-9]+/g, ''), SOC = {
      ig: ['Instagram', '@' + slug, '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'],
      fb: ['Facebook', v.name, '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/>'],
      tt: ['TikTok', '@' + slug + '.my', '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.6 2.4 4.4 5 4.6"/>'],
      web: ['Website', slug + '.com.my', '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.6 5.7 3.6 9s-1.1 6.3-3.6 9c-2.5-2.7-3.6-5.7-3.6-9S9.5 5.7 12 3z"/>']
    };
    var keys = ['ig', 'fb', 'tt', 'web'];
    if (v.live) {
      keys = keys.filter(function (k) { return v[k]; });
      keys.forEach(function (k) { SOC[k][1] = String(v[k]).replace(/^https?:\/\/(www\.)?/i, ''); SOC[k][3] = socialUrl(k, v[k]); });
      var link = function (k, inner, cls, extra) { return '<a class="' + cls + '" href="' + esc(SOC[k][3]) + '" target="_blank" rel="noopener"' + (extra || '') + '>' + inner + '</a>'; };
      $('#vp-socials').innerHTML = keys.map(function (k) { var x = SOC[k]; return link(k, '<span class="soc-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + x[2] + '</svg></span><span><b>' + x[0] + '</b><small>' + esc(x[1]) + '</small></span>', 'soc-card'); }).join('');
      $('#vp-soc-mini').innerHTML = keys.map(function (k) { var x = SOC[k]; return link(k, '<svg viewBox="0 0 24 24" aria-hidden="true">' + x[2] + '</svg>', '', ' aria-label="' + x[0] + '" title="' + x[0] + '"'); }).join('');
    } else {
    $('#vp-socials').innerHTML = keys.map(function (k) { var x = SOC[k]; return '<a class="soc-card" href="#" data-demo="Sample listing: social media links open the vendor\'s real accounts after launch."><span class="soc-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + x[2] + '</svg></span><span><b>' + x[0] + '</b><small>' + esc(x[1]) + '</small></span></a>'; }).join('');
    }
    if (!v.live) $('#vp-soc-mini').innerHTML = keys.map(function (k) { var x = SOC[k]; return '<a href="#" data-demo="Sample listing: social media links open the vendor\'s real accounts after launch." aria-label="' + x[0] + '" title="' + x[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + x[2] + '</svg></a>'; }).join('');
    $('#vp-loc').textContent = placeText(v);
    $('#vp-desc').textContent = v.live ? v.desc : v.desc + ' This is a fictional sample profile created for the THEIDO prototype.';
    if (v.live) {
      var byState = {}; v.areas.forEach(function (a) { (byState[a.state] = byState[a.state] || []).push(a.district); });
      var sv = $('#vp-services'); sv.previousElementSibling.textContent = 'Service Areas';
      sv.innerHTML = Object.keys(byState).map(function (st) { return '<li><b>' + esc(st) + '</b>: ' + esc(byState[st].join(', ')) + '</li>'; }).join('');
    } else {
      $('#vp-services').innerHTML = v.services.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    }
    $('#vp-packages').innerHTML = pk.map(function (p) {
      return '<div class="pkg"><div><b>' + esc(p.name) + '</b><p>' + esc(p.desc) + '</p></div><div class="pkg-r"><strong>' + rm(p.price) + '</strong><button class="btn btn-sm" type="button" data-enq-pkg="' + esc(p.name) + '">Enquire</button></div></div>';
    }).join('') + '<p class="hint">' + (v.live ? 'Typical prices for this category.' : 'Sample prices.') + ' The vendor confirms the final price in a formal quotation.</p>';
    $('#vp-address').textContent = placeText(v) + '. Full address is shared after booking.';
    var motifs = ['floral', 'arch', 'dots', 'lines', 'leaf', 'diamond'];
    $('#vp-gallery').innerHTML = motifs.map(function (m, i) { return '<div style="background-image:' + bg(m, i % 2 ? c.c2 : c.c1, i % 2 ? c.c1 : c.c2) + '"></div>'; }).join('');
    $('#vp-from').textContent = rm(vendorFrom(v));
    $('#vp-resp').textContent = rs.label || (rs.count ? 'Response time shown after 3 enquiries' : 'New on THEIDO');
    var dIn = $('#vp-date'); dIn.min = TD.isoDay(TD.now()); dIn.value = param('date') || '';
    function avail() {
      var o = $('#vp-avail'); if (!dIn.value) { o.innerHTML = ''; return; }
      o.innerHTML = TD.isAvailable(v.id, dIn.value) ? '<span class="pill ok">Likely available</span> <span class="hint">The vendor confirms when they reply.</span>' : '<span class="pill no">Marked as booked</span> <span class="hint">You can still send an availability enquiry.</span>';
    }
    dIn.addEventListener('change', avail); avail();
    $('#vp-enq').addEventListener('click', function () { enquiryModal(v, '', dIn.value); });
    /* Phones: keep Enquire Now in reach while scrolling */
    var stick = document.createElement('div'); stick.className = 'vp-sticky';
    stick.innerHTML = '<div><small>Packages from</small><b>' + rm(vendorFrom(v)) + '</b></div><button class="btn btn-primary" type="button">Enquire Now</button>';
    stick.querySelector('button').addEventListener('click', function () { enquiryModal(v, '', dIn.value); });
    document.body.appendChild(stick); document.body.classList.add('has-vp-sticky');
    $('#vp-packages').addEventListener('click', function (e) { var b = e.target.closest('[data-enq-pkg]'); if (b) enquiryModal(v, b.getAttribute('data-enq-pkg'), dIn.value); });
    $('#vp-related').innerHTML = VENDORS.filter(function (x) { return x.id !== v.id && (x.cat === v.cat || serves(x, v.state)); }).slice(0, 3).map(vendorCard).join('');
  };

  function enquiryModal(v, pkgName, date) {
    var db = TD.db(), me = db.me, w = db.wedding || {}, ev = (w.events || [])[0] || {};
    var pk = vendorPackages(v);
    /* Real accounts: use their own details, never the sample ones */
    var L = window.THEIDO_live, real = L && L.me;
    var myEmail = real ? (L.me.email || '') : me.email, myPhone = real ? (L.me.phone || '') : me.phone;
    var myName = w.bride || (real ? (L.me.full_name || '') : me.first);
    /* Suggest the budget set aside for this kind of vendor in the couple's plan */
    var bcat = (window.VENDOR_TO_BUDGET || {})[v.cat], bc = (w.cats || []).filter(function (c) { return c.name === bcat; })[0];
    var myBudget = bc && +bc.alloc ? Math.round(+bc.alloc) : '';
    modal('<h3>Enquire with ' + esc(v.name) + '</h3><p class="hint" style="margin:.3rem 0 1rem">Your enquiry and all replies stay inside THEIDO. The vendor gets a notification and replies in your Messages.</p>' +
      '<form id="enq-form" novalidate>' +
      '<div class="row2"><div class="field"><label for="eq-name">Name</label><input id="eq-name" required value="' + esc(myName) + '"></div>' +
      '<div class="field"><label for="eq-email">Email</label><input id="eq-email" type="email" required value="' + esc(myEmail) + '"></div></div>' +
      '<div class="row2"><div class="field"><label for="eq-phone">Contact number</label><input id="eq-phone" type="tel" required value="' + esc(myPhone) + '"><div class="hint">Not shown to the vendor before booking.</div></div>' +
      '<div class="field"><label for="eq-date">Wedding date</label><input id="eq-date" type="date" required min="' + TD.isoDay(TD.now()) + '" value="' + esc(date || ev.date || '') + '"></div></div>' +
      '<div class="field"><label for="eq-loc">Wedding location</label><input id="eq-loc" required placeholder="e.g. Shah Alam, Selangor" value="' + esc(ev.district ? ev.district + ', ' + ev.state : '') + '"></div>' +
      '<div class="field"><label for="eq-svc">Service required</label><select id="eq-svc" required>' + pk.map(function (p) { return '<option' + (p.name === pkgName ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '<option>Other / not sure yet</option></select></div>' +
      '<div class="row2"><div class="field"><label for="eq-budget">Estimated budget, RM (optional)</label><input id="eq-budget" type="number" min="0" step="50" value="' + esc(myBudget) + '">' + (myBudget ? '<div class="hint">From your budget for ' + esc(bcat) + '. Change it if needed.</div>' : '') + '</div>' +
      '<div class="field"><label for="eq-guests">Number of guests (optional)</label><input id="eq-guests" type="number" min="0" value="' + esc(ev.guests || '') + '"></div></div>' +
      '<div class="field"><label for="eq-msg">Message</label><textarea id="eq-msg" required rows="4" placeholder="Tell the vendor about your event and what you need."></textarea><div class="hint">Phone numbers, emails and links are hidden until a booking is confirmed.</div></div>' +
      '<div id="eq-err" class="form-err" role="alert"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">Send Enquiry</button></form>', true);
    $('#enq-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var g = function (id) { return $('#' + id).value.trim(); }, err = [];
      if (!g('eq-name')) err.push('your name');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('eq-email'))) err.push('a valid email');
      if (digits(g('eq-phone')).length < 9 || digits(g('eq-phone')).length > 12) err.push('a valid contact number');
      if (!g('eq-date') || g('eq-date') < TD.isoDay(TD.now())) err.push('a wedding date in the future');
      if (!g('eq-loc')) err.push('the wedding location');
      if (g('eq-msg').length < 10) err.push('a message (at least 10 characters)');
      if (err.length) { $('#eq-err').textContent = 'Please add ' + err.join(', ') + '.'; return; }
      if (v.live) {
        var L = window.THEIDO_live, btn = $('#enq-form button[type=submit]');
        if (!L || !L.me) { location.href = 'login.html?next=' + encodeURIComponent('vendor-profile.html?id=' + v.id); return; }
        if (L.me.role !== 'couple') { $('#eq-err').textContent = 'Please log in with a couple account to send enquiries.'; return; }
        btn.disabled = true; btn.textContent = 'Sending…';
        L.createEnquiry(v.id, { name: g('eq-name'), phone: g('eq-phone'), date: g('eq-date'), location: g('eq-loc'), service: g('eq-svc'), budget: g('eq-budget'), guests: g('eq-guests'), message: g('eq-msg') }).then(function (ref) {
          modal('<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3>Enquiry sent</h3><p style="margin:.6rem 0">Reference <b>' + esc(ref) + '</b>. ' + esc(v.name) + ' will reply in your Messages.</p><p class="hint">Replies, quotations and booking all happen in your dashboard.</p>' +
            '<div class="btn-row" style="justify-content:center;margin-top:1rem"><a class="btn btn-primary" href="couple-dashboard.html#p-msg/' + esc(ref) + '">Open Conversation</a><button class="btn" type="button" onclick="document.querySelector(\'.modal-close\').click()">Keep Browsing</button></div></div>');
        }, function (er) { btn.disabled = false; btn.textContent = 'Send Enquiry'; $('#eq-err').textContent = 'Could not send. ' + (er && er.message ? er.message : 'Please try again.'); });
        return;
      }
      var en = TD.createEnquiry({ vendorId: v.id, name: g('eq-name'), email: g('eq-email'), phone: g('eq-phone'), date: g('eq-date'), location: g('eq-loc'), service: g('eq-svc'), budget: g('eq-budget'), guests: g('eq-guests'), message: g('eq-msg') });
      refreshBell();
      var wa = TD.db().waLog[0], waLine = wa && wa.vendorId === v.id && wa.status !== 'Not sent' ? 'The vendor was notified by website, email and WhatsApp (simulated).' : 'The vendor was notified by website and email (simulated).';
      modal('<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3>Enquiry sent</h3><p style="margin:.6rem 0">Reference <b>' + en.id + '</b>. ' + waLine + '</p><p class="hint">Replies, quotations and booking all happen in your dashboard.</p>' +
        '<div class="btn-row" style="justify-content:center;margin-top:1rem"><a class="btn btn-primary" href="couple-dashboard.html#p-msg/' + en.id + '">Open Conversation</a><button class="btn" type="button" onclick="document.querySelector(\'.modal-close\').click()">Keep Browsing</button></div></div>');
    });
  }
  pages.vendorReg = function () {
    var sb = window.sb, me = null, existing = null;
    var form = $('#vendor-form');
    fillSelect($('#r-cat'), catNames(), 'Select category');

    /* Step 1. Who is this? Only a logged-in vendor account can register a business */
    function lockForm(html) {
      form.style.display = 'none';
      var box = document.createElement('div'); box.className = 'form-card center'; box.id = 'vr-gate';
      box.innerHTML = html;
      form.parentNode.insertBefore(box, form);
    }
    function note(html) {
      var n = document.createElement('div'); n.className = 'alert'; n.style.marginBottom = '1.2rem'; n.innerHTML = html;
      form.parentNode.insertBefore(n, form);
    }
    form.style.visibility = 'hidden';
    (window.THEIDO_auth ? THEIDO_auth.profile() : Promise.resolve(null)).then(function (p) {
      me = p;
      if (!p) { form.style.visibility = ''; setTimeout(vendorSignup, 300); return null; }
      if (p.role !== 'vendor') {
        lockForm('<h3>This is a ' + esc(p.role) + ' account</h3><p style="margin:.6rem 0 1.2rem">To list a business, log out and create a separate vendor account with a different email.</p><a class="btn btn-primary" href="#" id="vr-out">Log Out</a>');
        $('#vr-out').addEventListener('click', function (e) { e.preventDefault(); THEIDO_auth.signOut(); });
        return null;
      }
      return sb.from('vendors').select('*').eq('owner_id', p.id).maybeSingle().then(function (r) {
        existing = r.data || null;
        if (existing && existing.status === 'rejected') {
          lockForm('<h3>' + esc(existing.name) + ' was not approved</h3><p style="margin:.6rem 0 1.2rem">Please contact the THEIDO team at hellotheido@gmail.com to update your listing.</p><a class="btn btn-primary" href="vendor-dashboard.html">Go to Vendor Dashboard</a>');
          return;
        }
        form.style.visibility = '';
        $('#r-email').value = p.email || '';
        if (existing) {
          note('<b>Edit your business details.</b> ' + esc(existing.name) + (existing.status === 'approved' ? ' is live. Changes show on your public profile straight away.' : ' is waiting for review. Any changes you save here replace the earlier details.') + ' <a href="vendor-dashboard.html" style="color:var(--gold-t);font-weight:600">Back to dashboard</a>');
          fill(existing);
        } else {
          note('<b>Step 2 of 2.</b> Signed in as ' + esc(p.username) + '. Fill in your business details below.');
        }
      });
    });

    function fill(v) {
      var set = function (id, val) { if (val != null) $(id).value = val; };
      set('#r-name', v.name); set('#r-person', v.contact_person); set('#r-email', v.email); set('#r-phone', v.phone);
      set('#r-cat', v.category); set('#r-addr', v.address); set('#r-desc', v.description); set('#r-wa', v.whatsapp);
      set('#r-ig', v.instagram); set('#r-fb', v.facebook); set('#r-tt', v.tiktok); set('#r-web', v.website);
      [['#r-logo', v.logo_url, 'logo'], ['#r-cover', v.cover_url, 'cover image']].forEach(function (x) {
        var h = $(x[0]).parentNode.querySelector('.hint'); if (h && x[1]) { h.textContent = 'Current ' + x[2] + ' saved. Choose a new file only to replace it.'; h.setAttribute('data-orig', h.textContent); }
      });
      if (v.plan === 'trial') { trialDone = true; $('#r-code').disabled = true; $('#r-apply').disabled = true; $('#code-msg').textContent = 'Free trial already active until ' + v.trial_end + '.'; }
      sb.from('vendor_areas').select('state, district').eq('vendor_id', v.id).then(function (r) {
        (r.data || []).forEach(function (a) { (areas[a.state] = areas[a.state] || []).push(a.district); });
        $$('input', stBox).forEach(function (c) { c.checked = !!areas[c.value]; });
        drawAreas(); showFee();
      });
    }

    /* service areas: many states, and many districts inside each state */
    var areas = {};
    var stBox = $('#r-states'), arBox = $('#r-areas');
    stBox.innerHTML = Object.keys(MY_DISTRICTS).map(function (st) { return '<label class="area-st"><input type="checkbox" value="' + esc(st) + '"><span>' + esc(st) + '</span></label>'; }).join('');
    function drawAreas() {
      arBox.innerHTML = Object.keys(areas).map(function (st) {
        var all = MY_DISTRICTS[st] || [], picked = areas[st];
        return '<div class="area-block" data-st="' + esc(st) + '"><div class="area-head"><b>' + esc(st) + '</b><span>' + picked.length + ' of ' + all.length + ' districts</span>' +
          '<button type="button" class="area-all">' + (picked.length === all.length ? 'Clear all' : 'Select all') + '</button></div><div class="area-dists">' +
          all.map(function (d) { return '<label class="area-d"><input type="checkbox" value="' + esc(d) + '"' + (picked.indexOf(d) > -1 ? ' checked' : '') + '><span>' + esc(d) + '</span></label>'; }).join('') + '</div></div>';
      }).join('');
      var n = Object.keys(areas).length, nd = Object.keys(areas).reduce(function (t, k) { return t + areas[k].length; }, 0);
      $('#r-area-sum').textContent = n ? n + ' state' + (n > 1 ? 's' : '') + ', ' + nd + ' district' + (nd === 1 ? '' : 's') + ' selected' : '';
    }
    stBox.addEventListener('change', function (e) {
      var st = e.target.value;
      if (e.target.checked) areas[st] = []; else delete areas[st];
      drawAreas();
      var blk = arBox.querySelector('[data-st="' + st + '"]'); if (blk) blk.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    arBox.addEventListener('change', function (e) {
      var blk = e.target.closest('.area-block'); if (!blk) return;
      areas[blk.dataset.st] = $$('.area-d input:checked', blk).map(function (i) { return i.value; });
      drawAreas();
    });
    arBox.addEventListener('click', function (e) {
      if (!e.target.classList.contains('area-all')) return;
      var st = e.target.closest('.area-block').dataset.st;
      areas[st] = areas[st].length === MY_DISTRICTS[st].length ? [] : MY_DISTRICTS[st].slice();
      drawAreas();
    });

    /* Fees and trial codes. Codes are checked by the database, never in the browser */
    $('#fee-rows').innerHTML = VENDOR_CATS.map(function (c) { return '<tr><td>' + esc(c.name) + '</td><td style="text-align:right"><b>' + rm(feeFor(c.name)) + '</b> / year</td></tr>'; }).join('');
    var TRIAL_MONTHS = 6, trialCode = null, trialDone = false;
    function showFee() {
      var c = $('#r-cat').value, t = trialCode || trialDone;
      $('#fee-line').innerHTML = t ? '<b>Free ' + TRIAL_MONTHS + '-month trial</b> applied' + (c ? ' for ' + esc(c) + '. Regular fee after the trial: <b>' + rm(feeFor(c)) + '</b> per year.' : '.') : (c ? 'Annual listing fee for <b>' + esc(c) + '</b>: <b>' + rm(feeFor(c)) + '</b> per year' : 'Select a category to see your annual listing fee.');
      $('#r-btn').textContent = t ? (trialDone ? 'Save Changes' : 'Start Free ' + TRIAL_MONTHS + '-Month Trial') : 'Submit for Review';
    }
    $('#r-apply').addEventListener('click', function () {
      var raw = $('#r-code').value.trim(), msg = $('#code-msg'), btn = $('#r-apply');
      if (!raw) { msg.textContent = 'Enter your invitation code first.'; return; }
      if (!me) { msg.textContent = 'Please create your vendor account first.'; return; }
      btn.disabled = true; msg.textContent = 'Checking…';
      sb.rpc('check_trial_code', { p_code: raw }).then(function (r) {
        btn.disabled = false;
        if (r.error) { trialCode = null; msg.textContent = 'Could not check the code right now. Please try again.'; }
        else if (r.data !== true) { trialCode = null; msg.textContent = 'This code is not valid or has already been used.'; }
        else { trialCode = raw; msg.textContent = 'Code accepted. You get a free ' + TRIAL_MONTHS + '-month trial.'; }
        showFee();
      });
    });
    $('#r-code').addEventListener('input', function () { if (trialCode) { trialCode = null; $('#code-msg').textContent = 'Code changed. Press Apply to check it.'; showFee(); } });
    $('#r-cat').addEventListener('change', showFee); showFee();
    $$('input[type=file]').forEach(function (f) {
      f.addEventListener('change', function () {
        var h = f.parentNode.querySelector('.hint'), file = f.files[0];
        if (file && !/^image\/(jpeg|png|webp)$/.test(file.type)) { toast('Please choose a JPG, PNG or WEBP picture.'); f.value = ''; file = null; }
        if (h) h.textContent = file ? 'Selected: ' + file.name : h.getAttribute('data-orig');
      });
      var h = f.parentNode.querySelector('.hint'); if (h) h.setAttribute('data-orig', h.textContent);
    });

    /* Make pictures smaller before upload (faster pages, always under the 2 MB limit).
       Covers are always saved as JPG. A PNG logo keeps its see-through background unless it is still too big. */
    function shrink(file, max, keepPng) {
      return new Promise(function (res, rej) {
        var img = new Image(), url = URL.createObjectURL(file);
        img.onload = function () {
          URL.revokeObjectURL(url);
          var k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
          var cx = cv.getContext('2d'), LIMIT = 1800000;
          function jpg(q) {
            cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height); cx.globalCompositeOperation = 'source-over';
            cv.toBlob(function (b) {
              if (!b) return rej(new Error('Could not read the picture.'));
              if (b.size > LIMIT && q > 0.45) return jpg(q - 0.15);
              res(b);
            }, 'image/jpeg', q);
          }
          cx.drawImage(img, 0, 0, cv.width, cv.height);
          if (keepPng && file.type === 'image/png') {
            cv.toBlob(function (b) { if (b && b.size <= 900000) res(b); else jpg(0.85); }, 'image/png');
          } else jpg(0.85);
        };
        img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Could not read the picture. Please use a JPG or PNG.')); };
        img.src = url;
      });
    }
    async function uploadPic(input, kind, max) {
      var file = input.files && input.files[0]; if (!file) return null;
      var blob = await shrink(file, max, kind === 'logo'), ext = blob.type === 'image/png' ? 'png' : 'jpg';
      var path = me.id + '/' + kind + '-' + Date.now().toString(36) + '.' + ext;
      var up = await sb.storage.from('vendors').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
      if (up.error) throw up.error;
      return sb.storage.from('vendors').getPublicUrl(path).data.publicUrl;
    }

    /* Save to the database */
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!me) { vendorSignup(); return; }
      var sts = Object.keys(areas);
      if (!sts.length) { toast('Please choose at least one state you serve.'); $('#r-states').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      var empty = sts.filter(function (k) { return !areas[k].length; });
      if (empty.length) { toast('Please tick at least one district in ' + empty.join(', ') + '.'); arBox.querySelector('[data-st="' + empty[0] + '"]').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      var v = function (id) { var x = $(id).value.trim(); return x || null; };
      var row = {
        name: v('#r-name'), contact_person: v('#r-person'), email: v('#r-email'), phone: v('#r-phone'),
        category: v('#r-cat'), address: v('#r-addr'), description: v('#r-desc'), whatsapp: v('#r-wa'),
        instagram: v('#r-ig'), facebook: v('#r-fb'), tiktok: v('#r-tt'), website: v('#r-web')
      };
      var btn = $('#r-btn'), label = btn.textContent, wasSaved = !!existing;
      btn.disabled = true; btn.textContent = 'Saving…';
      function stop(msg) { btn.disabled = false; btn.textContent = label; toast(msg); }
      try {
        var r = existing
          ? await sb.from('vendors').update(row).eq('id', existing.id).select().single()
          : await sb.from('vendors').insert(row).select().single();
        if (r.error) return stop('Could not save your business. ' + r.error.message);
        existing = r.data;
        var del = await sb.from('vendor_areas').delete().eq('vendor_id', existing.id);
        if (del.error) return stop('Could not save your service areas. Please try again.');
        var list = [];
        sts.forEach(function (st) { areas[st].forEach(function (d) { list.push({ vendor_id: existing.id, state: st, district: d }); }); });
        var ins = await sb.from('vendor_areas').insert(list);
        if (ins.error) return stop('Could not save your service areas. Please try again.');
        try {
          var logoUrl = await uploadPic($('#r-logo'), 'logo', 600), coverUrl = await uploadPic($('#r-cover'), 'cover', 1600), pics = {};
          if (logoUrl) pics.logo_url = logoUrl; if (coverUrl) pics.cover_url = coverUrl;
          if (logoUrl || coverUrl) { var pu = await sb.from('vendors').update(pics).eq('id', existing.id); if (pu.error) throw pu.error; }
        } catch (picErr) { toast('Your business is saved, but a picture did not upload. ' + (picErr.message || '') + ' You can try again by editing.'); }
        var trialEnd = null;
        if (trialCode) {
          var t = await sb.rpc('redeem_trial_code', { p_code: trialCode });
          if (t.error) { trialCode = null; showFee(); $('#code-msg').textContent = t.error.message; return stop('Your business is saved, but the trial code did not work. ' + t.error.message); }
          trialEnd = t.data; trialDone = true;
        }
        try { localStorage.setItem('theido_vendor_areas', JSON.stringify(areas)); } catch (err) {}
        var name = existing.name;
        if (wasSaved && !trialEnd) {
          $('#done-trial').style.display = 'none'; $('#done-paid').style.display = 'block';
          $('#done-paid').innerHTML = 'Your changes to <b>' + esc(name) + '</b> are saved' + (existing.status === 'approved' ? ' and live on your public profile.' : '. Our team will review your listing soon.');
        } else if (trialEnd || existing.plan === 'trial') {
          $('#done-paid').style.display = 'none'; $('#done-trial').style.display = 'block';
          $('#trial-name').textContent = name;
          $('#trial-end').textContent = new Date(trialEnd || existing.trial_end).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' });
        } else {
          $('#done-paid').innerHTML = 'Thank you. <b>' + esc(name) + '</b> has been submitted for review. Our team will check your details and contact you about the ' + rm(feeFor(row.category)) + ' yearly listing fee before your listing goes live.';
        }
        form.style.display = 'none'; $('#vendor-done').style.display = 'block'; window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) { stop('Something went wrong. Please check your connection and try again.'); }
    });
  };

  pages.inspiration = function () {
    var cur = 'All', q = $('#a-q'), chips = $('#a-chips');
    chips.innerHTML = ['All'].concat(ARTICLE_CATS).map(function (c) { return '<button class="chip' + (c === 'All' ? ' on' : '') + '" data-c="' + esc(c) + '">' + esc(c) + '</button>'; }).join('');
    var f = ARTICLES[0];
    $('#a-featured').innerHTML = '<div class="img"' + (f.photo ? ' style="background:url(' + f.photo + ') center/cover no-repeat"' : ' style="background-image:' + bg(f.motif, f.c1, f.c2) + '"') + '></div><div class="body"><span class="tag">Featured &middot; ' + esc(f.cat) + '</span><h2 style="font-size:2.1rem">' + esc(f.title) + '</h2><p>' + esc(f.intro) + '</p><div><a class="btn btn-primary" href="article.html?id=' + f.id + '">Read Article</a></div></div>';
    function draw() {
      var term = q.value.trim().toLowerCase();
      var list = ARTICLES.filter(function (a) { return (cur === 'All' || a.cat === cur) && (!term || (a.title + a.excerpt + a.cat).toLowerCase().indexOf(term) > -1); });
      $('#a-grid').innerHTML = list.length ? list.map(articleCard).join('') : '<div class="empty">No articles found. Try another topic.</div>';
    }
    chips.addEventListener('click', function (e) { var b = e.target.closest('.chip'); if (!b) return; cur = b.getAttribute('data-c'); $$('.chip', chips).forEach(function (x) { x.classList.toggle('on', x === b); }); draw(); });
    q.addEventListener('input', draw); draw();
  };

  pages.article = function () {
    var a = getArticle(param('id')) || ARTICLES[0];
    document.title = a.title + ' – THEIDO';
    $('#ar-cat').textContent = a.cat; $('#ar-title').textContent = a.title;
    if (a.photo) $('#ar-cover').style.setProperty('--photo', 'url(' + a.photo + ')'); else $('#ar-cover').style.backgroundImage = bg(a.motif, a.c1, a.c2);
    if (a.photo) $('#ar-cover').classList.add('has-photo');
    $('#ar-intro').textContent = a.intro;
    $('#ar-body').innerHTML = a.body.map(function (s) { return '<h3>' + esc(s[0]) + '</h3><p>' + esc(s[1]) + '</p>'; }).join('') +
      '<p><em>This is placeholder editorial content for the THEIDO prototype.</em></p>';
    var rel = ARTICLES.filter(function (x) { return x.id !== a.id; });
    rel.sort(function (x, y) { return (y.cat === a.cat) - (x.cat === a.cat); });
    $('#ar-related').innerHTML = rel.slice(0, 3).map(articleCard).join('');
  };

  pages.auth = function () {
    var mode = document.body.getAttribute('data-mode');
    $('#auth-art').style.backgroundImage = bg('arch', '#2A2340', '#0D0B14', '#C9B8FF');
    var af = $('#auth-form'), want = param('as') || param('role');
    if (want) { var r = af.querySelector('input[value="' + want + '"]'); if (r) r.checked = true; }
    if (mode === 'login' && want === 'vendor') {
      af.elements.as.value = 'vendor';
      $('#login-title').textContent = 'Vendor Log In';
      $('#login-alt').innerHTML = 'New vendor? <a href="vendor-registration.html" style="color:var(--gold-t);font-weight:600">Register your business</a>';
      $('#login-vendor').innerHTML = 'Planning a wedding? <a href="login.html" style="color:var(--gold-t);font-weight:600">Couple log in</a>';
    }
    if (mode === 'register') {
      var syncRole = function () {
        var v = af.elements.role.value === 'vendor';
        $('#vendor-note').hidden = !v;
        af.elements.name.closest('.field').hidden = v; af.elements.name.required = !v;
        af.querySelector('button[type=submit]').textContent = v ? 'Create Account & Continue' : 'Create Account';
      };
      $$('input[name=role]', af).forEach(function (r) { r.addEventListener('change', syncRole); }); syncRole();
    }
    af.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector('button[type=submit]'), label = btn.textContent;
      if (!window.THEIDO_auth || !THEIDO_auth.ready) { toast('Accounts are unavailable right now. Please try again later.'); return; }
      function busy(on, text) { btn.disabled = on; btn.textContent = on ? text : label; }

      if (mode === 'register') {
        var un = f.elements.username.value.trim(), isVendor = f.elements.role.value === 'vendor';
        if (usernameProblem(un)) { toast(usernameProblem(un)); return; }
        if (f.elements.password.value.length < 8) { toast('Your password needs at least 8 characters.'); return; }
        if (f.elements.password.value !== f.elements.confirm.value) { toast('Passwords do not match.'); return; }
        if (!f.elements.agree.checked) { toast('Please tick the box to agree to the Terms & Conditions and Privacy Policy.'); return; }
        var em = f.elements.email.value.trim(), nm = isVendor ? '' : f.elements.name.value.trim();
        busy(true, 'Creating account…');
        THEIDO_auth.signUp({ email: em, username: un, password: f.elements.password.value, role: isVendor ? 'vendor' : 'couple', fullName: nm }).then(function (r) {
          if (!r.ok) { busy(false); toast(r.error); return; }
          if (r.needsConfirm) {
            busy(false);
            modal('<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3>Check your email</h3><p style="margin:.6rem 0 1.2rem">We sent a link to ' + esc(em) + '. Confirm your email, then log in.</p><a class="btn btn-primary" href="login.html">Go to Log In</a></div>');
            return;
          }
          if (isVendor) {
            saveVendorAccount(em, un); toast('Account created. Now add your business details.');
            setTimeout(function () { location.href = 'vendor-registration.html'; }, 900); return;
          }
          var db = TD.db(); db.session.role = 'couple';
          db.me.name = nm; db.me.first = nm.split(' ')[0]; db.me.email = em; db.wedding = TD.blankWedding(nm, '', em);
          TD.save();
          modal('<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3>Welcome to THEIDO</h3><p style="margin:.6rem 0 1.2rem">Your account is ready, ' + esc(nm.split(' ')[0] || un) + '.</p><a class="btn btn-primary" href="couple-dashboard.html">Go to My Dashboard</a></div>');
        });
        return;
      }

      /* Log in with email or username. The role comes from the database, never from the username */
      var who = f.elements.email.value.trim();
      busy(true, 'Logging in…');
      THEIDO_auth.signIn(who, f.elements.password.value).then(function (r) {
        if (!r.ok) { busy(false); toast(r.error); return; }
        var p = r.profile;
        THEIDO_auth.syncDemo(p);
        if (p.role === 'vendor') saveVendorAccount(p.email, p.username);
        if (p.role === 'vendor' && param('next') === 'vendor-registration') { toast('Logged in. Opening your business details…'); setTimeout(function () { location.href = 'vendor-registration.html'; }, 900); return; }
        var next = param('next') || '', go = THEIDO_auth.dashboardFor(p.role);
        if (/^[a-z0-9-]+\.html([?#].*)?$/i.test(next)) go = next;
        THEIDO_auth.greetName(p).then(function (nm) {
          toast(p.role === 'admin' ? 'Welcome, THEIDO team. Opening the admin dashboard…' : 'Welcome back, ' + nm + '.');
          setTimeout(function () { location.href = go; }, 900);
        });
      });
    });
  };

  /* Couple, vendor and admin dashboards now live in journey.js and market.js */

  pages.info = function () {
    var p = param('p') || 'about';
    var C = {
      about: ['About The I Do', '<p>THEIDO (The I Do) is a digital wedding platform for Malaysian couples. In one place you can create beautiful digital invitations, discover trusted wedding vendors across Malaysia and find ideas to plan your day.</p><p>For wedding vendors, THEIDO is a place to be found by couples, receive enquiries, send quotations and manage bookings.</p><p class="lead-tag">Create. Discover. Celebrate.</p>'],
      story: ['Our Story & Vision', '<h3>Our story</h3><p>[Write how THEIDO started here, for example the wedding that inspired it and the problem you wanted to solve for couples and vendors.]</p><h3>Our vision</h3><p>To make wedding planning in Malaysia simpler, warmer and more organised, with every invitation, vendor and plan in one trusted place.</p><h3>Our mission</h3><ul><li>Give every couple a beautiful invitation for free.</li><li>Help couples find vendors they can trust.</li><li>Help local wedding businesses grow online.</li></ul>'],
      team: ['Our Team', '<p>The people behind THEIDO.</p><div class="team-grid"><div class="team-card"><span class="team-av">M</span><b>Maryam</b><small>[Role]</small></div><div class="team-card"><span class="team-av">A</span><b>Aisyah</b><small>[Role]</small></div></div><p class="hint">Add photos and roles before launch.</p>'],
      contact: ['Contact Us', '<p>Have a question or feedback? Send us a message and the THEIDO team will reply by email, usually within 2 working days.</p><p>You can also email us at <a href="mailto:hellotheido@gmail.com">hellotheido@gmail.com</a>.</p>'],
      help: ['Help & Support', '<h3>Frequently asked questions</h3><details><summary>Is creating an invitation really free?</summary><p>Yes. Creating and sharing a digital invitation is free. Some extras, such as the Digital Money Gift, are optional paid add-ons.</p></details><details><summary>How do my guests RSVP?</summary><p>Share your invitation link. Guests open it on their phone and reply with the RSVP button. You see every reply in your dashboard.</p></details><details><summary>Can I change my invitation after sending it?</summary><p>Yes. Edit it in your dashboard and the same link shows the new version.</p></details><details><summary>How do I book a vendor?</summary><p>Open the vendor\'s profile, check your date and tap Enquire Now. The vendor replies with a quotation, and you can confirm and pay inside THEIDO.</p></details><p>Still need help? <a href="info.html?p=contact">Contact us</a>.</p>'],
      services: ['Our Services for Vendors', '<p>Everything a wedding business needs to be found and booked.</p><ul><li><b>Business listing</b> in your category and in every state and district you serve.</li><li><b>Enquiries and chat</b> with couples, all in one inbox.</li><li><b>Quotations and bookings</b> with booking references and payment records.</li><li><b>Featured spots</b> to appear on the homepage as Vendor of the Day.</li><li><b>Vendor dashboard</b> to manage packages, availability and reviews.</li></ul><p><a class="btn btn-primary" href="vendor-registration.html">Join as a Vendor</a></p>'],
      'vendor-support': ['Vendor Support', '<h3>Frequently asked questions</h3><details><summary>How do I register my business?</summary><p>Tap For Vendors or Join as a Vendor, create your account, then fill in your business details and the areas you serve.</p></details><details><summary>Can I serve more than one state?</summary><p>Yes. Choose every state you serve, and the districts in each state.</p></details><details><summary>What is the free trial code?</summary><p>If THEIDO invites you, you get a code for a free trial period. Enter it when you register.</p></details><details><summary>How do I get featured?</summary><p>Book a feature day from your vendor dashboard. Featured vendors appear at the top of the homepage on their day.</p></details><p>Still need help? <a href="info.html?p=contact">Contact us</a>.</p>'],
      privacy: ['Privacy Policy', '<p>Placeholder page. This prototype does not collect, store or send any personal data. A full privacy policy, in line with Malaysia\'s Personal Data Protection Act (PDPA), will be published before launch.</p>'],
      terms: ['Terms & Conditions', '<p>Placeholder page. This prototype is for demonstration only. Final terms and conditions will be provided before launch.</p>'],
      cookies: ['Cookie Policy', '<p>Placeholder page. This prototype keeps your demo data and settings (such as your batik colour) in your own browser only. A full cookie policy will be published before launch.</p>']
    };
    if (window.THEIDO_LEGAL) Object.keys(THEIDO_LEGAL).forEach(function (k) { C[k] = THEIDO_LEGAL[k]; });
    var c = C[p] || C.about;
    document.title = c[0] + ' – THEIDO';
    $('#info-title').textContent = c[0];
    var body = $('#info-body'), div = document.createElement('div'); div.className = 'info-body'; div.id = 'info-body'; div.innerHTML = c[1]; body.parentNode.replaceChild(div, body);
    if (p === 'contact') $('#contact-form').style.display = 'block';
    $('#contact-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector('button[type=submit]');
      var row = { name: $('#c-name').value.trim(), email: $('#c-email').value.trim(), topic: $('#c-topic').value, message: $('#c-msg').value.trim() };
      if ($('#c-web').value) { f.reset(); return; }
      if (!row.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) { toast('Please enter your name and a valid email.'); return; }
      if (row.message.length < 5) { toast('Please write a little more in your message.'); return; }
      if (!window.sb) { toast('Messages cannot be sent right now. Please email hellotheido@gmail.com.'); return; }
      btn.disabled = true; btn.textContent = 'Sending…';
      sb.from('contact_messages').insert(row).then(function (r) {
        btn.disabled = false; btn.textContent = 'Send Message';
        if (r.error) { toast(/Too many/.test(r.error.message) ? r.error.message : 'Your message could not be sent. Please email hellotheido@gmail.com.'); return; }
        f.innerHTML = '<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3 style="margin:.4rem 0">Message sent</h3><p>Thank you, ' + esc(row.name) + '. We will reply to ' + esc(row.email) + ' soon.</p></div>';
      });
    });
    if (p === 'contact' && window.THEIDO_auth) THEIDO_auth.profile().then(function (me) { if (!me) return; if (!$('#c-email').value) $('#c-email').value = me.email || ''; if (!$('#c-name').value) $('#c-name').value = me.full_name || ''; if (me.role === 'vendor') $('#c-topic').value = 'Vendor'; else if (me.role === 'couple') $('#c-topic').value = 'Couple'; }).catch(function () {});
  };

  /* Shared helpers for market.js and journey.js */
  window.THEIDO = { pages: pages, $: $, $$: $$, esc: esc, param: param, fmtDate: fmtDate, initials: initials, digits: digits, toast: toast, modal: modal, closeModal: closeModal, demoCheckout: demoCheckout, rm: rm, ago: ago, refreshBell: refreshBell, setupPanels: setupPanels, enquiryModal: enquiryModal, renderInvitation: renderInvitation };

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    renderChrome();
    document.addEventListener('click', function (e) { if (e.target.closest('.inv-gift')) openGiftModal(); });
    /* Phones: the floating batik button hides while scrolling so it never covers text */
    var onScroll = function () { document.body.classList.toggle('scrolled', window.scrollY > 120); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    /* Home page: hide while scrolling, show again after 1.2 seconds of no movement */
    if (document.body.getAttribute('data-page') === 'home') {
      var idle = null;
      window.addEventListener('scroll', function () {
        document.body.classList.add('is-scrolling');
        clearTimeout(idle);
        idle = setTimeout(function () { document.body.classList.remove('is-scrolling'); }, 1200);
      }, { passive: true });
    }
    var p = document.body.getAttribute('data-page');
    if (p && pages[p]) {
      var waits = (window.THEIDO_waits || []).slice();
      if (window.THEIDO_ready) waits.push(window.THEIDO_ready);
      if (waits.length) Promise.all(waits).then(function () { pages[p](); }, function () { pages[p](); });
      else pages[p]();
    }
  });
})();
