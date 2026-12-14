/* THEIDO e-cards, live from Supabase.
   Viewer (ecard.html): loads a published invitation by its link and saves RSVPs and wishes.
   Editor (ecard-editor.html): saves the couple's invitation to their account and uploads photos.
   Load after ecard-data.js and before ecard.js / ecard-editor.js. */
(function () {
  var sb = window.sb;
  var q = new URLSearchParams(location.search), slug = q.get('i') || '';
  var editor = !!document.getElementById('ec-form');
  var LIVE = { me: null };
  window.ECardLive = LIVE;

  function toInv(row) {
    var d = row.data || {};
    return { slug: row.slug, dbId: row.id, ownerId: row.owner_id, live: true, templateId: row.template_id, templateVersion: row.template_version,
      lang: row.lang, published: row.published, data: d.fields || {}, photos: d.photos || [], gift: d.gift || { enabled: false, qrs: [] },
      music: d.music, rsvps: [], wishes: [], feed: null };
  }
  /* Guests only see totals and wishes. Turn the totals into the shape ecard.js already draws */
  function applyFeed(inv, f) {
    f = f || { attending: 0, not_attending: 0, wishes: [] };
    inv.feed = f; inv.rsvps = [];
    if (f.attending > 0) inv.rsvps.push({ attending: true, guests: f.attending });
    for (var i = 0; i < (f.not_attending || 0); i++) inv.rsvps.push({ attending: false });
    inv.wishes = (f.wishes || []).map(function (w) { return { name: w.name, text: w.text, at: w.at }; });
  }

  async function loadViewer() {
    if (!sb || !slug || q.get('preview') === '1') return;
    var r = await sb.from('invitations').select('*').eq('slug', slug).maybeSingle();
    if (!r.data) return;
    var inv = toInv(r.data);
    if (inv.published) { var f = await sb.rpc('invitation_feed', { p_slug: slug }); applyFeed(inv, f.data); }
    window.ECARD_PRELOAD = inv;
  }

  async function loadEditor() {
    if (!sb || !window.THEIDO_auth) return;
    LIVE.me = await THEIDO_auth.profile();
    if (!LIVE.me || !slug) return;
    var r = await sb.from('invitations').select('*').eq('slug', slug).eq('owner_id', LIVE.me.id).maybeSingle();
    if (r.data) window.ECARD_PRELOAD = toInv(r.data);
  }

  /* ---------- guest replies ---------- */
  LIVE.respond = async function (inv, kind, rec) {
    var row = kind === 'wishes'
      ? { invitation_id: inv.dbId, guest_name: rec.name.slice(0, 80), message: rec.text.slice(0, 500) }
      : { invitation_id: inv.dbId, guest_name: rec.name.slice(0, 80), attending: !!rec.attending, pax: rec.attending ? Math.min(20, rec.guests || 1) : 0, message: rec.message ? rec.message.slice(0, 500) : null };
    var r = await sb.from(kind === 'wishes' ? 'wishes' : 'rsvps').insert(row);
    if (r.error) throw r.error;
    var f = await sb.rpc('invitation_feed', { p_slug: inv.slug });
    if (!f.error) applyFeed(inv, f.data);
  };

  /* ---------- saving from the editor ---------- */
  function baseSlug(d) {
    return ((String(d.groom || 'groom').trim().split(/\s+/).pop() + '-' + String(d.bride || 'bride').trim().split(/\s+/).pop())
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
  function toBlob(dataUrl) {
    var p = dataUrl.split(','), mime = /data:([^;]+)/.exec(p[0])[1], bin = atob(p[1]), a = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return new Blob([a], { type: mime });
  }
  async function upload(url, folder, name) {
    if (typeof url !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(url)) return url;
    var blob = toBlob(url), ext = blob.type.split('/')[1].replace('jpeg', 'jpg');
    var path = LIVE.me.id + '/' + folder + '/' + Date.now().toString(36) + '-' + name + '.' + ext;
    var r = await sb.storage.from('invites').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
    if (r.error) throw r.error;
    return sb.storage.from('invites').getPublicUrl(path).data.publicUrl;
  }

  LIVE.save = async function (inv, publish) {
    if (!LIVE.me) throw new Error('Please log in first.');
    if (!inv.dbId || !inv.slug) inv.slug = await freeSlug(inv.data);
    var folder = inv.slug;
    for (var i = 0; i < inv.photos.length; i++) inv.photos[i] = await upload(inv.photos[i], folder, 'photo' + (i + 1));
    var qrs = (inv.gift && inv.gift.qrs) || [];
    for (var k = 0; k < qrs.length; k++) if (qrs[k].img) qrs[k].img = await upload(qrs[k].img, folder, 'qr' + (k + 1));
    var row = { type: '3d', template_id: inv.templateId, template_version: inv.templateVersion || 0, lang: inv.lang === 'ms' ? 'ms' : 'en',
      data: { fields: inv.data, photos: inv.photos, gift: inv.gift, music: inv.music }, published: publish ? true : !!inv.published };
    var r;
    if (inv.dbId) r = await sb.from('invitations').update(row).eq('id', inv.dbId).select('id, slug, published').single();
    else { row.slug = inv.slug; r = await sb.from('invitations').insert(row).select('id, slug, published').single(); }
    if (r.error) throw r.error;
    inv.dbId = r.data.id; inv.slug = r.data.slug; inv.published = r.data.published; inv.live = true;
    return inv;
  };

  LIVE.responses = async function (inv) {
    var r = await Promise.all([
      sb.from('rsvps').select('guest_name, attending, pax, message, created_at').eq('invitation_id', inv.dbId).order('created_at', { ascending: false }),
      sb.from('wishes').select('guest_name, message, created_at').eq('invitation_id', inv.dbId).order('created_at', { ascending: false })
    ]);
    return {
      rsvps: (r[0].data || []).map(function (x) { return { name: x.guest_name, attending: x.attending, guests: x.pax, message: x.message, at: x.created_at }; }),
      wishes: (r[1].data || []).map(function (x) { return { name: x.guest_name, text: x.message, at: x.created_at }; })
    };
  };

  var job = (editor ? loadEditor() : loadViewer()).catch(function (e) { console.warn('THEIDO e-card load failed', e); });
  window.ECARD_READY = Promise.race([job, new Promise(function (r) { setTimeout(r, 6000); })]);
})();
