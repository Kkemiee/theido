/* THEIDO 2D invitations, live from Supabase.
   Editor (invitation-editor.html): saves drafts, publishes and uploads the photo and QR codes.
   Viewer (invite.html?i=link): shows a published invitation to guests and saves RSVPs and wishes.
   Load after script.js. Needs supabase-config.js and auth.js. */
(function () {
  var sb = window.sb, T = window.THEIDO;
  if (!sb || !T) return;
  var q = new URLSearchParams(location.search), slug = (q.get('i') || '').toLowerCase();
  var page = document.body.getAttribute('data-page');
  var IL = { me: null, preload: null, notFound: false };
  window.InviteLive = IL;

  /* ---------- only safe links and pictures reach the page ---------- */
  var STORE = (window.THEIDO_SUPABASE_URL || 'https://wsetdywuqcztpxquyetk.supabase.co') + '/storage/v1/object/public/invites/';
  function safeImg(u) {
    u = String(u || '');
    if (u.indexOf(STORE) === 0 && /^[^"'<>\s\\]+$/.test(u)) return u;
    if (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(u)) return u;
    if (/^data:image\/svg\+xml;utf8,[^"'<>\s\\]+$/.test(u)) return u;
    return '';
  }
  function safeLink(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s"'<>\\]+$/i.test(u) ? u : ''; }
  IL.safeImg = safeImg; IL.safeLink = safeLink;
  function clean(d) {
    d = d || {};
    var f = d.fields || {}, out = {};
    ['bride', 'groom', 'parents', 'type', 'date', 'time', 'venue', 'address', 'message', 'rsvp', 'phone'].forEach(function (k) { out[k] = String(f[k] == null ? '' : f[k]).slice(0, 1000); });
    out.map = safeLink(f.map);
    var g = d.gift || {};
    return { fields: out, photo: safeImg(d.photo),
      gift: { enabled: !!g.enabled, qrs: (g.qrs || []).slice(0, 5).map(function (x) { return { label: String(x.label || '').slice(0, 60), account: String(x.account || '').slice(0, 80), img: safeImg(x.img) }; }) } };
  }
  IL.clean = clean;

  /* ---------- pictures: resize in the browser before upload (bucket limit 2 MB) ---------- */
  IL.shrink = function (file, keepPng) {
    return new Promise(function (ok, bad) {
      if (!file || !/^image\//.test(file.type)) { bad(new Error('Please choose a picture file.')); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onerror = function () { URL.revokeObjectURL(url); bad(new Error('This picture could not be opened. Please try a JPG or PNG.')); };
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1600, s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
        if (keepPng) { var p = c.toDataURL('image/png'); if (p.length * 0.75 < 900000) { ok(p); return; } }
        var qual = 0.86, out = c.toDataURL('image/jpeg', qual);
        while (out.length * 0.75 > 1800000 && qual > 0.4) { qual -= 0.1; out = c.toDataURL('image/jpeg', qual); }
        ok(out);
      };
      img.src = url;
    });
  };
  function toBlob(dataUrl) {
    var p = dataUrl.split(','), mime = /data:([^;]+)/.exec(p[0])[1], bin = atob(p[1]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: mime });
  }
  async function upload(url, folder, name) {
    if (typeof url !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(url)) return url;
    var blob = toBlob(url), ext = blob.type.split('/')[1].replace('jpeg', 'jpg');
    var path = IL.me.id + '/' + folder + '/' + Date.now().toString(36) + '-' + name + '.' + ext;
    var r = await sb.storage.from('invites').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (r.error) throw r.error;
    return sb.storage.from('invites').getPublicUrl(path).data.publicUrl;
  }

  /* ---------- link names ---------- */
  function baseSlug(d) {
    return ((String(d.groom || 'groom').trim().split(/\s+/)[0] + '-' + String(d.bride || 'bride').trim().split(/\s+/)[0])
      .toLowerCase().replace(/[^a-z0-9-]/g, '') || 'our-wedding').slice(0, 50);
  }
  async function freeSlug(d) {
    var base = baseSlug(d); if (base.length < 3) base = 'our-wedding';
    for (var n = 1; n < 50; n++) {
      var s = n === 1 ? base : base + '-' + n;
      var r = await sb.rpc('invitation_slug_available', { p_slug: s });
      if (r.error) throw r.error;
      if (r.data === true) return s;
    }
    return base + '-' + Date.now().toString(36);
  }
  IL.linkFor = function (s) { return location.origin + '/invite.html?i=' + encodeURIComponent(s); };

  /* inv = { dbId, slug, templateId, lang, published, data: { fields, photo, gift } } */
  IL.save = async function (inv, publish) {
    if (!IL.me) throw new Error('Please log in first.');
    if (!inv.dbId || !inv.slug) inv.slug = await freeSlug(inv.data.fields);
    var d = inv.data;
    d.photo = await upload(d.photo, inv.slug, 'photo');
    var qrs = (d.gift && d.gift.qrs) || [];
    for (var k = 0; k < qrs.length; k++) if (qrs[k].img) qrs[k].img = await upload(qrs[k].img, inv.slug, 'qr' + (k + 1));
    var row = { type: '2d', template_id: inv.templateId, template_version: 0, lang: inv.lang === 'ms' ? 'ms' : 'en', data: d, published: publish ? true : !!inv.published };
    var r;
    if (inv.dbId) r = await sb.from('invitations').update(row).eq('id', inv.dbId).select('id, slug, published').single();
    else { row.slug = inv.slug; r = await sb.from('invitations').insert(row).select('id, slug, published').single(); }
    if (r.error) throw r.error;
    inv.dbId = r.data.id; inv.slug = r.data.slug; inv.published = r.data.published;
    return inv;
  };
  IL.unpublish = async function (inv) {
    var r = await sb.from('invitations').update({ published: false }).eq('id', inv.dbId).select('published').single();
    if (r.error) throw r.error;
    inv.published = false; return inv;
  };
  IL.responses = async function (inv) {
    var r = await Promise.all([
      sb.from('rsvps').select('guest_name, attending, pax, message, created_at').eq('invitation_id', inv.dbId).order('created_at', { ascending: false }),
      sb.from('wishes').select('guest_name, message, created_at').eq('invitation_id', inv.dbId).order('created_at', { ascending: false })
    ]);
    return { rsvps: r[0].data || [], wishes: r[1].data || [] };
  };

  /* ---------- load before the page draws ---------- */
  async function load() {
    if (window.THEIDO_auth) { try { IL.me = await THEIDO_auth.profile(); } catch (e) {} }
    if (!slug) return;
    var r = page === 'editor'
      ? (IL.me ? await sb.from('invitations').select('*').eq('slug', slug).eq('owner_id', IL.me.id).eq('type', '2d').maybeSingle() : { data: null })
      : await sb.from('invitations').select('id, slug, type, template_id, lang, data, published, owner_id').eq('slug', slug).maybeSingle();
    if (!r.data) { IL.notFound = true; return; }
    if (r.data.type !== '2d' && page !== 'editor') { location.replace('ecard.html?i=' + encodeURIComponent(slug)); return; }
    IL.preload = { dbId: r.data.id, slug: r.data.slug, templateId: r.data.template_id, lang: r.data.lang, published: r.data.published,
      mine: !!(IL.me && r.data.owner_id === IL.me.id), data: clean(r.data.data) };
  }
  var job = load().catch(function (e) { console.warn('THEIDO invitation load failed', e); });
  (window.THEIDO_waits = window.THEIDO_waits || []).push(Promise.race([job, new Promise(function (r) { setTimeout(r, 6000); })]));

  /* ---------- guest page ---------- */
  T.pages.invite = function () {
    var $ = T.$, esc = T.esc, inv = IL.preload, root = $('#iv-root');
    if (!inv) {
      root.innerHTML = '<div class="box center" style="padding:2.5rem;max-width:520px;margin:0 auto"><h2 style="font-size:1.9rem">Invitation not found</h2><p style="margin:.6rem 0 1.2rem">This link is not valid, or the couple has not published it yet. Please check the link with the couple.</p><a class="btn" href="index.html">Go to THEIDO</a></div>';
      return;
    }
    var f = inv.data.fields, ms = inv.lang === 'ms', t = getTemplate(inv.templateId);
    var L = ms
      ? { rsvp: 'Sahkan Kehadiran', name: 'Nama anda', att: 'Adakah anda akan hadir?', yes: 'Ya, saya akan hadir', no: 'Maaf, tidak dapat hadir', pax: 'Bilangan tetamu (termasuk anda)', msg: 'Ucapan untuk pengantin (pilihan)', send: 'Hantar', thanks: 'Terima kasih! Jawapan anda telah dihantar.', note: 'Jawapan anda dikongsi dengan pengantin. Ucapan anda dipaparkan kepada tetamu lain. <a href="info.html?p=privacy">Dasar Privasi</a>', wishes: 'Ucapan Tetamu', going: 'tetamu akan hadir', none: 'Belum ada ucapan. Jadilah yang pertama!', fill: 'Sila isi nama anda.', draft: 'Draf. Hanya anda boleh melihat jemputan ini sehingga ia diterbitkan.' }
      : { rsvp: 'RSVP', name: 'Your name', att: 'Will you attend?', yes: 'Yes, I will attend', no: 'Sorry, I can\'t make it', pax: 'Number of guests (including you)', msg: 'Wishes for the couple (optional)', send: 'Send', thanks: 'Thank you! Your reply has been sent.', note: 'Your reply is shared with the couple. Your wishes are shown to other guests. <a href="info.html?p=privacy">Privacy Policy</a>', wishes: 'Wishes from Guests', going: 'guests attending', none: 'No wishes yet. Be the first!', fill: 'Please enter your name.', draft: 'Draft. Only you can see this invitation until it is published.' };
    document.title = (f.bride || 'Bride') + ' & ' + (f.groom || 'Groom') + ' – THEIDO';
    window.THEIDO_GIFT = { qrs: inv.data.gift.enabled ? inv.data.gift.qrs.filter(function (x) { return x.img; }) : [] };
    var d = Object.assign({}, f, { lang: inv.lang, photo: inv.data.photo, gift: window.THEIDO_GIFT.qrs.length > 0 });
    root.innerHTML = (inv.published ? '' : '<div class="alert" style="max-width:520px;margin:0 auto 1rem">' + L.draft + '</div>') +
      '<div class="iv-card">' + T.renderInvitation(t, d) + '</div>' +
      (inv.published ? '<form class="form-card iv-box" id="iv-form"><h3>' + L.rsvp + '</h3>' +
        '<div class="field"><label for="iv-n">' + L.name + '</label><input id="iv-n" maxlength="80" required></div>' +
        '<div class="field"><span class="lbl">' + L.att + '</span><label class="chk"><input type="radio" name="iv-a" value="1" checked> ' + L.yes + '</label><label class="chk"><input type="radio" name="iv-a" value="0"> ' + L.no + '</label></div>' +
        '<div class="field" id="iv-pw"><label for="iv-p">' + L.pax + '</label><input id="iv-p" type="number" min="1" max="20" value="1"></div>' +
        '<div class="field"><label for="iv-m">' + L.msg + '</label><textarea id="iv-m" rows="3" maxlength="500"></textarea></div>' +
        '<p class="hint">' + L.note + '</p><p class="hint" id="iv-err" style="color:#a33"></p><button class="btn btn-primary btn-block" type="submit">' + L.send + '</button></form>' +
        '<div class="form-card iv-box"><h3>' + L.wishes + '</h3><p class="hint" id="iv-count"></p><div id="iv-wishes"></div></div>' : '');
    if (!inv.published) return;
    function drawFeed(x) {
      x = x || { attending: 0, wishes: [] };
      $('#iv-count').textContent = x.attending + ' ' + L.going;
      $('#iv-wishes').innerHTML = (x.wishes || []).length ? x.wishes.map(function (w) { return '<div class="iv-wish"><b>' + esc(w.name) + '</b><p>' + esc(w.text) + '</p></div>'; }).join('') : '<p class="hint">' + L.none + '</p>';
    }
    function feed() { return sb.rpc('invitation_feed', { p_slug: inv.slug }).then(function (r) { drawFeed(r.data); }); }
    feed();
    $('#iv-form').addEventListener('change', function () { $('#iv-pw').style.display = $('input[name="iv-a"]:checked').value === '1' ? '' : 'none'; });
    $('#iv-form').addEventListener('submit', async function (e) {
      e.preventDefault();
      var n = $('#iv-n').value.trim(), yes = $('input[name="iv-a"]:checked').value === '1', b = e.target.querySelector('button');
      if (!n) { $('#iv-err').textContent = L.fill; return; }
      b.disabled = true;
      var r = await sb.from('rsvps').insert({ invitation_id: inv.dbId, guest_name: n.slice(0, 80), attending: yes,
        pax: yes ? Math.max(1, Math.min(20, +$('#iv-p').value || 1)) : 0, message: $('#iv-m').value.trim().slice(0, 500) || null });
      if (r.error) { b.disabled = false; $('#iv-err').textContent = r.error.message; return; }
      e.target.innerHTML = '<div class="center"><div style="font-size:2.2rem;color:var(--sage-d)">&#10003;</div><p>' + L.thanks + '</p></div>';
      feed();
    });
  };
})();
