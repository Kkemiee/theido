/* THEIDO admin dashboard, live data from Supabase.
   Approving and rejecting goes through set_vendor_status, which checks the admin role in the database. */
(function () {
  var sb = window.sb;
  if (!sb) return;
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 2800);
  }
  function day(d) { return d ? new Date(d).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '–'; }
  function setText(id, v) { var el = document.getElementById(id); if (el) el.textContent = v; }

  var pending = [];

  async function counts() {
    var q = function (t, f) { var x = sb.from(t).select('id', { count: 'exact', head: true }); return f ? f(x) : x; };
    var r = await Promise.all([
      q('profiles', function (x) { return x.eq('role', 'couple'); }),
      q('vendors'),
      q('vendors', function (x) { return x.eq('status', 'pending'); }),
      q('vendors', function (x) { return x.eq('status', 'approved'); })
    ]);
    setText('ad-couples', r[0].count || 0);
    setText('ad-vtotal', r[1].count || 0);
    setText('ad-pend', r[2].count || 0);
    setText('ad-pend2', r[2].count || 0);
    setText('ad-active', r[3].count || 0);
  }

  async function loadPending() {
    var body = $('#ad-pend-rows'); if (!body) return;
    var r = await sb.from('vendors').select('*, vendor_areas(state, district)').eq('status', 'pending').order('created_at');
    if (r.error) { body.innerHTML = '<tr><td colspan="6">Could not load vendors. ' + esc(r.error.message) + '</td></tr>'; return; }
    pending = r.data || [];
    if (!pending.length) { body.innerHTML = '<tr><td colspan="6">No vendors waiting for approval.</td></tr>'; return; }
    body.innerHTML = pending.map(function (v) {
      var states = Array.from(new Set((v.vendor_areas || []).map(function (a) { return a.state; }))).join(', ');
      var plan = v.plan === 'trial' ? 'Trial to ' + day(v.trial_end) : (v.plan === 'paid' ? 'Paid' : 'Fee not paid');
      return '<tr><td><b>' + esc(v.name) + '</b><br><small>' + esc(v.contact_person || '') + '</small></td><td>' + esc(v.category) + '</td><td>' + esc(states || '–') + '</td><td>' + esc(plan) + '</td>' +
        '<td><span class="pill warn">Pending</span></td>' +
        '<td><button class="btn btn-sm" data-view="' + v.id + '">View</button> <button class="btn btn-sm" data-set="approved" data-id="' + v.id + '">Approve</button> <button class="btn btn-sm" data-set="rejected" data-id="' + v.id + '">Reject</button></td></tr>';
    }).join('');
  }

  async function loadCouples() {
    var body = $('#ad-couple-rows'); if (!body) return;
    var r = await sb.from('profiles').select('username, email, full_name, created_at').eq('role', 'couple').order('created_at', { ascending: false }).limit(200);
    if (r.error) { body.innerHTML = '<tr><td colspan="4">Could not load couples.</td></tr>'; return; }
    body.innerHTML = (r.data || []).length ? r.data.map(function (p) {
      return '<tr><td>' + esc(p.full_name || '–') + '</td><td>' + esc(p.username) + '</td><td>' + esc(p.email) + '</td><td>' + day(p.created_at) + '</td></tr>';
    }).join('') : '<tr><td colspan="4">No couples yet.</td></tr>';
  }

  function details(v) {
    var areas = {};
    (v.vendor_areas || []).forEach(function (a) { (areas[a.state] = areas[a.state] || []).push(a.district); });
    var row = function (k, val) { return val ? '<tr><th style="text-align:left;padding-right:1rem">' + k + '</th><td>' + esc(val) + '</td></tr>' : ''; };
    var pics = (v.logo_url ? '<img src="' + esc(v.logo_url) + '" alt="Logo" style="width:72px;height:72px;object-fit:cover;border-radius:50%;margin-right:.6rem">' : '') +
      (v.cover_url ? '<img src="' + esc(v.cover_url) + '" alt="Cover" style="height:72px;max-width:220px;object-fit:cover;border-radius:10px">' : '');
    var html = '<h3>' + esc(v.name) + '</h3>' + (pics ? '<div style="display:flex;align-items:center;margin:.6rem 0">' + pics + '</div>' : '<p class="hint">No logo or cover uploaded.</p>') + '<div class="tbl-wrap" style="margin:.8rem 0"><table>' +
      row('Category', v.category) + row('Contact person', v.contact_person) + row('Email', v.email) + row('Phone', v.phone) + row('WhatsApp', v.whatsapp) +
      row('Address', v.address) + row('Instagram', v.instagram) + row('Facebook', v.facebook) + row('TikTok', v.tiktok) + row('Website', v.website) +
      row('Plan', v.plan === 'trial' ? 'Free trial until ' + day(v.trial_end) : 'Yearly fee not paid yet') + row('Registered', day(v.created_at)) +
      '</table></div><p style="white-space:pre-wrap">' + esc(v.description || '') + '</p>' +
      '<h4 style="margin-top:1rem">Service areas</h4>' + Object.keys(areas).map(function (s) { return '<p><b>' + esc(s) + '</b>: ' + esc(areas[s].join(', ')) + '</p>'; }).join('');
    if (window.THEIDO_modal) THEIDO_modal(html, true);
  }

  document.addEventListener('click', async function (e) {
    var b = e.target.closest && e.target.closest('#ad-pend-rows button');
    if (!b) return;
    if (b.dataset.view) { var v = pending.filter(function (x) { return x.id === b.dataset.view; })[0]; if (v) details(v); return; }
    var status = b.dataset.set, name = b.closest('tr').querySelector('b').textContent;
    if (!window.confirm((status === 'approved' ? 'Approve ' : 'Reject ') + name + '?')) return;
    b.disabled = true;
    var r = await sb.rpc('set_vendor_status', { p_vendor_id: b.dataset.id, p_status: status });
    if (r.error) { b.disabled = false; toast('Could not update. ' + r.error.message); return; }
    toast(name + (status === 'approved' ? ' approved. The listing can now go public.' : ' rejected.'));
    loadPending(); counts();
  });

  async function start() {
    var p = window.THEIDO_auth ? await THEIDO_auth.profile() : null;
    if (!p || p.role !== 'admin') return;
    loadPending(); loadCouples(); counts();
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);

  /* ---------- Contact Us messages ---------- */
  var contactFilter = 'open', contacts = [];
  async function loadContacts() {
    var body = $('#ad-contact-rows'); if (!body) return;
    var r = await sb.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(300);
    if (r.error) { body.innerHTML = '<tr><td colspan="6">Could not load messages. ' + esc(r.error.message) + '</td></tr>'; return; }
    contacts = r.data || [];
    var open = contacts.filter(function (m) { return m.status === 'New'; }).length, n = $('#ad-contact-n');
    if (n) { n.textContent = open; n.hidden = !open; }
    drawContacts();
  }
  function drawContacts() {
    var body = $('#ad-contact-rows'); if (!body) return;
    var list = contacts.filter(function (m) { return contactFilter === 'all' || m.status === 'New'; });
    if (!list.length) { body.innerHTML = '<tr><td colspan="6">' + (contactFilter === 'all' ? 'No messages yet.' : 'No open messages.') + '</td></tr>'; return; }
    body.innerHTML = list.map(function (m) {
      var subj = encodeURIComponent('Re: your message to THEIDO');
      var pill = m.status === 'New' ? '<span class="pill warn">New</span>' : m.status === 'Replied' ? '<span class="pill ok">Replied</span>' : '<span class="pill">Closed</span>';
      return '<tr><td>' + day(m.created_at) + '</td><td><b>' + esc(m.name) + '</b><br><small>' + esc(m.email) + '</small></td><td>' + (m.topic === 'Privacy' ? '<span class="pill warn">Privacy</span>' : esc(m.topic)) + '</td>' +
        '<td style="white-space:pre-wrap;max-width:360px">' + esc(m.message) + '</td><td>' + pill + '</td>' +
        '<td><div class="btn-row"><a class="btn btn-sm" href="mailto:' + esc(m.email) + '?subject=' + subj + '">Reply by email</a>' +
        (m.status === 'New' ? '<button class="btn btn-sm" data-cm="Replied" data-id="' + m.id + '">Mark Replied</button>' : '') +
        (m.status !== 'Closed' ? '<button class="btn btn-sm" data-cm="Closed" data-id="' + m.id + '">Close</button>' : '<button class="btn btn-sm" data-cm="New" data-id="' + m.id + '">Reopen</button>') + '</div></td></tr>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cm]');
    if (b) {
      b.disabled = true;
      sb.from('contact_messages').update({ status: b.getAttribute('data-cm') }).eq('id', +b.getAttribute('data-id')).then(function (r) {
        if (r.error) { toast('Could not update. ' + r.error.message); b.disabled = false; return; }
        toast('Message marked ' + b.getAttribute('data-cm') + '.'); loadContacts();
      });
      return;
    }
    var f = e.target.closest && e.target.closest('#ad-contact-f [data-f]');
    if (f) {
      contactFilter = f.getAttribute('data-f');
      document.querySelectorAll('#ad-contact-f .chip').forEach(function (c) { c.classList.toggle('on', c === f); });
      drawContacts();
    }
  });
  if (document.getElementById('ad-contact-rows')) {
    var startContacts = function () { loadContacts(); setInterval(function () { if (!document.hidden) loadContacts(); }, 60000); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startContacts); else startContacts();
  }
})();
