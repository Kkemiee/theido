/* THEIDO – marketplace UI: messaging, quotations, checkout, vendor and admin dashboards.
   Depends on data.js, store.js and script.js (window.THEIDO helpers).
   All payments, WhatsApp messages and emails are SIMULATED. */
(function () {
  'use strict';
  const H = window.THEIDO, { $, $$, esc, toast, modal, closeModal, rm, ago } = H;
  const D = () => TD.db();
  const money = (n) => 'RM' + Number(n || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dshort = (iso) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
  const dtime = (t) => new Date(t).toLocaleString('en-MY', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  /* ---------- status pills ---------- */
  const PILL = { 'New Enquiry': 'new', 'Vendor Replied': '', 'Quotation Sent': 'warn', 'Awaiting Customer Confirmation': 'warn', 'Awaiting Payment': 'warn', 'Booking Confirmed': 'ok', 'Service Completed': 'ok', 'Cancelled': 'no', 'Refund Pending': 'no', 'Refunded': '',
    Sent: 'warn', Viewed: 'warn', 'Changes Requested': 'warn', Accepted: 'ok', Declined: 'no', Superseded: '', Expired: 'no', Pending: 'warn', Succeeded: 'ok', Failed: 'no', Scheduled: 'warn', Paid: 'ok', 'On hold': 'no', Requested: 'warn', Rejected: 'no', Open: 'warn', Resolved: 'ok', Charge: 'ok', Reversal: 'no', Delivered: 'ok', Joined: 'ok', Invited: 'warn', 'Recover from vendor': 'no' };
  const pill = (s) => `<span class="pill ${PILL[s] || ''}">${esc(s)}</span>`;
  const STEP_ORDER = ['New Enquiry', 'Vendor Replied', 'Quotation Sent', 'Awaiting Customer Confirmation', 'Awaiting Payment', 'Booking Confirmed', 'Service Completed'];
  function stepper(status) {
    const i = STEP_ORDER.indexOf(status);
    if (i < 0) return `<div class="stepper closed">${pill(status)}</div>`;
    const short = ['Enquiry', 'Replied', 'Quote sent', 'Reviewing', 'Payment', 'Confirmed', 'Completed'];
    return `<ol class="stepper">${short.map((s, k) => `<li class="${k < i ? 'done' : k === i ? 'cur' : ''}">${s}</li>`).join('')}</ol>`;
  }

  /* ---------- dashboard router: #panel/arg ---------- */
  function Dash(renderers) {
    const btns = $$('.side button[data-panel]');
    function show(id, arg) {
      if (!$('#' + id)) id = btns[0].getAttribute('data-panel');
      btns.forEach((b) => b.classList.toggle('on', b.getAttribute('data-panel') === id));
      $$('.panel').forEach((p) => p.classList.toggle('on', p.id === id));
      if (renderers[id]) renderers[id](arg);
      if (renderers._badges) renderers._badges();
      H.refreshBell();
    }
    function route() { const h = decodeURIComponent(location.hash.slice(1)).split('/'); show(h[0] || btns[0].getAttribute('data-panel'), h[1]); }
    btns.forEach((b) => b.addEventListener('click', () => { const id = b.getAttribute('data-panel'); if (location.hash.slice(1) === id) route(); else location.hash = id; window.scrollTo({ top: 0 }); }));
    document.addEventListener('click', (e) => { const g = e.target.closest('[data-goto]'); if (g) { e.preventDefault(); location.hash = g.getAttribute('data-goto'); window.scrollTo({ top: 0 }); } });
    window.addEventListener('hashchange', route);
    route();
    return { refresh: route };
  }
  function badge(panel, n) { const b = $(`.side button[data-panel="${panel}"]`); if (!b) return; let s = b.querySelector('.sb'); if (!s) { s = document.createElement('span'); s.className = 'sb'; b.appendChild(s); } s.textContent = n; s.hidden = !n; }

  /* ---------- month grid (availability + wedding calendar) ---------- */
  function monthGrid(y, m, cell) {
    const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate(), pad = (first.getDay() + 6) % 7;
    let h = '<div class="mgrid">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<div class="mg-h">${d}</div>`).join('');
    for (let i = 0; i < pad; i++) h += '<div class="mg-c empty"></div>';
    for (let d = 1; d <= days; d++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, c = cell(iso) || {};
      h += `<div class="mg-c ${c.cls || ''}" data-day="${iso}"${c.title ? ` title="${esc(c.title)}"` : ''}><span class="mg-d">${d}</span>${c.html || ''}</div>`;
    }
    return h + '</div>';
  }
  function monthNav(state, rerender) {
    const label = new Date(state.y, state.m, 1).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
    return { html: `<div class="mnav"><button class="btn btn-sm" type="button" data-mn="-1" aria-label="Previous month">&larr;</button><b>${label}</b><button class="btn btn-sm" type="button" data-mn="1" aria-label="Next month">&rarr;</button></div>`,
      bind(root) { $$('[data-mn]', root).forEach((b) => b.addEventListener('click', () => { state.m += +b.getAttribute('data-mn'); if (state.m < 0) { state.m = 11; state.y--; } if (state.m > 11) { state.m = 0; state.y++; } rerender(); })); } };
  }

  /* ---------- quotation card ---------- */
  function quoteCard(q, viewer) {
    const b = TD.bookingForEnq(q.enqId), live = ['Sent', 'Viewed', 'Changes Requested'].indexOf(q.status) > -1;
    let act = '';
    if (viewer === 'customer' && live) act = `<div class="btn-row"><button class="btn btn-primary btn-sm" data-q-accept="${q.id}">Accept Quotation</button><button class="btn btn-sm" data-q-change="${q.id}">Request Changes</button><button class="btn btn-sm" data-q-ask="${q.enqId}">Ask a Question</button><button class="btn btn-sm" data-q-decline="${q.id}">Decline</button></div>`;
    if (viewer === 'customer' && q.status === 'Accepted' && b && b.status === 'Awaiting Payment') act = `<div class="btn-row"><a class="btn btn-gold" href="checkout.html?b=${b.id}">Book Now</a></div>`;
    if (viewer === 'customer' && q.status === 'Accepted' && b && b.ref && TD.outstanding(b) > 0 && b.status === 'Booking Confirmed') act = `<div class="btn-row"><a class="btn btn-sm" href="checkout.html?b=${b.id}&amp;type=balance">Pay Balance ${money(TD.outstanding(b))}</a></div>`;
    if (viewer === 'vendor' && q.status === 'Changes Requested') act = `<div class="btn-row"><button class="btn btn-primary btn-sm" data-q-revise="${q.enqId}">Send Revised Quotation</button></div>`;
    return `<div class="quote"><div class="quote-h"><div><span class="tag">Quotation ${esc(q.id)}</span><h4>${esc(q.pkg)}</h4></div>${pill(q.status)}</div>
      <table class="kv"><tbody>
      <tr><td>Description</td><td>${esc(q.desc)}</td></tr>
      <tr><td>Event date</td><td>${esc(TD.fmtLongDate(q.date))}</td></tr><tr><td>Location</td><td>${esc(q.location)}</td></tr>
      <tr><td>Included</td><td>${esc(q.included)}</td></tr>${q.extras ? `<tr><td>Additional charges</td><td>${esc(q.extras)}</td></tr>` : ''}
      <tr><td>Total price</td><td><b>${money(q.total)}</b></td></tr><tr><td>Deposit</td><td>${q.deposit ? money(q.deposit) : 'Not required (full payment)'}</td></tr>
      <tr><td>Payment schedule</td><td>${esc(q.schedule)}</td></tr><tr><td>Valid until</td><td>${esc(TD.fmtLongDate(q.validUntil))}</td></tr>
      <tr><td>Terms &amp; cancellation</td><td>${esc(q.terms)}</td></tr>${q.changeNote ? `<tr><td>Change requested</td><td>${esc(q.changeNote)}</td></tr>` : ''}
      </tbody></table>${act}</div>`;
  }
  function bindQuoteActions(root, after) {
    root.addEventListener('click', (e) => {
      const t = e.target.closest('[data-q-accept],[data-q-change],[data-q-decline],[data-q-ask],[data-q-revise]'); if (!t) return;
      if (t.dataset.qAccept) {
        const q = TD.quote(t.dataset.qAccept);
        modal(`<h3>Accept quotation?</h3><p style="margin:.6rem 0">${esc(q.pkg)} for <b>${money(q.total)}</b>. You will be taken to secure checkout to pay ${q.deposit ? 'the deposit of ' + money(q.deposit) + ' or the full amount' : 'the full amount'}. The booking is confirmed only after payment is confirmed.</p><div class="btn-row"><button class="btn btn-primary" id="qa-yes">Accept and Continue</button><button class="btn" id="qa-no">Cancel</button></div>`);
        $('#qa-no').onclick = closeModal;
        $('#qa-yes').onclick = () => { const b = TD.acceptQuote(q.id); if (b && b.pending) { closeModal(); return; } if (!b) { toast('This quotation has expired. Ask the vendor for a new one.'); closeModal(); after(); return; } location.href = 'checkout.html?b=' + b.id; };
      } else if (t.dataset.qChange) {
        modal(`<h3>Request changes</h3><div class="field"><label for="qc-n">What would you like changed?</label><textarea id="qc-n" rows="4"></textarea></div><button class="btn btn-primary" id="qc-go">Send Request</button>`);
        $('#qc-go').onclick = () => { const n = $('#qc-n').value.trim(); if (n.length < 5) { toast('Please describe the change.'); return; } TD.requestChange(t.dataset.qChange, n); closeModal(); toast('Change request sent to the vendor.'); after(); };
      } else if (t.dataset.qDecline) {
        modal(`<h3>Decline quotation</h3><div class="field"><label for="qd-n">Reason (optional)</label><textarea id="qd-n" rows="3"></textarea></div><button class="btn" id="qd-go">Decline Quotation</button>`);
        $('#qd-go').onclick = () => { TD.declineQuote(t.dataset.qDecline, $('#qd-n').value.trim()); closeModal(); toast('Quotation declined.'); after(); };
      } else if (t.dataset.qAsk) { const box = root.querySelector('.composer textarea'); if (box) { box.focus(); box.placeholder = 'Ask the vendor about this quotation…'; } else location.hash = 'p-msg/' + t.dataset.qAsk; }
      else if (t.dataset.qRevise) quoteForm(t.dataset.qRevise, after);
    });
  }

  /* ---------- vendor quotation form ---------- */
  function quoteForm(enqId, after) {
    const e = TD.enq(enqId), v = TD.vendor(e.vendorId), pk = vendorPackages(v), prev = TD.quotesFor(enqId)[0];
    const base = pk.filter((p) => p.name === e.service)[0] || pk[0] || { name: e.service, price: 0, desc: '' };
    const val = TD.addDaysIso(TD.isoDay(TD.now()), 14), dp = D().settings.depositDefault;
    modal(`<h3>${prev ? 'Revised' : 'New'} quotation for ${esc(e.customer.name)}</h3><p class="hint" style="margin-bottom:1rem">Enquiry ${e.id} · ${esc(e.service)} · ${esc(TD.fmtLongDate(e.date))}</p>
      <form id="qf" novalidate>
      <div class="field"><label for="qf-pkg">Service or package name</label><input id="qf-pkg" list="qf-pkgs" required value="${esc(prev ? prev.pkg : base.name)}"><datalist id="qf-pkgs">${pk.map((p) => `<option value="${esc(p.name)}">`).join('')}</datalist></div>
      <div class="field"><label for="qf-desc">Service description</label><textarea id="qf-desc" rows="2" required>${esc(prev ? prev.desc : base.desc)}</textarea></div>
      <div class="row2"><div class="field"><label for="qf-date">Event date</label><input id="qf-date" type="date" required value="${esc(e.date)}"></div><div class="field"><label for="qf-loc">Service location</label><input id="qf-loc" required value="${esc(e.location)}"></div></div>
      <div class="row2"><div class="field"><label for="qf-total">Total price (RM)</label><input id="qf-total" type="number" min="1" step="1" required value="${prev ? prev.total : base.price}"></div><div class="field"><label for="qf-dep">Deposit (RM, 0 if full payment)</label><input id="qf-dep" type="number" min="0" step="1" value="${prev ? prev.deposit : Math.round(base.price * dp / 100)}"></div></div>
      <div class="field"><label for="qf-sched">Payment schedule</label><input id="qf-sched" required value="${esc(prev ? prev.schedule : dp + '% deposit to confirm. Balance 30 days before the event.')}"></div>
      <div class="field"><label for="qf-inc">Included services</label><textarea id="qf-inc" rows="2" required>${esc(prev ? prev.included : (v.services || []).join(', '))}</textarea></div>
      <div class="field"><label for="qf-ext">Additional charges (if any)</label><input id="qf-ext" value="${esc(prev ? prev.extras : '')}"></div>
      <div class="row2"><div class="field"><label for="qf-valid">Valid until</label><input id="qf-valid" type="date" required value="${val}"></div><div class="field"><label>Your net after commission</label><div class="fee-line" id="qf-net" style="margin:0"></div></div></div>
      <div class="field"><label for="qf-terms">Terms and cancellation policy</label><textarea id="qf-terms" rows="3" required>${esc(prev ? prev.terms : 'Deposit is non-refundable within 60 days of the event. Date changes are subject to availability.')}</textarea></div>
      <div id="qf-err" class="form-err" role="alert"></div><button class="btn btn-primary btn-block" type="submit">Send Quotation</button></form>`, true);
    const net = () => { const t = +$('#qf-total').value || 0, c = TD.calc(t, TD.rate(v.cat)); $('#qf-net').innerHTML = `${money(c.vendorNet)} <span class="hint">after ${c.rate}% THEIDO commission (${money(c.commission)})</span>`; };
    $('#qf-total').addEventListener('input', net); net();
    $('#qf').addEventListener('submit', (ev) => {
      ev.preventDefault();
      const g = (id) => $('#' + id).value.trim(), t = +g('qf-total'), dpv = +g('qf-dep') || 0, err = [];
      if (!g('qf-pkg')) err.push('a package name'); if (!(t > 0)) err.push('a total price'); if (dpv < 0 || dpv >= t && dpv !== 0) err.push('a deposit lower than the total');
      if (!g('qf-valid') || g('qf-valid') < TD.isoDay(TD.now())) err.push('a validity date in the future'); if (!g('qf-terms')) err.push('terms');
      if (err.length) { $('#qf-err').textContent = 'Please add ' + err.join(', ') + '.'; return; }
      TD.sendQuote(enqId, { pkg: g('qf-pkg'), desc: g('qf-desc'), date: g('qf-date'), location: g('qf-loc'), total: t, deposit: dpv, schedule: g('qf-sched'), included: g('qf-inc'), extras: g('qf-ext'), validUntil: g('qf-valid'), terms: g('qf-terms') });
      closeModal(); toast('Quotation sent. The customer has been notified.'); after && after();
    });
  }

  /* ---------- conversation thread ---------- */
  const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
  function thread(root, enqId, viewer, opts) {
    opts = opts || {};
    const e = TD.enq(enqId); if (!e) { root.innerHTML = '<div class="empty">Select a conversation.</div>'; return; }
    if (!opts.readOnly) TD.markRead(enqId, viewer);
    if (viewer === 'customer' && !opts.readOnly) TD.quotesFor(enqId).forEach((q) => TD.viewQuote(q.id));
    const v = TD.vendor(e.vendorId), other = viewer === 'vendor' ? e.customer.name : v.name, b = TD.bookingForEnq(enqId);
    const booked = TD.isBooked(e);
    const ms = TD.msgs(enqId).map((m) => {
      if (m.from === 'system') {
        const q = m.quoteId && TD.quote(m.quoteId);
        return q ? `<div class="msg-sys">${quoteCard(q, opts.readOnly ? 'admin' : viewer)}<small>${dtime(m.at)}</small></div>` : `<div class="msg-sys"><span>${esc(m.text)}</span><small>${dtime(m.at)}</small></div>`;
      }
      const mine = m.from === viewer;
      return `<div class="msg ${mine ? 'me' : 'them'}"><div class="bubble">${esc(m.text)}${m.att ? `<div class="att">&#128206; ${esc(m.att.name)} <small>(${Math.ceil(m.att.size / 1024)} KB, demo: not uploaded)</small></div>` : ''}${m.masked ? '<div class="masked">Contact details hidden until a booking is confirmed.</div>' : ''}</div><small>${m.from === 'vendor' ? esc(v.name) : esc(e.customer.name)} · ${dtime(m.at)}${mine ? (m.read ? ' · Seen' : ' · Sent') : ''}</small></div>`;
    }).join('');
    const contact = booked ? (viewer === 'customer' ? `<div class="unlock">Booking confirmed. Vendor contact: <b>${esc(v.phone)}</b> · <b>@${esc(v.ig)}</b></div>` : `<div class="unlock">Booking confirmed. Customer contact: <b>${esc(e.customer.phone)}</b> · <b>${esc(e.customer.email)}</b></div>`) : '';
    root.innerHTML = `<div class="th-head">${opts.back ? '<button class="btn btn-sm th-back" type="button">&larr; All</button>' : ''}<div><b>${esc(other)}</b><span class="meta">${esc(e.id)} · ${esc(e.service)} · ${esc(TD.fmtLongDate(e.date))} · ${esc(e.location)}</span></div>${pill(e.status)}</div>
      ${stepper(e.status)}${contact}
      ${viewer === 'vendor' && !opts.readOnly && ['Cancelled', 'Refunded', 'Booking Confirmed', 'Service Completed', 'Awaiting Payment', 'Refund Pending'].indexOf(e.status) < 0 ? `<div class="th-tools"><button class="btn btn-sm btn-primary" type="button" data-new-quote="${e.id}">${TD.quotesFor(e.id).length ? 'Send Revised Quotation' : 'Send Quotation'}</button></div>` : ''}
      ${viewer === 'customer' && b && b.status === 'Awaiting Payment' ? `<div class="th-tools"><a class="btn btn-gold btn-sm" href="checkout.html?b=${b.id}">Book Now: complete payment</a></div>` : ''}
      <div class="th-body" id="th-body">${ms}</div>
      ${opts.readOnly ? '<div class="hint" style="padding:.8rem">Read-only moderation view. Access logged.</div>' : `<form class="composer" novalidate><textarea rows="2" placeholder="Write a message…" aria-label="Message"></textarea><div class="composer-r"><label class="btn btn-sm att-btn" title="Attach PDF or image, max 5 MB">&#128206;<input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" hidden></label><button class="btn btn-primary btn-sm" type="submit">Send</button></div><div class="att-name hint"></div></form>
      ${!booked ? '<p class="hint th-rule">For your protection, keep all communication on THEIDO until your booking is confirmed.</p>' : ''}`}`;
    const body = $('#th-body', root); body.scrollTop = body.scrollHeight;
    if (opts.back) $('.th-back', root).addEventListener('click', opts.back);
    const nq = root.querySelector('[data-new-quote]'); if (nq) nq.addEventListener('click', () => quoteForm(e.id, () => thread(root, enqId, viewer, opts)));
    if (!root._qbound) { bindQuoteActions(root, () => thread(root, enqId, viewer, opts)); root._qbound = true; }
    const f = root.querySelector('.composer'); if (!f) return;
    let att = null;
    f.querySelector('input[type=file]').addEventListener('change', (ev) => {
      const file = ev.target.files[0]; att = null; f.querySelector('.att-name').textContent = '';
      if (!file) return;
      if (ALLOWED.indexOf(file.type) < 0) { toast('Only PDF, JPG, PNG or WEBP files are allowed.'); ev.target.value = ''; return; }
      if (file.size > 5 * 1024 * 1024) { toast('Files must be 5 MB or smaller.'); ev.target.value = ''; return; }
      att = { name: file.name, size: file.size, type: file.type }; f.querySelector('.att-name').textContent = 'Attached: ' + file.name;
    });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault(); const ta = f.querySelector('textarea'), t = ta.value.trim();
      if (!t && !att) return;
      const m = TD.sendMessage(enqId, viewer, t || '(attachment)', att);
      if (m.masked) toast('Contact details were hidden. They are shared after booking.');
      thread(root, enqId, viewer, opts); if (opts.onSend) opts.onSend();
    });
    f.querySelector('textarea').addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); f.requestSubmit(); } });
  }

  /* ---------- inbox (list + thread) ---------- */
  function inbox(root, list, viewer, sel, onChange) {
    if (!list.length) { root.innerHTML = '<div class="empty">No conversations yet.' + (viewer === 'customer' ? ' <a href="vendors.html" style="color:var(--sage-d);font-weight:600">Find a vendor</a> and send an enquiry.' : '') + '</div>'; return; }
    const cur = sel && list.some((e) => e.id === sel) ? sel : null;
    root.innerHTML = `<div class="inbox${cur ? ' has-sel' : ''}"><div class="ib-list">${list.map((e) => {
      const l = TD.lastMsg(e.id), u = TD.unread(e.id, viewer), name = viewer === 'vendor' ? e.customer.name : TD.vendor(e.vendorId).name;
      return `<button type="button" class="ib-item${e.id === cur ? ' on' : ''}${u ? ' unread' : ''}" data-open="${e.id}"><span class="ib-top"><b>${esc(name)}</b><small>${l ? ago(l.at) : ''}</small></span><span class="ib-sub">${esc(e.service)} · ${dshort(e.date)}</span><span class="ib-last">${l ? esc((l.from === viewer ? 'You: ' : '') + l.text).slice(0, 70) : ''}</span>${u ? `<i class="dot">${u}</i>` : ''}<span class="ib-st">${pill(e.status)}</span></button>`;
    }).join('')}</div><div class="ib-thread" id="ib-thread"></div></div>`;
    const go = (id) => { onChange(id); };
    $$('[data-open]', root).forEach((b) => b.addEventListener('click', () => go(b.getAttribute('data-open'))));
    if (cur) thread($('#ib-thread', root), cur, viewer, { back: () => go(''), onSend: () => inbox(root, list, viewer, cur, onChange) });
    else $('#ib-thread', root).innerHTML = '<div class="empty">Select a conversation to read and reply.</div>';
  }

  /* =====================================================================
     CHECKOUT (simulated gateway + webhook)
     ===================================================================== */
  H.pages.checkout = function () {
    const b = TD.booking(H.param('b')), type = H.param('type'), root = $('#co-root');
    if (b && b.live) { root.innerHTML = `<div class="form-card center"><h2>Online payment is coming soon</h2><p style="margin:.8rem 0 1.4rem">Your booking with ${esc(TD.vendor(b.vendorId).name)} is saved and waiting for payment. The THEIDO team will contact you to arrange the deposit until online payment opens.</p><a class="btn btn-primary" href="couple-dashboard.html#p-vb">Back to My Vendors &amp; Bookings</a></div>`; return; }
    if (!b) { root.innerHTML = '<div class="empty">Booking not found. <a href="couple-dashboard.html#p-vb">Back to My Vendors &amp; Bookings</a></div>'; return; }
    const v = TD.vendor(b.vendorId), q = TD.quote(b.quoteId), out = TD.outstanding(b);
    if (out <= 0) { root.innerHTML = `<div class="form-card center"><h2>Nothing to pay</h2><p>Booking ${esc(b.ref || b.id)} is fully paid.</p><a class="btn btn-primary" href="couple-dashboard.html#p-vb/${b.enqId}">View Booking</a></div>`; return; }
    const isBal = !!b.ref;
    let choice = isBal ? 'balance' : (b.deposit ? 'deposit' : 'full'), method = 'fpx';
    function draw() {
      const amount = choice === 'deposit' ? b.deposit : out, fee = TD.procFee(amount, method), cust = D().settings.feeBearer === 'customer', c = TD.calc(amount, b.rate), total = TD.round2(amount + (cust ? fee : 0));
      root.innerHTML = `<div class="co-grid"><div class="form-card">
        <span class="tag">${isBal ? 'Balance payment' : 'Secure checkout'}</span><h2 style="font-size:2rem;margin:.2rem 0 1rem">${esc(v.name)}</h2>
        <table class="kv"><tbody><tr><td>Package</td><td><b>${esc(b.pkg)}</b></td></tr><tr><td>Event date</td><td>${esc(TD.fmtLongDate(b.date))}</td></tr><tr><td>Location</td><td>${esc(b.location)}</td></tr>
        <tr><td>Service details</td><td>${esc(q ? q.included : '')}</td></tr><tr><td>Agreed price</td><td>${money(b.total)}</td></tr>${isBal ? `<tr><td>Already paid</td><td>${money(TD.paidTotal(b))}</td></tr>` : ''}<tr><td>Payment schedule</td><td>${esc(b.schedule)}</td></tr></tbody></table>
        ${!isBal && b.deposit ? `<h4 style="margin:1.2rem 0 .5rem">How much would you like to pay now?</h4><div class="pay-opts"><label><input type="radio" name="amt" value="deposit"${choice === 'deposit' ? ' checked' : ''}> Deposit <b style="margin-left:auto">${money(b.deposit)}</b></label><label><input type="radio" name="amt" value="full"${choice === 'full' ? ' checked' : ''}> Full payment <b style="margin-left:auto">${money(out)}</b></label></div>` : ''}
        <h4 style="margin:1.2rem 0 .5rem">Payment method</h4><div class="pay-opts">${Object.keys(PAYMENT_METHODS).map((k) => `<label><input type="radio" name="pm" value="${k}"${k === method ? ' checked' : ''}> ${PAYMENT_METHODS[k].label}<span class="hint" style="margin-left:auto">fee ${PAYMENT_METHODS[k].pct}% (min ${money(PAYMENT_METHODS[k].min)})</span></label>`).join('')}</div>
        <div class="box" style="margin-top:1rem"><h3 style="font-size:1.1rem">Cancellation policy</h3><p style="font-size:.9rem">${esc(b.terms || 'See quotation terms.')}</p></div>
      </div><aside class="form-card co-sum">
        <h3>Order summary</h3><table class="kv"><tbody><tr><td>${choice === 'deposit' ? 'Deposit' : isBal ? 'Balance' : 'Full payment'}</td><td>${money(amount)}</td></tr>
        <tr><td>Payment processing fee</td><td>${cust ? money(fee) : 'Paid by ' + D().settings.feeBearer}</td></tr>
        <tr class="co-total"><td>Final amount payable</td><td>${money(total)}</td></tr></tbody></table>
        <button class="btn btn-primary btn-block" id="co-pay" type="button">Pay ${money(total)}</button>
        <p class="hint">Demo checkout. No real payment is taken. Card details are never stored by THEIDO; in production they are entered on the provider's page.</p>
        <details class="internal"><summary>Internal: THEIDO commission (not shown to customers in production)</summary>
        <table class="kv"><tbody><tr><td>Commission base</td><td>${money(c.gross)}</td></tr><tr><td>Rate (${esc(b.cat)})</td><td>${c.rate}% <span class="hint">sample rate</span></td></tr><tr><td>THEIDO commission</td><td>${money(c.commission)}</td></tr><tr><td>Vendor amount before other deductions</td><td>${money(c.vendorNet)}</td></tr><tr><td>Processing fee (recorded separately)</td><td>${money(fee)}</td></tr></tbody></table></details>
      </aside></div>`;
      $$('input[name=amt]', root).forEach((r) => r.addEventListener('change', () => { choice = r.value; draw(); }));
      $$('input[name=pm]', root).forEach((r) => r.addEventListener('change', () => { method = r.value; draw(); }));
      $('#co-pay').addEventListener('click', () => pay(choice === 'balance' ? 'balance' : choice));
    }
    function pay(kind) {
      const p = TD.startPayment(b.id, kind, method);
      modal(`<h3>${esc(PAYMENT_METHODS[method].label)}</h3><div class="alert" style="margin:.8rem 0">Simulated payment provider page. In production the customer is redirected to the provider (for example FPX bank login).</div>
        <div class="order"><div><b>THEIDO · ${esc(v.name)}</b><span>Provider reference ${esc(p.providerRef)}</span></div><strong>${money(p.charged)}</strong></div>
        <div class="btn-row"><button class="btn btn-primary" id="sim-ok">Approve payment</button><button class="btn" id="sim-no">Simulate failure</button></div>`);
      const finish = (ok) => {
        modal(`<div class="center"><div class="spinner" aria-hidden="true"></div><h3>Waiting for payment confirmation</h3><p class="hint">THEIDO only confirms the booking after the provider's webhook confirms payment.</p></div>`);
        setTimeout(() => {
          const r = TD.webhook(p.id, ok); H.refreshBell();
          if (r.status === 'Succeeded') {
            const bb = TD.booking(b.id);
            modal(`<div class="center"><div style="font-size:2.6rem;color:var(--sage-d)">&#10003;</div><h3>Booking confirmed</h3><p style="margin:.6rem 0">Booking reference <b>${esc(bb.ref)}</b><br>Payment ${esc(r.id)} · ${money(r.charged)}</p><p class="hint">${esc(v.name)} has been notified. Your wedding budget has been updated automatically.</p><div class="btn-row" style="justify-content:center;margin-top:1rem"><a class="btn btn-primary" href="couple-dashboard.html#p-vb/${bb.enqId}">View Booking</a><a class="btn" href="couple-dashboard.html#p-budget">View Budget</a></div></div>`);
          } else modal(`<div class="center"><h3>Payment not completed</h3><p style="margin:.6rem 0">The provider reported a failed payment. No money was taken and your booking is not confirmed yet.</p><button class="btn btn-primary" onclick="location.reload()">Try Again</button></div>`);
        }, 1300);
      };
      $('#sim-ok').onclick = () => finish(true); $('#sim-no').onclick = () => finish(false);
    }
    draw();
  };

  /* =====================================================================
     VENDOR DASHBOARD
     ===================================================================== */
  H.pages.vendorDash = function () {
    const s = D().session; if (s.role !== 'vendor') { s.role = 'vendor'; TD.save(); }
    const vid = () => D().session.vendorId, V = () => TD.vendor(vid());
    const myEnq = () => D().enquiries.filter((e) => e.vendorId === vid()).sort((a, b) => b.createdAt - a.createdAt);
    const myBk = () => D().bookings.filter((b) => b.vendorId === vid() && b.ref);
    const closed = ['Cancelled', 'Refunded', 'Refund Pending'], booked = ['Booking Confirmed', 'Service Completed'];
    const awaitingVendor = (e) => closed.concat(booked).indexOf(e.status) < 0 && e.status !== 'Awaiting Payment' && ((TD.lastMsg(e.id) || {}).from === 'customer' || e.status === 'New Enquiry' || TD.quotesFor(e.id).some((q) => q.status === 'Changes Requested'));
    const CATS = [['All', () => true], ['New Enquiries', (e) => e.status === 'New Enquiry'], ['Unread Messages', (e) => TD.unread(e.id, 'vendor') > 0], ['Awaiting Vendor Response', awaitingVendor], ['Quotation Sent', (e) => e.status === 'Quotation Sent'], ['Awaiting Customer Confirmation', (e) => e.status === 'Awaiting Customer Confirmation' || e.status === 'Awaiting Payment'], ['Booked', (e) => booked.indexOf(e.status) > -1], ['Closed', (e) => closed.indexOf(e.status) > -1]];
    let enqCat = 'All';

    /* vendor switcher (demo) */
    const sw = $('#v-switch');
    sw.innerHTML = VENDORS.map((v) => `<option value="${v.id}">${esc(v.name)}</option>`).join(''); sw.value = vid();
    sw.addEventListener('change', () => { D().session.vendorId = sw.value; TD.save(); toast('Now viewing as ' + V().name + ' (demo)'); router.refresh(); });

    function header() { $$('.v-name').forEach((n) => { n.textContent = V().name; }); $('#v-meta').textContent = `${V().cat} · ${V().district}, ${V().state}`; }
    const R = {
      _badges() {
        badge('v-enq', myEnq().filter(awaitingVendor).length);
        badge('v-msg', myEnq().reduce((s, e) => s + TD.unread(e.id, 'vendor'), 0));
        badge('v-notif', TD.notifsFor('vendor:' + vid()).filter((n) => !n.read).length);
      },
      'v-over'() {
        header();
        const es = myEnq(), bk = myBk(), today = TD.isoDay(TD.now()), rs = TD.responseStats(vid());
        const net = D().commissions.filter((c) => c.vendorId === vid()).reduce((s, c) => s + c.vendorNet, 0);
        const up = bk.filter((b) => b.date >= today && b.status === 'Booking Confirmed').sort((a, b) => a.date < b.date ? -1 : 1);
        $('#vo-stats').innerHTML = [[es.filter((e) => e.status === 'New Enquiry').length, 'New enquiries'], [es.filter(awaitingVendor).length, 'Awaiting your response'], [up.length, 'Upcoming bookings'], [money(net), 'Earnings after commission'], [rs.avgH == null ? '–' : rs.avgH.toFixed(1) + ' h', 'Average response time']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
        $('#vo-resp').textContent = rs.label || 'Reply to more enquiries to earn a response-time badge (needs 3 or more).';
        $('#vo-enq').innerHTML = es.filter(awaitingVendor).slice(0, 4).map((e) => `<tr><td><b>${esc(e.customer.name)}</b><br><small class="meta">${esc(e.service)}</small></td><td>${dshort(e.date)}</td><td>${ago(e.createdAt)}</td><td>${pill(e.status)}</td><td><a class="btn btn-sm btn-primary" href="#v-msg/${e.id}">Reply</a></td></tr>`).join('') || '<tr><td colspan="5" class="meta">All caught up.</td></tr>';
        $('#vo-book').innerHTML = up.slice(0, 4).map((b) => `<tr><td><b>${esc(b.ref)}</b></td><td>${esc(b.customerName)}</td><td>${esc(b.pkg)}</td><td>${dshort(b.date)}</td><td>${money(TD.paidTotal(b))} of ${money(b.total)}</td></tr>`).join('') || '<tr><td colspan="5" class="meta">No upcoming bookings.</td></tr>';
        try { const tr = JSON.parse(localStorage.getItem('theido_trial') || 'null'); if (tr) { const txt = new Date(tr.end).toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' }); $('#trial-banner').style.display = 'block'; $('#trial-banner').innerHTML = '<b>Free trial active</b> for ' + esc(tr.name) + '. Your trial ends on <b>' + txt + '</b>. Renew before then to stay listed.'; $('#v-exp').textContent = txt; } } catch (e) { }
      },
      'v-enq'() {
        const es = myEnq();
        $('#ve-tabs').innerHTML = CATS.map((c) => `<button type="button" class="chip${c[0] === enqCat ? ' on' : ''}" data-c="${c[0]}">${c[0]} <b>${es.filter(c[1]).length}</b></button>`).join('');
        const f = CATS.filter((c) => c[0] === enqCat)[0][1], list = es.filter(f);
        $('#ve-rows').innerHTML = list.map((e) => { const l = TD.lastMsg(e.id), u = TD.unread(e.id, 'vendor'), rsp = e.firstResponseAt ? 'Replied in ' + Math.max(1, Math.round((e.firstResponseAt - e.createdAt) / 60000)) + ' min' : 'Not replied';
          return `<tr class="${u ? 'row-unread' : ''}"><td><b>${esc(e.customer.name)}</b><br><small class="meta">${e.id}</small></td><td>${esc(e.service)}</td><td>${dshort(e.date)}</td><td>${dshort(TD.isoDay(e.createdAt))}</td><td class="ell">${l ? esc((l.from === 'vendor' ? 'You: ' : '') + l.text).slice(0, 60) : ''}${u ? ` <span class="pill new">${u} new</span>` : ''}</td><td>${pill(e.status)}<br><small class="meta">${rsp}</small></td><td><a class="btn btn-sm" href="#v-msg/${e.id}">Open</a></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">No enquiries in this category.</td></tr>';
      },
      'v-msg'(id) { inbox($('#vm-root'), myEnq(), 'vendor', id, (nid) => { location.hash = 'v-msg' + (nid ? '/' + nid : ''); }); R._badges(); },
      'v-quotes'() {
        const qs = D().quotes.filter((q) => q.vendorId === vid()).sort((a, b) => b.at - a.at);
        $('#vq-rows').innerHTML = qs.map((q) => { const e = TD.enq(q.enqId); return `<tr><td><b>${q.id}</b></td><td>${esc(e.customer.name)}</td><td>${esc(q.pkg)}</td><td>${money(q.total)}</td><td>${dshort(q.validUntil)}</td><td>${pill(q.status)}</td><td><button class="btn btn-sm" data-vq="${q.id}">View</button></td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">No quotations yet.</td></tr>';
        const open = myEnq().filter((e) => ['New Enquiry', 'Vendor Replied', 'Quotation Sent', 'Awaiting Customer Confirmation'].indexOf(e.status) > -1);
        $('#vq-enq').innerHTML = '<option value="">Choose an enquiry…</option>' + open.map((e) => `<option value="${e.id}">${e.id} · ${esc(e.customer.name)} · ${esc(e.service)}</option>`).join('');
      },
      'v-book'(id) {
        const bk = myBk().sort((a, b) => a.date < b.date ? -1 : 1);
        $('#vb-rows').innerHTML = bk.map((b) => `<tr><td><b>${esc(b.ref)}</b></td><td>${esc(b.customerName)}</td><td>${esc(b.pkg)}</td><td>${dshort(b.date)}</td><td>${money(b.total)}</td><td>${money(TD.paidTotal(b))}</td><td>${pill(b.status)}</td><td><button class="btn btn-sm" data-vb="${b.id}">Details</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No bookings yet.</td></tr>';
        if (id && TD.booking(id)) bookingModal(TD.booking(id), 'vendor', () => R['v-book']());
      },
      'v-pay'() {
        const po = D().payouts.filter((p) => p.vendorId === vid());
        const sum = (st) => po.filter((p) => st.indexOf(p.status) > -1).reduce((s, p) => s + p.amount, 0);
        $('#vp-stats').innerHTML = [[money(sum(['Paid'])), 'Paid out'], [money(sum(['Scheduled'])), 'Scheduled'], [money(sum(['On hold'])), 'On hold']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
        $('#vp-rows').innerHTML = po.map((p) => { const b = TD.booking(p.bookingId), pay = D().payments.filter((x) => x.id === p.paymentId)[0]; return `<tr><td>${esc(p.id)}</td><td>${esc(b.ref || b.id)}</td><td>${esc(pay ? pay.type : '')} ${pay ? money(pay.amount) : ''}</td><td>${money(p.amount)}</td><td>${dshort(p.scheduledFor)}</td><td>${pill(p.status)}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">No payouts yet.</td></tr>';
        $('#vp-pay').innerHTML = D().payments.filter((p) => { const b = TD.booking(p.bookingId); return b && b.vendorId === vid(); }).map((p) => `<tr><td>${esc(p.id)}</td><td>${esc((TD.booking(p.bookingId).ref) || '–')}</td><td>${esc(p.type)}</td><td>${money(p.amount)}</td><td>${esc(PAYMENT_METHODS[p.method].label)}</td><td>${dtime(p.createdAt)}</td><td>${pill(p.status)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No payments yet.</td></tr>';
      },
      'v-comm'() {
        const cs = D().commissions.filter((c) => c.vendorId === vid());
        const t = cs.reduce((a, c) => ({ g: a.g + c.base, c: a.c + c.commission, n: a.n + c.vendorNet }), { g: 0, c: 0, n: 0 });
        $('#vc-stats').innerHTML = [[money(t.g), 'Gross booking payments'], [money(t.c), 'THEIDO commission'], [money(t.n), 'Your net amount']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
        $('#vc-rows').innerHTML = cs.map((c) => `<tr><td>${dshort(TD.isoDay(c.at))}</td><td>${esc(TD.booking(c.bookingId).ref || '')}</td><td>${esc(c.paymentId)}</td><td>${money(c.base)}</td><td>${c.rate}%</td><td>${money(c.commission)}</td><td>${money(c.vendorNet)}</td><td>${pill(c.type)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No commission records yet.</td></tr>';
        $('#vc-rate').textContent = TD.rate(V().cat) + '%';
      },
      'v-pkgs'() {
        const pk = vendorPackages(V());
        $('#vk-list').innerHTML = pk.map((p, i) => `<div class="pkg-edit" data-i="${i}"><input value="${esc(p.name)}" data-f="name" aria-label="Package name"><input type="number" min="0" value="${p.price}" data-f="price" aria-label="Price RM"><textarea rows="2" data-f="desc" aria-label="Description">${esc(p.desc)}</textarea><button class="btn btn-sm" type="button" data-del="${i}" aria-label="Remove package">Remove</button></div>`).join('');
      },
      'v-cal'() { drawAvail(); },
      'v-wa'() { drawWa(); },
      'v-notif'() { notifList($('#vn-root'), 'vendor:' + vid()); },
      'v-edit'() { const v = V(); $('#p-name').value = v.name; $('#p-phone').value = v.phone; $('#p-ig').value = '@' + v.ig; $('#p-desc').value = v.desc; },
      'v-stats'() {
        const es = myEnq(), rs = TD.responseStats(vid()), conv = es.length ? Math.round(es.filter((e) => booked.indexOf(e.status) > -1).length / es.length * 100) : 0;
        $('#vs-stats').innerHTML = [['1,284', 'Listing views (30 days, sample)'], [es.length, 'Enquiries received'], [conv + '%', 'Enquiry to booking'], [rs.avgH == null ? '–' : rs.avgH.toFixed(1) + ' h', 'Average first response']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
      }
    };
    const router = Dash(R);

    /* enquiry tabs */
    $('#ve-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { enqCat = b.getAttribute('data-c'); R['v-enq'](); } });
    $$('[data-adv]').forEach((b) => b.addEventListener('click', () => { TD.advance(+b.getAttribute('data-adv')); toast('Demo clock moved forward ' + b.getAttribute('data-adv') + ' hour(s). Reminder check ran.'); router.refresh(); }));
    /* quotations */
    $('#vq-new').addEventListener('click', () => { const id = $('#vq-enq').value; if (!id) { toast('Choose an enquiry first.'); return; } quoteForm(id, () => router.refresh()); });
    $('#vq-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-vq]'); if (!b) return; const q = TD.quote(b.getAttribute('data-vq')); modal(quoteCard(q, 'vendor') + `<div class="btn-row" style="margin-top:1rem"><a class="btn btn-sm" href="#v-msg/${q.enqId}" onclick="document.querySelector('.modal-close').click()">Open Conversation</a></div>`, true); bindQuoteActions($('#modal-body'), () => router.refresh()); });
    $('#vb-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-vb]'); if (b) bookingModal(TD.booking(b.getAttribute('data-vb')), 'vendor', () => router.refresh()); });
    /* packages */
    function readPk() { return $$('#vk-list .pkg-edit').map((r, i) => ({ id: vid() + '-c' + i, name: r.querySelector('[data-f=name]').value.trim(), price: +r.querySelector('[data-f=price]').value || 0, desc: r.querySelector('[data-f=desc]').value.trim() })).filter((p) => p.name); }
    $('#vk-add').addEventListener('click', () => { const l = readPk(); l.push({ id: '', name: 'New package', price: 0, desc: '' }); D().pkgs = D().pkgs || {}; D().pkgs[vid()] = l; R['v-pkgs'](); });
    $('#vk-list').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (!d) return; const l = readPk(); l.splice(+d.getAttribute('data-del'), 1); D().pkgs = D().pkgs || {}; D().pkgs[vid()] = l; R['v-pkgs'](); });
    $('#vk-save').addEventListener('click', () => { const l = readPk(); if (!l.length) { toast('Add at least one package.'); return; } D().pkgs = D().pkgs || {}; D().pkgs[vid()] = l; TD.save(); toast('Packages saved. They now show on your public profile (demo).'); });
    $('#vk-reset').addEventListener('click', () => { if (D().pkgs) delete D().pkgs[vid()]; TD.save(); R['v-pkgs'](); toast('Sample packages restored.'); });
    /* availability */
    const cal = { y: new Date(TD.now()).getFullYear(), m: new Date(TD.now()).getMonth() };
    function drawAvail() {
      const ext = VENDOR_BOOKED[vid()] || [], blk = D().availability[vid()] || [], bk = D().bookings.filter((b) => b.vendorId === vid() && ['Booking Confirmed', 'Service Completed', 'Awaiting Payment'].indexOf(b.status) > -1), today = TD.isoDay(TD.now());
      const nav = monthNav(cal, drawAvail);
      $('#va-root').innerHTML = nav.html + monthGrid(cal.y, cal.m, (iso) => {
        const b = bk.filter((x) => x.date === iso)[0];
        if (b) return { cls: 'booked', html: `<em>${esc(b.ref || 'Pending pay')}</em>`, title: b.customerName + ' · ' + b.pkg };
        if (ext.indexOf(iso) > -1) return { cls: 'booked', html: '<em>Booked</em>' };
        if (blk.indexOf(iso) > -1) return { cls: 'blocked click', html: '<em>Unavailable</em>' };
        return { cls: iso < today ? 'past' : 'click' };
      }) + '<div class="legend"><span class="lg booked"></span>Booked <span class="lg blocked"></span>Marked unavailable <span class="lg"></span>Available (click to toggle)</div>';
      nav.bind($('#va-root'));
      $$('#va-root .mg-c.click').forEach((c) => c.addEventListener('click', () => { const d = c.getAttribute('data-day'), a = D().availability[vid()] = D().availability[vid()] || [], i = a.indexOf(d); if (i > -1) a.splice(i, 1); else a.push(d); TD.save(); drawAvail(); }));
    }
    /* WhatsApp */
    function drawWa() {
      const c = TD.waCfg(vid()), log = D().waLog.filter((w) => w.vendorId === vid());
      $('#wa-cc').value = c.cc; $('#wa-num').value = c.number; $('#wa-on').checked = c.enabled; $('#wa-consent').checked = c.consent;
      $('#wa-status').innerHTML = c.verified ? `<span class="pill ok">Verified</span> ${esc(c.cc)} ${esc(c.number)}` : '<span class="pill warn">Not verified</span>';
      $('#wa-consent-at').textContent = c.consentAt ? 'Opt-in recorded ' + dtime(c.consentAt) : '';
      $('#wa-prefs').innerHTML = WA_TEMPLATES.map((t) => `<label class="chk"><input type="checkbox" data-pref="${t.key}"${c.prefs[t.key] !== false ? ' checked' : ''}> ${esc(t.label)}</label>`).join('');
      $('#wa-rem').innerHTML = [['h1', 'After 1 hour if unread'], ['h6', 'After 6 hours if unanswered'], ['h24', 'After 24 hours if unanswered']].map((r) => `<label class="chk"><input type="checkbox" data-rem="${r[0]}"${c.reminders[r[0]] ? ' checked' : ''}> ${r[1]}</label>`).join('');
      $('#wa-log').innerHTML = log.slice(0, 25).map((w) => `<tr><td>${dtime(w.at)}</td><td><code>${esc(w.template)}</code></td><td>${pill(w.status.replace(' (simulated)', ''))}${w.suppressed ? `<br><small class="meta">${w.suppressed} duplicate(s) suppressed</small>` : ''}</td><td class="ell">${w.body ? `<button class="btn btn-sm" data-wa-view="${w.id}">Preview</button>` : ''} <small class="meta">${esc(w.note || '')}</small>${w.status.indexOf('Failed') === 0 ? ` <button class="btn btn-sm" data-wa-retry="${w.id}">Retry</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No WhatsApp notifications yet.</td></tr>';
      $('#wa-email').innerHTML = D().emailLog.filter((m) => m.to === 'vendor:' + vid()).slice(0, 6).map((m) => `<li>${dtime(m.at)} · ${esc(m.subject)}${m.reason !== 'standard' ? ' <span class="pill no">' + esc(m.reason) + '</span>' : ''}</li>`).join('') || '<li class="meta">No emails yet.</li>';
    }
    $('#wa-save').addEventListener('click', () => {
      const c = TD.waCfg(vid()), num = H.digits($('#wa-num').value), cc = $('#wa-cc').value;
      if ($('#wa-on').checked && !$('#wa-consent').checked) { toast('Please tick the consent box to turn on WhatsApp notifications.'); return; }
      if ($('#wa-on').checked && (num.length < 8 || num.length > 11)) { toast('Enter a valid WhatsApp number without the country code.'); return; }
      if (num !== c.number || cc !== c.cc) { c.verified = false; }
      c.cc = cc; c.number = num; c.enabled = $('#wa-on').checked;
      if ($('#wa-consent').checked && !c.consent) { c.consent = true; c.consentAt = TD.now(); c.consentText = 'I agree to receive THEIDO booking and enquiry notifications on WhatsApp at this number. I can turn this off at any time.'; }
      if (!$('#wa-consent').checked) { c.consent = false; c.enabled = false; c.consentAt = null; }
      $$('[data-pref]').forEach((i) => { c.prefs[i.getAttribute('data-pref')] = i.checked; });
      $$('[data-rem]').forEach((i) => { c.reminders[i.getAttribute('data-rem')] = i.checked; });
      TD.save(); drawWa(); toast(c.enabled && !c.verified ? 'Saved. Verify your number to start receiving notifications.' : 'WhatsApp settings saved.');
    });
    $('#wa-verify').addEventListener('click', () => {
      const c = TD.waCfg(vid()), num = H.digits($('#wa-num').value); if (num.length < 8) { toast('Enter your number first.'); return; }
      c.number = num; c.cc = $('#wa-cc').value; c.otp = String(Math.floor(100000 + Math.random() * 900000)); TD.save();
      modal(`<h3>Verify your WhatsApp number</h3><p style="margin:.5rem 0">In production THEIDO sends a one-time code to ${esc(c.cc)} ${esc(num)} using an approved authentication template.</p><div class="alert" style="margin-bottom:1rem">Demo code: <b>${c.otp}</b></div><div class="field"><label for="otp-in">Enter code</label><input id="otp-in" inputmode="numeric" maxlength="6"></div><button class="btn btn-primary" id="otp-go">Verify</button>`);
      $('#otp-go').onclick = () => { if ($('#otp-in').value.trim() === c.otp) { c.verified = true; c.otp = null; TD.save(); closeModal(); drawWa(); toast('Number verified.'); } else toast('That code is not correct.'); };
    });
    $('#wa-test').addEventListener('click', () => {
      const e = myEnq()[0]; if (!e) { toast('No enquiries to use for a test.'); return; }
      TD.notify('vendor:' + vid(), 'New enquiry', 'Test notification', 'This is a test.', 'vendor-dashboard.html#v-wa', { key: 'new_enquiry', params: { customer: TD.firstName(e.customer.name), service: e.service, date: TD.fmtLongDate(e.date), location: e.location, enq: e.id }, dedupe: 'test:' + TD.now() });
      TD.save(); drawWa(); R._badges(); H.refreshBell(); toast('Test notification simulated. See the log below.');
    });
    $('#wa-log').addEventListener('click', (e) => {
      const p = e.target.closest('[data-wa-view]'), r = e.target.closest('[data-wa-retry]');
      if (p) { const w = D().waLog.filter((x) => x.id === p.getAttribute('data-wa-view'))[0]; modal(`<h3>WhatsApp preview (simulated)</h3><p class="hint">To ${esc(w.to)} · template <code>${esc(w.template)}</code></p><div class="wa-bubble">${esc(w.body).replace(/\n/g, '<br>')}</div>`); }
      if (r) { TD.waRetry(r.getAttribute('data-wa-retry')); drawWa(); }
    });
    /* profile + gallery + renew (kept from the original prototype) */
    const gal = $('#gal-edit'), motifs = ['floral', 'arch', 'dots', 'lines', 'leaf']; let n = 0;
    function addTile(m) { const d = document.createElement('div'); d.style.backgroundImage = bg(m, '#B9A8F5', '#FBE3EC'); d.innerHTML = '<button aria-label="Remove">&times;</button>'; gal.appendChild(d); d.querySelector('button').addEventListener('click', () => { d.remove(); toast('Demo: photo removed from gallery'); }); }
    motifs.forEach(addTile);
    $('#gal-add').addEventListener('click', () => { addTile(motifs[n++ % motifs.length]); toast('Demo: sample photo added (nothing is uploaded).'); });
    $('#profile-form').addEventListener('submit', (e) => { e.preventDefault(); toast('Demo: profile changes saved locally only.'); });
    $$('.renew').forEach((b) => b.addEventListener('click', () => { H.demoCheckout({ title: 'Annual Listing Renewal', desc: V().name + ' · ' + V().cat, amount: feeFor(V().cat), onPaid: () => toast('Demo: listing renewed for 12 months. No real charge.') }); }));
  };

  /* ---------- booking detail modal (vendor + customer) ---------- */
  function bookingModal(b, viewer, after) {
    const v = TD.vendor(b.vendorId), e = TD.enq(b.enqId), ps = TD.paymentsFor(b), c = TD.calc(b.total, b.rate);
    const canCancel = ['Booking Confirmed', 'Awaiting Payment'].indexOf(b.status) > -1;
    modal(`<span class="tag">Booking ${esc(b.ref || '(not confirmed)')}</span><h3 style="margin:.2rem 0 .6rem">${esc(viewer === 'vendor' ? b.customerName : v.name)}</h3>${pill(b.status)}
      <table class="kv" style="margin-top:1rem"><tbody><tr><td>Package</td><td>${esc(b.pkg)}</td></tr><tr><td>Event date</td><td>${esc(TD.fmtLongDate(b.date))}</td></tr><tr><td>Location</td><td>${esc(b.location)}</td></tr>
      <tr><td>Agreed price</td><td>${money(b.total)}</td></tr><tr><td>Paid</td><td>${money(TD.paidTotal(b))}</td></tr><tr><td>Outstanding</td><td>${money(TD.outstanding(b))}</td></tr><tr><td>Payment schedule</td><td>${esc(b.schedule)}</td></tr>
      ${viewer === 'vendor' ? `<tr><td>Commission (${c.rate}%)</td><td>${money(c.commission)} on the full booking · your amount ${money(c.vendorNet)}</td></tr>` : ''}
      ${TD.isBooked(e) ? `<tr><td>Contact</td><td>${viewer === 'vendor' ? esc(e.customer.phone) + ' · ' + esc(e.customer.email) : esc(v.phone) + ' · @' + esc(v.ig)}</td></tr>` : ''}</tbody></table>
      <h4 style="margin:1rem 0 .4rem">Payments</h4><div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Type</th><th>Amount</th><th>Fee</th><th>Status</th><th>Date</th></tr></thead><tbody>${ps.map((p) => `<tr><td>${esc(p.id)}</td><td>${esc(p.type)}</td><td>${money(p.amount)}</td><td>${money(p.fee)}</td><td>${pill(p.status)}</td><td>${dtime(p.createdAt)}</td></tr>`).join('') || '<tr><td colspan="6" class="meta">No payments.</td></tr>'}</tbody></table></div>
      <div class="btn-row" style="margin-top:1rem"><a class="btn btn-sm" href="${viewer === 'vendor' ? 'vendor-dashboard.html#v-msg/' : 'couple-dashboard.html#p-msg/'}${b.enqId}" onclick="document.querySelector('.modal-close').click()">Open Conversation</a>
      ${viewer === 'customer' && b.status === 'Awaiting Payment' ? `<a class="btn btn-gold btn-sm" href="checkout.html?b=${b.id}">Book Now</a>` : ''}
      ${viewer === 'customer' && b.ref && TD.outstanding(b) > 0 && b.status === 'Booking Confirmed' ? `<a class="btn btn-primary btn-sm" href="checkout.html?b=${b.id}&amp;type=balance">Pay Balance</a>` : ''}
      ${viewer === 'vendor' && b.status === 'Booking Confirmed' ? '<button class="btn btn-primary btn-sm" id="bm-done">Mark Service Completed</button>' : ''}
      ${canCancel ? '<button class="btn btn-sm" id="bm-cancel">Cancel Booking</button>' : ''}</div>`, true);
    const d = $('#bm-done'); if (d) d.onclick = () => { TD.completeService(b.id); closeModal(); toast('Marked as completed.'); after(); };
    const x = $('#bm-cancel'); if (x) x.onclick = () => {
      modal(`<h3>Cancel booking ${esc(b.ref || '')}</h3><p style="margin:.5rem 0">${TD.paidTotal(b) > 0 ? 'Payments were made, so a refund request will be opened for THEIDO to review against the cancellation policy.' : 'No payment has been made.'}</p><div class="field"><label for="cx-r">Reason</label><textarea id="cx-r" rows="3"></textarea></div><button class="btn" id="cx-go">Confirm Cancellation</button>`);
      $('#cx-go').onclick = () => { const r = $('#cx-r').value.trim(); if (r.length < 4) { toast('Please give a reason.'); return; } TD.cancelBooking(b.id, viewer, r); closeModal(); toast('Booking cancelled.'); after(); };
    };
  }

  /* ---------- notifications list ---------- */
  function notifList(root, aud) {
    let only = root._only || false;
    const draw = () => {
      const l = TD.notifsFor(aud).filter((n) => !only || !n.read);
      root.innerHTML = `<div class="toolbar"><div class="chips"><button class="chip${!only ? ' on' : ''}" data-o="0">All</button><button class="chip${only ? ' on' : ''}" data-o="1">Unread</button></div><button class="btn btn-sm" id="nl-all">Mark all as read</button></div>
        <div class="nlist">${l.map((n) => `<a class="nitem${n.read ? '' : ' unread'}" href="${esc(n.link || '#')}" data-nid="${n.id}"><span class="bd-type">${esc(n.type)}</span><b>${esc(n.title)}</b><span>${esc(n.body)}</span><small>${dtime(n.at)} · via ${n.channels.join(', ')}</small></a>`).join('') || '<div class="empty">No notifications.</div>'}</div>`;
      $$('[data-o]', root).forEach((b) => b.addEventListener('click', () => { only = root._only = b.getAttribute('data-o') === '1'; draw(); }));
      $('#nl-all', root).addEventListener('click', () => { TD.notifsFor(aud).forEach((n) => { n.read = true; }); TD.save(); draw(); H.refreshBell(); });
      $$('[data-nid]', root).forEach((a) => a.addEventListener('click', () => { const n = D().notifs.filter((x) => x.id === a.getAttribute('data-nid'))[0]; n.read = true; TD.save(); }));
    };
    draw();
  }

  /* =====================================================================
     ADMIN DASHBOARD
     ===================================================================== */
  H.pages.admin = function () {
    const s = D().session; if (s.role !== 'admin') { s.role = 'admin'; TD.save(); }
    const ROLES = { 'Support Lead': true, 'Trust & Safety': true, 'Finance': false, 'Content Editor': false };
    let pend = 3;
    function upd() { $('#ad-pend').textContent = pend; $('#ad-pend2').textContent = pend; }
    $$('.approve').forEach((b) => b.addEventListener('click', () => { const tr = b.closest('tr'); tr.querySelector('.st').innerHTML = '<span class="pill ok">Approved</span>'; b.parentNode.innerHTML = '–'; pend--; upd(); toast('Demo: vendor approved.'); }));
    $$('.reject').forEach((b) => b.addEventListener('click', () => { const tr = b.closest('tr'); tr.querySelector('.st').innerHTML = '<span class="pill no">Rejected</span>'; b.parentNode.innerHTML = '–'; pend--; upd(); toast('Demo: vendor rejected.'); }));
    $('#ad-cats').innerHTML = VENDOR_CATS.map((c) => `<tr><td>${esc(c.name)}</td><td>${VENDORS.filter((v) => v.cat === c.name).length}</td><td><button class="btn btn-sm" data-demo="Demo: edit category">Edit</button></td></tr>`).join('');
    $('#ad-tpls').innerHTML = TEMPLATES.map((t) => `<tr><td>${esc(t.name)}</td><td>${esc(t.style)}</td><td><span class="pill ok">Published</span></td><td><button class="btn btn-sm" data-demo="Demo: edit template">Edit</button></td></tr>`).join('');
    $('#ad-arts').innerHTML = ARTICLES.map((a) => `<tr><td>${esc(a.title)}</td><td>${esc(a.cat)}</td><td><span class="pill ok">Published</span></td><td><a class="btn btn-sm" href="article.html?id=${a.id}">View</a></td></tr>`).join('');
    $('#ad-featured').innerHTML = VENDORS.filter((v) => v.featured).map((v) => `<tr><td>${esc(v.name)}</td><td>${esc(v.cat)}</td><td><button class="btn btn-sm" data-demo="Demo: removed from featured">Unfeature</button></td></tr>`).join('');
    $('#ad-fees').innerHTML = VENDOR_CATS.map((c) => `<tr><td>${esc(c.name)}</td><td>${rm(feeFor(c.name))} / year</td><td><button class="btn btn-sm" data-demo="Demo: edit fee">Edit</button></td></tr>`).join('');
    $('#settings-form').addEventListener('submit', (e) => { e.preventDefault(); D().settings.feeBearer = $('#set-fee').value; D().settings.depositDefault = +$('#set-dep').value || 30; TD.save(); if (window.THEIDO_live && THEIDO_live.side === 'admin') { THEIDO_live.saveSettings(D().settings); toast('Settings saved.'); } else toast('Settings saved (demo, this browser only).'); });
    $('#set-fee').value = D().settings.feeBearer; $('#set-dep').value = D().settings.depositDefault;

    const gross = () => D().commissions.reduce((a, c) => a + c.base, 0), comm = () => D().commissions.reduce((a, c) => a + c.commission, 0);
    const R = {
      _badges() { badge('a-refunds', D().refunds.filter((r) => r.status === 'Requested').length); badge('a-disp', D().disputes.filter((d) => d.status === 'Open').length); badge('a-notif', TD.notifsFor('admin').filter((n) => !n.read).length); },
      'a-dash'() {
        $('#ad-mk').innerHTML = [[D().enquiries.length, 'Enquiries'], [D().bookings.filter((b) => b.ref).length, 'Paid bookings'], [money(gross()), 'Payments collected (net of refunds)'], [money(comm()), 'THEIDO commission'], [D().refunds.filter((r) => r.status === 'Requested').length, 'Refunds to review']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
      },
      'a-couples'() {},
      'a-vendors'() { $('#ad-vendors').innerHTML = VENDORS.map((v) => { const w = TD.waCfg(v.id); return `<tr><td>${esc(v.name)}</td><td>${esc(v.cat)}</td><td>${esc(v.state)}</td><td>${TD.responseStats(v.id).avgH == null ? '–' : TD.responseStats(v.id).avgH.toFixed(1) + ' h'}</td><td>${w.enabled && w.verified ? '<span class="pill ok">On</span>' : '<span class="pill">Off</span>'}</td><td><span class="pill ok">Active</span></td></tr>`; }).join(''); },
      'a-enq'() { $('#ae-rows').innerHTML = D().enquiries.map((e) => `<tr><td>${e.id}</td><td>${esc(e.customer.name)}</td><td>${esc(TD.vendor(e.vendorId).name)}</td><td>${esc(e.service)}</td><td>${dshort(e.date)}</td><td>${dshort(TD.isoDay(e.createdAt))}</td><td>${pill(e.status)}</td></tr>`).join(''); },
      'a-conv'(id) { drawConv(id); },
      'a-book'() { $('#ab-rows').innerHTML = D().bookings.map((b) => `<tr><td>${esc(b.ref || '–')}</td><td>${esc(b.customerName)}</td><td>${esc(TD.vendor(b.vendorId).name)}</td><td>${dshort(b.date)}</td><td>${money(b.total)}</td><td>${money(TD.paidTotal(b))}</td><td>${pill(b.status)}</td></tr>`).join(''); },
      'a-pay'() { $('#ap-rows').innerHTML = D().payments.slice().reverse().map((p) => { const b = TD.booking(p.bookingId); return `<tr><td>${esc(p.id)}</td><td>${esc(b.ref || b.id)}</td><td>${esc(p.type)}</td><td>${money(p.amount)}</td><td>${money(p.fee)}</td><td>${esc(PAYMENT_METHODS[p.method].label)}</td><td><code>${esc(p.providerRef)}</code></td><td>${pill(p.status)}</td><td>${p.confirmedAt ? dtime(p.confirmedAt) : '–'}</td></tr>`; }).join(''); },
      'a-payout'() { $('#apo-rows').innerHTML = D().payouts.map((p) => `<tr><td>${esc(p.id)}</td><td>${esc(TD.vendor(p.vendorId).name)}</td><td>${esc(TD.booking(p.bookingId).ref || '')}</td><td>${money(p.amount)}</td><td>${dshort(p.scheduledFor)}</td><td>${pill(p.status)}</td><td>${p.status === 'Scheduled' ? `<button class="btn btn-sm" data-po="${p.id}">${p.live ? 'Mark Paid' : 'Mark Paid (demo)'}</button>` : ''}</td></tr>`).join(''); },
      'a-rates'() { $('#ar-rows').innerHTML = VENDOR_CATS.map((c) => `<tr><td>${esc(c.name)}</td><td><input class="fee-input" type="number" min="0" max="50" step="0.5" data-rate="${esc(c.name)}" value="${TD.rate(c.name)}" aria-label="Commission rate for ${esc(c.name)}"> %</td><td class="meta">RM3,000 booking: ${money(TD.calc(3000, TD.rate(c.name)).commission)} commission, ${money(TD.calc(3000, TD.rate(c.name)).vendorNet)} to vendor</td></tr>`).join(''); },
      'a-refunds'() { $('#arf-rows').innerHTML = D().refunds.map((r) => { const b = TD.booking(r.bookingId); return `<tr><td>${esc(r.id)}</td><td>${esc(b.ref)}</td><td>${esc(b.customerName)}</td><td>${money(r.amount)}</td><td>${esc(r.reason)}<br><small class="meta">by ${esc(r.by)}</small></td><td>${pill(r.status)}</td><td>${r.status === 'Requested' ? `<button class="btn btn-sm btn-primary" data-rf="${r.id}" data-ok="1">Approve refund</button> <button class="btn btn-sm" data-rf="${r.id}" data-ok="0">Reject</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">No refund requests. Cancel a paid booking to create one.</td></tr>'; },
      'a-disp'() { $('#ad-disp').innerHTML = D().disputes.map((d) => { const b = TD.booking(d.bookingId); return `<tr><td>${esc(d.id)}</td><td>${esc(b.ref)}</td><td>${esc(d.raisedBy)}</td><td>${esc(d.summary)}</td><td>${pill(d.status)}</td><td>${d.status === 'Open' ? `<button class="btn btn-sm" data-dsp="${d.id}">Resolve</button> <a class="btn btn-sm" href="#a-conv/${b.enqId}">Conversation</a>` : esc(d.resolution || '')}</td></tr>`; }).join(''); },
      'a-wa'() {
        $('#aw-global').checked = D().settings.waGlobal; $('#aw-fail').checked = D().settings.waFailSim;
        const l = D().waLog, cnt = (st) => l.filter((w) => w.status.indexOf(st) === 0).length;
        $('#aw-stats').innerHTML = [[cnt('Delivered'), 'Delivered'], [cnt('Failed'), 'Failed'], [cnt('Not sent'), 'Not sent (fallback used)'], [l.reduce((a, w) => a + (w.suppressed || 0), 0), 'Duplicates suppressed']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
        $('#aw-rows').innerHTML = l.slice(0, 40).map((w) => `<tr><td>${dtime(w.at)}</td><td>${esc(TD.vendor(w.vendorId).name)}</td><td><code>${esc(w.template)}</code></td><td>${pill(w.status.replace(' (simulated)', ''))}</td><td class="meta">${esc(w.note || '')}</td><td>${w.status.indexOf('Failed') === 0 ? `<button class="btn btn-sm" data-aw-retry="${w.id}">Retry</button>` : ''}</td></tr>`).join('');
        $('#aw-optin').innerHTML = Object.keys(D().wa).map((k) => { const c = D().wa[k]; return `<tr><td>${esc(TD.vendor(k).name)}</td><td>${esc(c.cc)} ${esc(c.number ? c.number.slice(0, 2) + '•••' + c.number.slice(-3) : '')}</td><td>${c.verified ? 'Yes' : 'No'}</td><td>${c.consent ? 'Yes, ' + dtime(c.consentAt) : 'No'}</td><td>${c.enabled ? 'On' : 'Off'}</td></tr>`; }).join('');
      },
      'a-ntpl'() { $('#an-rows').innerHTML = WA_TEMPLATES.map((t) => `<tr><td><code>${esc(t.name)}</code><br><small class="meta">${esc(t.label)}</small></td><td>Utility</td><td><div class="wa-bubble sm">${esc(t.body).replace(/\n/g, '<br>')}</div></td><td><span class="pill warn">Not submitted (prototype)</span></td></tr>`).join(''); },
      'a-rep'() { drawReports(); },
      'a-notif'() { notifList($('#an-root'), 'admin'); }
    };
    const router = Dash(R);
    $('#apo-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-po]'); if (!b) return; const p = D().payouts.filter((x) => x.id === b.getAttribute('data-po'))[0]; if (p.live && window.THEIDO_live) THEIDO_live.markPayoutPaid(p); p.status = 'Paid'; p.paidAt = TD.now(); TD.save(); TD.audit('Marked payout paid', p.id, 'Finance run (demo)'); R['a-payout'](); toast('Payout marked as paid (demo).'); });
    $('#ar-save').addEventListener('click', () => { $$('[data-rate]').forEach((i) => { const v = +i.value; if (v >= 0 && v <= 50) D().rates[i.getAttribute('data-rate')] = v; }); TD.save(); if (window.THEIDO_live && THEIDO_live.side === 'admin') THEIDO_live.saveRates(D().rates); TD.audit('Updated commission rates', 'All categories', 'Rate review'); R['a-rates'](); toast('Commission rates saved. New bookings use the new rates; existing bookings keep their agreed rate.'); });
    $('#arf-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-rf]'); if (!b) return; const ok = b.getAttribute('data-ok') === '1'; TD.processRefund(b.getAttribute('data-rf'), ok); TD.audit(ok ? 'Approved refund' : 'Rejected refund', b.getAttribute('data-rf'), 'Reviewed against cancellation policy'); router.refresh(); toast(ok ? 'Refund processed (simulated). Commission reversed.' : 'Refund rejected.'); });
    $('#ad-disp').addEventListener('click', (e) => { const b = e.target.closest('[data-dsp]'); if (!b) return; modal('<h3>Resolve dispute</h3><div class="field"><label for="ds-r">Resolution</label><textarea id="ds-r" rows="3"></textarea></div><button class="btn btn-primary" id="ds-go">Save</button>'); $('#ds-go').onclick = () => { const d = D().disputes.filter((x) => x.id === b.getAttribute('data-dsp'))[0]; if (d.live && window.THEIDO_live) THEIDO_live.resolveDispute(d, $('#ds-r').value.trim()); d.status = 'Resolved'; d.resolution = $('#ds-r').value.trim() || 'Resolved'; TD.save(); TD.audit('Resolved dispute', d.id, d.resolution); closeModal(); router.refresh(); }; });
    $('#aw-global').addEventListener('change', (e) => { D().settings.waGlobal = e.target.checked; TD.save(); TD.audit((e.target.checked ? 'Resumed' : 'Paused') + ' WhatsApp notifications', 'Platform', ''); toast('Saved.'); });
    $('#aw-fail').addEventListener('change', (e) => { D().settings.waFailSim = e.target.checked; TD.save(); toast(e.target.checked ? 'New WhatsApp sends will fail so you can test fallbacks.' : 'Failure simulation off.'); });
    $('#aw-rows').addEventListener('click', (e) => { const b = e.target.closest('[data-aw-retry]'); if (b) { TD.waRetry(b.getAttribute('data-aw-retry')); R['a-wa'](); } });

    /* conversations: permission + reason required, every view logged */
    let granted = null;
    function drawConv(id) {
      const role = D().session.adminRole;
      $('#ac-role').value = role;
      $('#ac-list').innerHTML = D().enquiries.map((e) => `<tr><td>${e.id}</td><td>${esc(e.customer.name)}</td><td>${esc(TD.vendor(e.vendorId).name)}</td><td>${TD.msgs(e.id).length}</td><td>${pill(e.status)}</td><td><button class="btn btn-sm" data-ac="${e.id}">Request access</button></td></tr>`).join('');
      $('#ac-audit').innerHTML = D().audit.slice(0, 15).map((a) => `<tr><td>${dtime(a.at)}</td><td>${esc(a.admin)} <small class="meta">(${esc(a.role)})</small></td><td>${esc(a.action)}</td><td>${esc(a.target)}</td><td>${esc(a.reason)}</td></tr>`).join('') || '<tr><td colspan="5" class="meta">No access yet.</td></tr>';
      const view = $('#ac-view');
      if (id && granted === id) { view.hidden = false; thread(view, id, 'vendor', { readOnly: true }); }
      else { view.hidden = true; view.innerHTML = ''; if (id) openAccess(id); }
    }
    function openAccess(id) {
      if (!ROLES[D().session.adminRole]) { toast('Your admin role (' + D().session.adminRole + ') cannot open private conversations.'); TD.audit('Denied conversation access', id, 'Role lacks permission'); drawConv(); return; }
      modal(`<h3>Open private conversation ${esc(id)}</h3><p class="hint" style="margin:.4rem 0 1rem">Conversations are private. Access is only for moderation or dispute support, and every view is recorded in the audit log.</p>
        <div class="field"><label for="acc-type">Reason</label><select id="acc-type"><option>Dispute investigation</option><option>Reported message (moderation)</option><option>Fraud or safety review</option><option>Customer support request with consent</option></select></div>
        <div class="field"><label for="acc-ref">Case or ticket reference</label><input id="acc-ref" placeholder="e.g. DSP-101"></div>
        <div class="field"><label for="acc-note">Justification</label><textarea id="acc-note" rows="2"></textarea></div><button class="btn btn-primary" id="acc-go">Open read-only view</button>`);
      $('#acc-go').onclick = () => { const ref = $('#acc-ref').value.trim(), note = $('#acc-note').value.trim(); if (!ref || note.length < 10) { toast('A case reference and a justification (10+ characters) are required.'); return; } granted = id; TD.audit('Viewed conversation', id, $('#acc-type').value + ' · ' + ref + ' · ' + note); closeModal(); location.hash = 'a-conv/' + id; drawConv(id); };
    }
    $('#ac-list').addEventListener('click', (e) => { const b = e.target.closest('[data-ac]'); if (b) openAccess(b.getAttribute('data-ac')); });
    $('#ac-role').addEventListener('change', (e) => { D().session.adminRole = e.target.value; granted = null; TD.save(); drawConv(); });

    function drawReports() {
      const cs = D().commissions, by = {};
      cs.forEach((c) => { by[c.cat] = by[c.cat] || { g: 0, c: 0 }; by[c.cat].g += c.base; by[c.cat].c += c.commission; });
      const max = Math.max.apply(null, Object.keys(by).map((k) => by[k].g).concat([1]));
      const refunds = cs.filter((c) => c.type === 'Reversal').reduce((a, c) => a - c.commission, 0), fees = D().payments.filter((p) => p.status === 'Succeeded' || p.status === 'Refunded').reduce((a, p) => a + p.fee, 0);
      $('#rep-stats').innerHTML = [[money(cs.filter((c) => c.type === 'Charge').reduce((a, c) => a + c.base, 0)), 'Gross payments collected'], [money(cs.filter((c) => c.type === 'Charge').reduce((a, c) => a + c.commission, 0)), 'Commission earned'], [money(refunds), 'Commission reversed (refunds)'], [money(comm()), 'Net commission'], [money(fees), 'Processing fees (separate)']].map((x) => `<div class="stat"><b>${x[0]}</b><span>${x[1]}</span></div>`).join('');
      $('#rep-bars').innerHTML = Object.keys(by).map((k) => `<div class="hbar"><span>${esc(k)}</span><div class="bar"><i style="width:${Math.max(2, by[k].g / max * 100)}%"></i></div><b>${money(by[k].g)}</b><small class="meta">${money(by[k].c)} commission</small></div>`).join('') || '<p class="meta">No paid bookings yet.</p>';
      $('#rep-rows').innerHTML = cs.slice().reverse().map((c) => `<tr><td>${dshort(TD.isoDay(c.at))}</td><td>${esc(TD.booking(c.bookingId).ref || '')}</td><td>${esc(TD.vendor(c.vendorId).name)}</td><td>${money(c.base)}</td><td>${c.rate}%</td><td>${money(c.commission)}</td><td>${money(c.fee)}</td><td>${money(c.vendorNet)}</td><td>${pill(c.type)}</td></tr>`).join('');
    }
    $('#ad-reset').addEventListener('click', () => { if (confirm('Reset all demo data in this browser?')) { TD.reset(); location.reload(); } });
  };

  window.MK = { pill, stepper, quoteCard, bindQuoteActions, thread, inbox, bookingModal, notifList, Dash, badge, monthGrid, monthNav, money, dshort, dtime };
})();
