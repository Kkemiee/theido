/* THEIDO e-card engine. One structure for every design (cover, opening, title, sections, bottom bar, pop-ups).
   Designs only supply theme, artwork and motion settings (see ecard-data.js).
   Depends on: ecard-data.js (and data.js for sample content). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- labels (Malay and English; Classic and Cultural use English only) ---------- */
  var L = {
    ms: { locale: 'ms-MY', invited: 'Anda Dijemput', open: 'Buka', venue: 'Tempat', date: 'Tarikh', time: 'Waktu', save: 'Simpan Tarikh', prog: 'Atur Cara Majlis', count: 'Menghitung Hari', d: 'Hari', h: 'Jam', m: 'Minit', s: 'Saat', gal: 'Galeri', rsvp: 'Kehadiran', yes: 'Hadir', no: 'Tidak Hadir', wishes: 'Ucapan', confirm: 'Sahkan Kehadiran', write: 'Tulis Ucapan', contact: 'Hubungi', call: 'Panggil', loc: 'Lokasi', gift: 'Hadiah', music: 'Lagu', rsvpBy: 'Sila sahkan kehadiran sebelum', name: 'Nama anda', willYou: 'Adakah anda akan hadir?', guests: 'Bilangan tetamu (termasuk anda)', msg: 'Ucapan (pilihan)', send: 'Hantar', thanks: 'Terima kasih', thanksYes: 'Kehadiran anda telah direkodkan.', thanksNo: 'Maklum balas anda telah direkodkan.', nameReq: 'Sila masukkan nama anda.', addCal: 'Tambah ke Kalendar', close: 'Tutup', wishPh: 'Tulis ucapan anda', wishReq: 'Sila tulis ucapan anda.', noMusic: 'Tiada muzik dipilih.', playing: 'Sedang dimainkan', paused: 'Dijeda', prev: 'Pratonton: maklum balas tidak disimpan', madeWith: 'Direka oleh', sampleWish: [['Tahniah! Semoga bahagia hingga ke syurga.', 'Kak Long'], ['Barakallahu lakuma wa baraka alaikuma.', 'Ustaz Imran'], ['Tahniah, maaf tak dapat hadir.', 'Farah']], wa: 'WhatsApp', maps: 'Google Maps', waze: 'Waze', photo: 'Foto sampel', noRsvp: 'Belum ada maklum balas', gSave: 'Tarikh majlis' },
    en: { locale: 'en-GB', invited: 'You Are Invited', open: 'Open', venue: 'Venue', date: 'Date', time: 'Time', save: 'Save the Date', prog: 'Programme', count: 'Counting Down', d: 'Days', h: 'Hours', m: 'Minutes', s: 'Seconds', gal: 'Gallery', rsvp: 'RSVP', yes: 'Attending', no: 'Not Attending', wishes: 'Wishes', confirm: 'Confirm Attendance', write: 'Write a Wish', contact: 'Contact', call: 'Call', loc: 'Location', gift: 'Gift', music: 'Music', rsvpBy: 'Kindly reply by', name: 'Your name', willYou: 'Will you attend?', guests: 'Number of guests (including you)', msg: 'Message to the couple (optional)', send: 'Send', thanks: 'Thank you', thanksYes: 'Your attendance has been recorded.', thanksNo: 'Your reply has been recorded.', nameReq: 'Please enter your name.', addCal: 'Add to Calendar', close: 'Close', wishPh: 'Write your wish', wishReq: 'Please write your wish.', noMusic: 'No music selected.', playing: 'Now playing', paused: 'Paused', prev: 'Preview: responses are not saved', madeWith: 'Made with', sampleWish: [['Congratulations! Wishing you a lifetime of happiness.', 'Auntie Salmah'], ['So happy for you both.', 'Imran'], ['Congratulations, sorry we cannot make it.', 'Farah']], wa: 'WhatsApp', maps: 'Google Maps', waze: 'Waze', photo: 'Sample photo', noRsvp: 'No replies yet', gSave: 'Wedding event' }
  };
  var IC = {
    call: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    loc: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    gift: '<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8C10 4 6 4 6 6.5S10 8 12 8zm0 0c2-4 6-4 6-1.5S14 8 12 8z"/>',
    rsvp: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    chev: '<path d="M6 9l6 6 6-6"/>', tick: '<path d="M5 12l5 5L20 7"/>', wa: '<path d="M4 20l1.4-4.2A8 8 0 1 1 8.3 18.7z"/>'
  };
  var icon = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; };

  var root, state = { invite: null, preview: false, sample: false, opened: false, session: { rsvps: [], wishes: [] } }, timer = null, io = null;
  var audio = new Audio(); audio.loop = true; audio.preload = 'none'; var audioId = '', wasPlaying = false;

  /* ---------- helpers ---------- */
  function firstWord(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function shortName(inv, who) { var d = inv.data; return (who === 'bride' ? d.shortBride : d.shortGroom) || firstWord(who === 'bride' ? d.bride : d.groom); }
  function fmtLong(iso, loc) { var d = new Date(iso + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function fmtShort(iso, loc) {
    var d = new Date(iso + 'T00:00:00'); if (isNaN(d)) return '';
    return d.toLocaleDateString(loc, { weekday: 'long' }) + ' · ' + ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.' + d.getFullYear();
  }
  function times(timeStr, iso) {
    var re = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|pagi|petang|tengah hari|malam)?/gi, m, out = [];
    while ((m = re.exec(timeStr || '')) && out.length < 2) {
      var h = +m[1], mi = +(m[2] || 0), ap = (m[3] || '').toLowerCase();
      if ((ap === 'pm' || ap === 'petang' || ap === 'malam') && h < 12) h += 12;
      if ((ap === 'am' || ap === 'pagi') && h === 12) h = 0;
      if (ap === 'tengah hari' && h < 11) h += 12;
      if (h < 24 && mi < 60) out.push([h, mi]);
    }
    var base = new Date(iso + 'T00:00:00'); if (isNaN(base)) base = new Date();
    var s = new Date(base), e = new Date(base);
    if (out[0]) s.setHours(out[0][0], out[0][1]); else s.setHours(11, 0);
    if (out[1]) e.setHours(out[1][0], out[1][1]); else e.setTime(s.getTime() + 4 * 3600e3);
    if (e <= s) e.setTime(s.getTime() + 4 * 3600e3);
    return { start: s, end: e };
  }
  function ics(inv, lbl) {
    var d = inv.data, t = times(d.time, d.date), p = function (n) { return ('0' + n).slice(-2); };
    var f = function (x) { return x.getFullYear() + p(x.getMonth() + 1) + p(x.getDate()) + 'T' + p(x.getHours()) + p(x.getMinutes()) + '00'; };
    var cl = function (s) { return String(s || '').replace(/[,;]/g, ' ').replace(/\n/g, ' '); };
    var txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//THEIDO//E-Card//EN', 'BEGIN:VEVENT', 'UID:' + (inv.slug || 'preview') + '@theido', 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(t.start), 'DTEND:' + f(t.end),
      'SUMMARY:' + cl(d.type + ' - ' + d.groom + ' & ' + d.bride), 'LOCATION:' + cl(d.venue + ', ' + d.address), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'wedding-invitation.ics';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function waNumber(p) { var x = String(p || '').replace(/\D/g, ''); return x.charAt(0) === '0' ? '6' + x : x; }
  function samplePhoto(i) {
    var tpl = state.invite && ecardGetTemplate(state.invite.templateId, state.invite.templateVersion), th = (tpl && tpl.theme) || {};
    var c = th.accentDeep ? [[th.accentDeep, th.cover || th.bg], [th.accent, th.bg], [th.bar || th.accentDeep, th.accent]][i % 3] : [['#0F4A40', '#C9A24B'], ['#1C5C50', '#E8C766'], ['#12403A', '#B98F37']][i % 3];
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c[0] + '"/><stop offset="1" stop-color="' + c[1] + '"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><path d="M110 500V250C110 190 160 150 200 100C240 150 290 190 290 250V500" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3"/></svg>';
    return 'data:image/svg+xml,' + encodeURIComponent(svg);
  }
  function responses() {
    var inv = state.invite, saved = state.preview || state.sample ? state.session : { rsvps: inv.rsvps || [], wishes: inv.wishes || [] };
    return { rsvps: saved.rsvps || [], wishes: saved.wishes || [] };
  }

  /* ---------- HTML ---------- */
  function sectionsHTML(inv, tpl, lang) {
    var t = L[lang], d = inv.data, nm = tpl.nameOrder === 'groom-first' ? ['groom', 'bride'] : ['bride', 'groom'];
    var n1 = shortName(inv, nm[0]), n2 = shortName(inv, nm[1]);
    var f1 = d[nm[0]], f2 = d[nm[1]], r = responses();
    var rows = String(d.programme || '').split('\n').map(function (x) { var p = x.split('|'); return p.length > 1 ? [p[0].trim(), p.slice(1).join('|').trim()] : null; }).filter(function (x) { return x && x[0] && x[1]; });
    var photos = (inv.photos && inv.photos.length) ? inv.photos : (state.sample ? [samplePhoto(0), samplePhoto(1), samplePhoto(2)] : []);
    var track = inv.music && inv.music !== 'none' ? ecardTrack(inv.music) : null;
    var tag = d.hashtag ? '<div class="ec-tag ec-rv" style="--d:.15s">' + esc(d.hashtag) + '</div>' : '';
    var att = r.rsvps.filter(function (x) { return x.attending; }).reduce(function (a, x) { return a + (+x.guests || 1); }, 0);
    var nat = r.rsvps.filter(function (x) { return !x.attending; }).length;
    var wl = r.wishes.concat(r.rsvps.filter(function (x) { return x.message; }).map(function (x) { return { name: x.name, text: x.message, at: x.at }; }));
    wl.sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); });
    if (state.sample && !wl.length) wl = t.sampleWish.map(function (w) { return { name: w[1], text: w[0] }; });
    var h = '';
    h += '<section class="ec-hero" id="ec-hero">' + (tpl.heroArt ? '<div class="ec-hero-art ec-rv" aria-hidden="true">' + tpl.heroArt() + '</div>' : '') +
      (tpl.bismillah ? '<div class="ec-bism ec-rv" lang="ar" dir="rtl" style="--d:.1s">بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '') +
      '<div class="ec-kicker ec-rv" style="--d:.3s">' + esc(d.type) + '</div>' +
      '<h1 class="ec-names"><span class="ec-rv" style="--d:.7s">' + esc(n1) + '</span><i class="ec-rv" style="--d:1.1s">&amp;</i><span class="ec-rv" style="--d:1.4s">' + esc(n2) + '</span></h1>' +
      '<div class="ec-date ec-rv" style="--d:1.9s">' + esc(fmtShort(d.date, t.locale)) + '</div>' +
      '<div class="ec-hint ec-rv" style="--d:2.6s">' + icon('chev').replace('<svg', '<svg') + '</div></section>';
    h += '<section class="ec-sec ec-rv"><div class="ec-card">' +
      (d.parents ? '<p class="ec-parents">' + esc(d.parents).replace(/\s{2,}•\s{2,}|\s*•\s*/g, '<br>') + '</p>' : '') +
      '<p>' + esc(d.message) + '</p>' +
      '<div class="ec-full">' + esc(f1) + '<em>&amp;</em>' + esc(f2) + '</div></div></section>';
    h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.venue + '</h2><div class="ec-big">' + esc(d.venue) + '</div><p class="ec-small">' + esc(d.address) + '</p>' +
      '<span class="ec-lbl">' + t.date + '</span><div class="ec-big">' + esc(fmtLong(d.date, t.locale)) + '</div>' + (d.hijri ? '<p class="ec-small">' + esc(d.hijri) + '</p>' : '') +
      '<span class="ec-lbl">' + t.time + '</span><div class="ec-big">' + esc(d.time) + '</div>' +
      '<div class="ec-row"><button class="ec-btn solid" data-act="cal">' + icon('cal') + t.save + '</button></div></div></section>';
    if (rows.length) h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.prog + '</h2><ul class="ec-prog">' + rows.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ul></div></section>';
    if (d.doa || d.hashtag) h += '<section class="ec-sec ec-rv"><div class="ec-card">' + (d.doa ? '<p class="ec-doa">' + esc(d.doa) + '</p>' : '') + tag + '</div></section>';
    h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.count + '</h2><div class="ec-count" id="ec-cd"><div><b>0</b><small>' + t.d + '</small></div><div><b>0</b><small>' + t.h + '</small></div><div><b>0</b><small>' + t.m + '</small></div><div><b>0</b><small>' + t.s + '</small></div></div></div></section>';
    if (photos.length) h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.gal + '</h2><div class="ec-gal" id="ec-gal">' + photos.map(function (p, i) { return '<figure><img src="' + p + '" alt="' + (state.sample ? t.photo : '') + ' ' + (i + 1) + '" loading="lazy"></figure>'; }).join('') + '</div>' +
      (photos.length > 1 ? '<div class="ec-dots" id="ec-dots">' + photos.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div>' : '') + '</div></section>';
    h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.rsvp + '</h2><div id="ec-rs">' + rsvpBlock(t, att, nat, wl, d) + '</div></div></section>';
    h += '<section class="ec-sec ec-rv"><div class="ec-card"><h2>' + t.contact + '</h2>' + (d.contactName ? '<div class="ec-big">' + esc(d.contactName) + '</div>' : '') + '<p class="ec-small">' + esc(d.phone) + '</p>' +
      '<div class="ec-row"><a class="ec-btn" href="tel:' + esc(String(d.phone).replace(/[^\d+]/g, '')) + '">' + icon('call') + t.call + '</a><a class="ec-btn" href="https://wa.me/' + waNumber(d.phone) + '" target="_blank" rel="noopener">' + icon('wa') + t.wa + '</a></div></div></section>';
    h += '<div class="ec-credit">' + (track ? ecardCreditLines(track).map(function (l, i) { return i === 1 ? 'Source: <a href="' + esc(track.source) + '" target="_blank" rel="noopener">' + esc(track.source) + '</a>' : esc(l); }).join('<br>') : '') + '<span class="ec-brand">' + t.madeWith + '</span><img class="ec-logo" src="assets/theido-logo.png" alt="THEIDO" width="88" height="88"></div>';
    return h;
  }
  function rsvpBlock(t, att, nat, wl, d) {
    return '<div class="ec-stats"><div><b>' + att + '</b><small>' + t.yes + '</small></div><div><b>' + nat + '</b><small>' + t.no + '</small></div></div>' +
      (d.rsvpBy ? '<p class="ec-small">' + t.rsvpBy + ' ' + esc(fmtLong(d.rsvpBy, t.locale)) + '</p>' : '') +
      '<div class="ec-wishes">' + (wl.length ? '<h2 style="margin-top:1.2rem">' + t.wishes + '</h2>' + wl.slice(0, 6).map(function (w) { return '<div class="ec-wish"><q>' + esc(w.text) + '</q><b>' + esc(w.name) + '</b></div>'; }).join('') : '') + '</div>' +
      '<div class="ec-row"><button class="ec-btn solid" data-act="sheet-rsvp">' + t.confirm + '</button><button class="ec-btn" data-act="sheet-wish">' + t.write + '</button></div>';
  }
  function barHTML(inv, t) {
    var gift = inv.gift && inv.gift.enabled && (inv.gift.qrs || []).some(function (q) { return q.img; });
    var b = [['call', t.contact], ['music', t.music], ['loc', t.loc]];
    if (gift) b.push(['gift', t.gift]);
    b.push(['rsvp', 'RSVP']);
    return b.map(function (x) { return '<button type="button" data-act="sheet-' + x[0] + '" aria-label="' + esc(x[1]) + '">' + icon(x[0]) + '<span>' + esc(x[1]) + '</span></button>'; }).join('');
  }

  /* ---------- render ---------- */
  function render(keep) {
    var inv = state.invite, tpl = ecardGetTemplate(inv.templateId, inv.templateVersion);
    if (!tpl) { root.innerHTML = '<div class="ec-missing"><h2>This design is no longer available</h2></div>'; return; }
    var lang = inv.lang === 'ms' ? 'ms' : 'en', t = L[lang], d = inv.data;
    var th = tpl.theme, set = function (k, v) { root.style.setProperty(k, v); };
    set('--ec-bg', th.bg); set('--ec-ink', th.ink); set('--ec-muted', th.muted); set('--ec-accent', th.accent); set('--ec-deep', th.accentDeep); set('--ec-on', th.onAccent);
    set('--ec-panel', th.panel); set('--ec-bar', th.bar); set('--ec-barink', th.barInk); set('--ec-hero', th.hero); set('--ec-cover', th.cover); set('--ec-cover2', th.coverEdge);
    set('--ec-script', th.script); set('--ec-serif', th.serif); set('--ec-sans', th.sans);
    /* optional theme keys: when a design leaves them out, ecard.css falls back to the original look */
    var opt = { names: '--ec-names', namesShadow: '--ec-nshadow', line: '--ec-line', line2: '--ec-line2', chip: '--ec-chip', credit: '--ec-credit', seal: '--ec-seal', sealRing: '--ec-sealring', sealInk: '--ec-sealink', sealSmall: '--ec-sealsmall' };
    Object.keys(opt).forEach(function (k) { if (th[k]) set(opt[k], th[k]); else root.style.removeProperty(opt[k]); });
    document.body.style.background = th.page || '';
    var mc = document.querySelector('meta[name=theme-color]'); if (mc) mc.setAttribute('content', th.bar || th.bg);
    var cov = tpl.coverArt ? '<div class="ec-cover-art" aria-hidden="true">' + tpl.coverArt() + '</div>' : '';
    var nm = tpl.nameOrder === 'groom-first' ? ['groom', 'bride'] : ['bride', 'groom'], a = shortName(inv, nm[0]), b = shortName(inv, nm[1]);
    document.title = a + ' & ' + b + ' – ' + t.invited;
    document.documentElement.lang = lang === 'ms' ? 'ms' : 'en';
    var prev = keep ? $('.ec-scroll', root) : null, top = prev ? prev.scrollTop : 0;
    root.className = 'ec-frame' + (state.opened ? ' ec-open ec-opening' : '');
    root.innerHTML = (state.preview ? '<div class="ec-prev">' + t.prev + '</div>' : '') +
      '<div class="ec-art">' + tpl.art() + '</div>' +
      '<div class="ec-scroll" id="ec-scroll">' + sectionsHTML(inv, tpl, lang) + '</div>' +
      '<nav class="ec-bar" aria-label="Invitation menu">' + barHTML(inv, t) + '</nav>' +
      '<div class="ec-shade" data-act="close"></div><div class="ec-sheet" id="ec-sheet" role="dialog" aria-modal="true"></div>' +
      '<div class="ec-cover"><div class="ec-door l">' + cov + '</div><div class="ec-door r">' + cov + '</div><div class="ec-cap">' + t.invited + '</div>' +
      '<button class="ec-seal" type="button" data-act="open" aria-label="' + t.open + '"><strong>' + esc(a.charAt(0)) + ' &amp; ' + esc(b.charAt(0)) + '</strong><small>' + t.open + '</small></button></div>';
    var sc = $('.ec-scroll', root);
    if (state.opened) { $$('.ec-hero,.ec-sec', root).forEach(function (e) { e.classList.add('ec-in'); }); sc.style.scrollBehavior = 'auto'; sc.scrollTop = top; sc.style.scrollBehavior = ''; }
    watch(sc); countdown(); gallery(); setMusic();
  }
  function watch(sc) {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) { $$('.ec-sec', root).forEach(function (e) { e.classList.add('ec-in'); }); return; }
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ec-in'); io.unobserve(e.target); } }); }, { root: sc, threshold: 0.12 });
    $$('.ec-sec', root).forEach(function (e) { io.observe(e); });
  }
  function countdown() {
    clearInterval(timer); var el = $('#ec-cd', root); if (!el) return;
    var tgt = times(state.invite.data.time, state.invite.data.date).start.getTime();
    function tick() {
      var s = Math.max(0, Math.floor((tgt - Date.now()) / 1000)), v = [Math.floor(s / 86400), Math.floor(s % 86400 / 3600), Math.floor(s % 3600 / 60), s % 60];
      $$('b', el).forEach(function (b, i) { b.textContent = i ? ('0' + v[i]).slice(-2) : v[i]; });
    }
    tick(); timer = setInterval(tick, 1000);
  }
  function gallery() {
    var g = $('#ec-gal', root), dots = $$('#ec-dots i', root); if (!g || !dots.length) return;
    g.addEventListener('scroll', function () { var i = Math.round(g.scrollLeft / (g.scrollWidth / dots.length)); dots.forEach(function (x, k) { x.classList.toggle('on', k === i); }); }, { passive: true });
  }

  /* ---------- music ---------- */
  function setMusic() {
    var m = state.invite.music, tr = m && m !== 'none' ? ecardTrack(m) : null;
    if (!tr) { audio.pause(); audio.removeAttribute('src'); audioId = ''; return; }
    if (audioId !== tr.id) { var was = !audio.paused; audio.src = tr.file; audioId = tr.id; if (was && state.opened) audio.play().catch(function () {}); }
  }
  function toggleMusic() { if (!audioId) return; if (audio.paused) audio.play().catch(function () {}); else audio.pause(); markMusic(); }
  function markMusic() { var b = $('.ec-bar [data-act="sheet-music"]', root); if (b) b.classList.toggle('on', !audio.paused); var p = $('#ec-play', root); if (p) { p.innerHTML = audio.paused ? '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; var s = $('#ec-mstate', root); if (s) s.textContent = audio.paused ? L[curLang()].paused : L[curLang()].playing; } }
  audio.addEventListener('play', markMusic); audio.addEventListener('pause', markMusic);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { wasPlaying = !audio.paused; audio.pause(); } else if (wasPlaying && state.opened) audio.play().catch(function () {}); });

  /* ---------- opening and replay ---------- */
  function curLang() { var inv = state.invite, tpl = ecardGetTemplate(inv.templateId, inv.templateVersion); return inv.lang === 'ms' ? 'ms' : 'en'; }
  function open() {
    if (state.opened) return; state.opened = true;
    root.classList.add('ec-opening', 'ec-open');
    if (audioId) audio.play().catch(function () {});
    setTimeout(function () { var h = $('#ec-hero', root); if (h) h.classList.add('ec-in'); }, 900);
  }
  function replay() {
    state.opened = false; audio.pause(); audio.currentTime = 0; closeSheet();
    render(false); var sc = $('.ec-scroll', root); if (sc) sc.scrollTop = 0;
  }

  /* ---------- pop-up sheets ---------- */
  function closeSheet() { root.classList.remove('ec-sheet-open'); }
  function sheet(html) { var s = $('#ec-sheet', root); s.innerHTML = '<button class="ec-x" data-act="close" aria-label="' + L[curLang()].close + '">&times;</button>' + html; s.scrollTop = 0; root.classList.add('ec-sheet-open'); }
  function openSheet(kind) {
    var inv = state.invite, d = inv.data, t = L[curLang()], tr = inv.music && inv.music !== 'none' ? ecardTrack(inv.music) : null;
    var q = encodeURIComponent((d.venue + ' ' + d.address).trim());
    if (kind === 'call') sheet('<h3>' + t.contact + '</h3>' + (d.contactName ? '<p class="ec-big">' + esc(d.contactName) + '</p>' : '') + '<p>' + esc(d.phone) + '</p><div class="ec-row"><a class="ec-btn solid" href="tel:' + esc(String(d.phone).replace(/[^\d+]/g, '')) + '">' + icon('call') + t.call + '</a><a class="ec-btn" href="https://wa.me/' + waNumber(d.phone) + '" target="_blank" rel="noopener">' + icon('wa') + t.wa + '</a></div>');
    else if (kind === 'music') {
      sheet('<h3>' + t.music + '</h3>' + (tr ? '<p class="ec-big">' + esc(tr.title) + '</p><p class="ec-small">' + esc(tr.artist) + '</p><button class="ec-play" id="ec-play" data-act="play" aria-label="Play or pause"></button><p class="ec-small" id="ec-mstate"></p><div class="ec-creditbox">' + ecardCreditLines(tr).map(function (l, i) { return i === 1 ? 'Source: <a href="' + esc(tr.source) + '" target="_blank" rel="noopener">' + esc(tr.source) + '</a>' : esc(l); }).join('<br>') + '</div>' : '<p>' + t.noMusic + '</p>'));
      markMusic();
    }
    else if (kind === 'loc') sheet('<h3>' + t.loc + '</h3><p class="ec-big">' + esc(d.venue) + '</p><p class="ec-small">' + esc(d.address) + '</p><div class="ec-row"><a class="ec-btn solid" target="_blank" rel="noopener" href="' + esc(d.map || 'https://www.google.com/maps/search/?api=1&query=' + q) + '">' + icon('loc') + t.maps + '</a><a class="ec-btn" target="_blank" rel="noopener" href="https://waze.com/ul?q=' + q + '&navigate=yes">' + t.waze + '</a></div>');
    else if (kind === 'gift') sheet('<h3>' + t.gift + '</h3>' + (inv.gift.qrs || []).filter(function (x) { return x.img; }).map(function (x) { return '<div class="ec-qr"><b>' + esc(x.label) + '</b><br><img src="' + x.img + '" alt="QR ' + esc(x.label) + '"><p class="ec-small">' + esc(x.account) + '</p></div>'; }).join(''));
    else if (kind === 'rsvp') rsvpSheet(t, false);
    else if (kind === 'wish') rsvpSheet(t, true);
  }
  function rsvpSheet(t, wishOnly) {
    sheet('<h3>' + (wishOnly ? t.write : t.rsvp) + '</h3><form id="ec-form" novalidate>' +
      '<label class="ec-field"><span>' + t.name + '</span><input name="name" type="text" autocomplete="name" maxlength="60"></label>' +
      (wishOnly ? '' : '<div class="ec-field"><span>' + t.willYou + '</span><div class="ec-seg"><label><input type="radio" name="att" value="1" checked><span>' + t.yes + '</span></label><label><input type="radio" name="att" value="0"><span>' + t.no + '</span></label></div></div>' +
        '<div class="ec-field" id="ec-gs"><span>' + t.guests + '</span><div class="ec-step"><button type="button" data-act="minus" aria-label="-">&minus;</button><output id="ec-gn">1</output><button type="button" data-act="plus" aria-label="+">+</button></div></div>') +
      '<label class="ec-field"><span>' + (wishOnly ? t.wishPh : t.msg) + '</span><textarea name="msg" rows="3" maxlength="300"></textarea></label>' +
      '<p class="ec-small" style="opacity:.8;margin:.2rem 0 .6rem">' + (curLang() === 'ms' ? 'Jawapan anda dikongsi dengan pengantin. Ucapan anda dipaparkan kepada tetamu lain. <a href="info.html?p=privacy" target="_blank" style="color:inherit">Dasar Privasi</a>' : 'Your reply is shared with the couple. Your wishes are shown to other guests. <a href="info.html?p=privacy" target="_blank" style="color:inherit">Privacy Policy</a>') + '</p>' +
      '<div class="ec-err" id="ec-err" role="alert"></div><div class="ec-row"><button class="ec-btn solid" type="submit" style="width:100%">' + t.send + '</button></div></form>');
    var f = $('#ec-form', root), n = 1;
    f.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'plus') n = Math.min(10, n + 1); if (b.dataset.act === 'minus') n = Math.max(1, n - 1);
      $('#ec-gn', root).textContent = n;
    });
    f.addEventListener('change', function () { var g = $('#ec-gs', root); if (g) g.style.display = f.att.value === '1' ? '' : 'none'; });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var name = f.name.value.trim(), msg = f.msg.value.trim(), err = $('#ec-err', root);
      if (!name) { err.textContent = t.nameReq; f.name.focus(); return; }
      if (wishOnly && !msg) { err.textContent = t.wishReq; f.msg.focus(); return; }
      var rec = { name: name, at: new Date().toISOString() }, kind;
      if (wishOnly) { rec.text = msg; kind = 'wishes'; } else { rec.attending = f.att.value === '1'; rec.guests = rec.attending ? n : 0; rec.message = msg; kind = 'rsvps'; }
      if (state.invite.live && !state.preview) {
        var sendBtn = f.querySelector('button[type=submit]'); if (sendBtn) sendBtn.disabled = true;
        window.ECardLive.respond(state.invite, kind, rec).then(done, function () { if (sendBtn) sendBtn.disabled = false; err.textContent = state.invite.lang === 'ms' ? 'Tidak dapat dihantar. Sila cuba lagi.' : 'Could not send. Please try again.'; });
        return;
      }
      if (state.preview || state.sample) state.session[kind].push(rec);
      else { ECardStore.addResponse(state.invite.slug, kind, rec); (state.invite[kind] = state.invite[kind] || []).push(rec); }
      done();
      function done() {
      var box = $('#ec-rs', root), d = state.invite.data, r = responses();
      var att = r.rsvps.filter(function (x) { return x.attending; }).reduce(function (a, x) { return a + (+x.guests || 1); }, 0), nat = r.rsvps.filter(function (x) { return !x.attending; }).length;
      var wl = r.wishes.concat(r.rsvps.filter(function (x) { return x.message; }).map(function (x) { return { name: x.name, text: x.message, at: x.at }; })).sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); });
      box.innerHTML = rsvpBlock(t, att, nat, wl, d);
      sheet('<div class="ec-tick">' + icon('tick') + '</div><h3>' + t.thanks + ', ' + esc(name) + '</h3><p>' + (wishOnly ? '' : (rec.attending ? t.thanksYes : t.thanksNo)) + '</p>' +
        (!wishOnly && rec.attending ? '<p class="ec-small">' + rec.guests + ' · ' + esc(fmtLong(d.date, t.locale)) + '<br>' + esc(d.time) + '<br>' + esc(d.venue) + '</p><div class="ec-row"><button class="ec-btn solid" data-act="cal">' + icon('cal') + t.addCal + '</button></div>' : '') +
        '<div class="ec-row"><button class="ec-btn" data-act="close">' + t.close + '</button></div>');
      }
    });
    setTimeout(function () { if (f.name) f.name.focus({ preventScroll: true }); }, 500);
  }

  /* ---------- events ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var a = b.dataset.act;
    if (a === 'open') open();
    else if (a === 'close') closeSheet();
    else if (a === 'cal') ics(state.invite);
    else if (a === 'play') toggleMusic();
    else if (a.indexOf('sheet-') === 0) openSheet(a.slice(6));
  }

  /* ---------- start ---------- */
  function sampleInvite(tid, lang) {
    return { slug: 'sample', templateId: tid, templateVersion: 0, lang: lang, data: ecardDefaults(lang, tid), photos: [], gift: { enabled: false, qrs: [] }, music: ECARD_DEFAULT_MUSIC, rsvps: [], wishes: [] };
  }
  document.addEventListener('DOMContentLoaded', function () { (window.ECARD_READY || Promise.resolve()).then(start, start); });
  function start() {
    root = $('#ec-app'); var q = new URLSearchParams(location.search);
    state.preview = q.get('preview') === '1'; state.sample = state.preview && q.get('sample') === '1';
    var inv = null;
    if (state.preview) inv = sampleInvite(q.get('t') || ECARD_TEMPLATES[0].id, q.get('lang') === 'ms' ? 'ms' : 'en');
    else { inv = window.ECARD_PRELOAD || ECardStore.get(q.get('i') || ''); if (inv && inv.published === false && q.get('draft') !== '1') inv = null; }
    if (!inv) { root.innerHTML = '<div class="ec-missing"><h2>Invitation not found</h2><p>This link may be wrong, or the invitation has not been published.</p><a href="index.html">THEIDO home</a></div>'; return; }
    state.invite = inv; root.addEventListener('click', onClick);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeSheet(); });
    render(false);
    if (state.preview) {
      window.addEventListener('message', function (e) {
        if (e.origin !== location.origin || !e.data || e.data.theido !== 'ecard') return;
        if (e.data.type === 'update') { state.invite = e.data.invite; state.sample = false; render(true); }
        if (e.data.type === 'replay') replay();
      });
      if (window.parent !== window) window.parent.postMessage({ theido: 'ecard', type: 'ready' }, location.origin);
    }
  }
})();
