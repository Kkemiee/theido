/* THEIDO – prototype data store.
   Everything here is SIMULATED in the browser (localStorage). It stands in for the
   backend database, payment webhooks and WhatsApp Cloud API. No real messages,
   notifications or payments are sent. Depends on data.js. */
(function () {
  'use strict';
  var KEY = 'theido_db_v2';
  var DB = null;
  var DAY = 864e5, HOUR = 36e5;

  function now() { return Date.now() + ((DB && DB.clock) || 0); }
  function rnd(n) { var s = '', c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
  function uid(p) { return p + '-' + rnd(6); }
  function round2(n) { return Math.round(n * 100) / 100; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { } }
  function load() {
    try { var s = localStorage.getItem(KEY); if (s) { DB = JSON.parse(s); if (DB && DB.v === 2) return; } } catch (e) { }
    DB = seed(); save();
  }
  function reset() { DB = seed(); save(); }
  function vendor(id) { return getVendor(id) || { id: id, name: id, cat: 'Wedding Planner', state: '', district: '' }; }
  function isoDay(t) { var d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function addDaysIso(iso, n) { var d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return isoDay(d.getTime()); }

  /* ---------- money ---------- */
  function rate(cat) { var r = DB.rates[cat]; return (r === undefined || r === null || r === '') ? SAMPLE_COMMISSION_RATE : Number(r); }
  /* Single source of truth for commission maths: checkout, records and reports all call this. */
  function calc(amount, ratePct) { var c = round2(amount * ratePct / 100); return { gross: round2(amount), rate: ratePct, commission: c, vendorNet: round2(amount - c) }; }
  function procFee(amount, method) { var m = PAYMENT_METHODS[method] || PAYMENT_METHODS.fpx; return round2(Math.max(amount * m.pct / 100, m.min)); }

  /* ---------- contact masking (business rule: talk inside THEIDO before booking) ---------- */
  var RX_EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  var RX_PHONE = /(\+?6?0?1\d[\s.-]?\d{3,4}[\s.-]?\d{3,4})|(\b0\d[\s.-]?\d{3,4}[\s.-]?\d{4}\b)/g;
  var RX_WA = /(wa\.me\/\S+|api\.whatsapp\.com\/\S+|chat\.whatsapp\.com\/\S+)/gi;
  function maskContacts(text) {
    var hit = false;
    var out = String(text).replace(RX_WA, function () { hit = true; return '[link hidden until booking]'; })
      .replace(RX_EMAIL, function () { hit = true; return '[email hidden until booking]'; })
      .replace(RX_PHONE, function () { hit = true; return '[number hidden until booking]'; });
    return { text: out, masked: hit };
  }

  /* ---------- notifications ---------- */
  function audFor(e, side) { return side === 'vendor' ? 'vendor:' + e.vendorId : 'customer:' + e.customerId; }
  function notify(aud, type, title, body, link, wa) {
    var n = { id: uid('N'), aud: aud, type: type, title: title, body: body || '', link: link || '', at: now(), read: false, channels: ['web'] };
    var prefs = aud.indexOf('customer:') === 0 && DB.wedding && DB.wedding.notifPrefs;
    if (!prefs || prefs.email !== false) { n.channels.push('email'); DB.emailLog.unshift({ id: uid('EM'), to: aud, subject: title, at: now(), reason: 'standard' }); }
    DB.notifs.unshift(n);
    if (wa && aud.indexOf('vendor:') === 0) whatsapp(aud.slice(7), wa.key, wa.params, wa.dedupe, n);
    return n;
  }
  function notifsFor(aud) { return DB.notifs.filter(function (n) { return n.aud === aud; }).sort(function (a, b) { return b.at - a.at; }); }
  function currentAud() {
    var s = DB.session;
    if (s.role === 'vendor') return 'vendor:' + s.vendorId;
    if (s.role === 'admin') return 'admin';
    return 'customer:' + DB.me.id;
  }

  /* ---------- WhatsApp (simulated Cloud API) ---------- */
  function waCfg(vid) {
    if (!DB.wa[vid]) DB.wa[vid] = { cc: '+60', number: '', enabled: false, verified: false, consent: false, consentAt: null, otp: null, prefs: { new_enquiry: true, new_message: true, quote_change: true, quote_accepted: true, payment: true, booking_confirmed: true, booking_changed: true, reminder: true }, reminders: { h1: true, h6: true, h24: true } };
    return DB.wa[vid];
  }
  function fill(tpl, p) { return tpl.replace(/\{\{(\w+)\}\}/g, function (m, k) { return p[k] == null ? '' : p[k]; }); }
  function whatsapp(vid, key, params, dedupe, notif) {
    var c = waCfg(vid), tpl = WA_TEMPLATES.filter(function (t) { return t.key === key; })[0];
    if (!tpl) return;
    var reason = !DB.settings.waGlobal ? 'WhatsApp paused by admin' : !c.enabled ? 'Vendor has WhatsApp off' : !c.verified ? 'Number not verified' : !c.consent ? 'No opt-in consent' : c.prefs[key] === false ? 'Vendor turned this alert off' : '';
    if (reason) { DB.waLog.unshift({ id: uid('WA'), vendorId: vid, template: tpl.name, body: '', status: 'Not sent', note: reason + '. Website and email used instead.', at: now(), attempts: 0 }); return; }
    var dk = dedupe || (key + ':' + (params.ref || params.enq || ''));
    var dup = DB.waLog.filter(function (w) { return w.dedupe === dk && w.vendorId === vid && w.status !== 'Not sent' && now() - w.at < 15 * 60e3; })[0];
    if (dup) { dup.suppressed = (dup.suppressed || 0) + 1; return; }
    params.link = 'https://theido.demo/v/e/' + (params.enq || params.ref || '') + ' (secure link, demo)';
    var entry = { id: uid('WA'), vendorId: vid, to: c.cc + ' ' + mask(c.number), template: tpl.name, body: fill(tpl.body, params), dedupe: dk, at: now(), attempts: 1, status: 'Delivered (simulated)', note: '' };
    if (DB.settings.waFailSim) { entry.status = 'Failed (simulated)'; entry.note = 'Simulated delivery failure. Email fallback sent.'; DB.emailLog.unshift({ id: uid('EM'), to: 'vendor:' + vid, subject: '[Fallback] ' + tpl.label, at: now(), reason: 'WhatsApp failed' }); }
    DB.waLog.unshift(entry);
    if (notif) notif.channels.push('whatsapp');
  }
  function mask(n) { n = String(n || ''); return n.length > 4 ? n.slice(0, 2) + '•••' + n.slice(-3) : n; }
  function waRetry(id) {
    var w = DB.waLog.filter(function (x) { return x.id === id; })[0]; if (!w) return;
    w.attempts++; if (DB.settings.waFailSim && w.attempts < 3) { w.note = 'Retry ' + w.attempts + ' failed (simulated).'; }
    else { w.status = 'Delivered (simulated)'; w.note = 'Delivered on retry ' + w.attempts + '.'; }
    save();
  }

  /* ---------- enquiries + messages ---------- */
  function enq(id) { return DB.enquiries.filter(function (e) { return e.id === id; })[0]; }
  function msgs(id) { return DB.messages.filter(function (m) { return m.enqId === id; }).sort(function (a, b) { return a.at - b.at; }); }
  function firstName(n) { var w = String(n || '').trim().split(/\s+/), skip = /^(nur|nurul|siti|muhammad|mohd|mohamad|mohammad|muhd|ahmad|abdul|wan|nik|tengku|che|dr\.?|encik|puan|cik)$/i; for (var i = 0; i < w.length - 1 && skip.test(w[i]); i++); return w[i] || n; }
  function waParams(e, extra) { var p = { customer: firstName(e.customer.name), service: e.service, date: fmtLongDate(e.date), location: e.location, enq: e.id }; for (var k in extra) p[k] = extra[k]; return p; }
  function fmtLongDate(iso) { if (!iso) return 'Not set'; var d = new Date(iso + 'T00:00:00'); return isNaN(d) ? iso : d.toLocaleDateString('en-MY', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function isBooked(e) { return ['Booking Confirmed', 'Service Completed'].indexOf(e.status) > -1; }
  function linkFor(e, side) { return (side === 'vendor' ? 'vendor-dashboard.html#v-msg/' : 'couple-dashboard.html#p-msg/') + e.id; }

  function createEnquiry(d) {
    var v = vendor(d.vendorId), id = 'ENQ-' + (1000 + DB.seq++);
    var e = { id: id, customerId: d.customerId || DB.me.id, customer: { name: d.name, email: d.email, phone: d.phone }, vendorId: v.id, date: d.date, location: d.location, service: d.service, budget: d.budget || '', guests: d.guests || '', createdAt: now(), status: 'New Enquiry', firstResponseAt: null, vendorSeenAt: null, reminders: [] };
    DB.enquiries.unshift(e);
    sysMsg(id, 'Enquiry submitted on ' + new Date(now()).toLocaleString('en-MY') + '. Service: ' + d.service + ', date: ' + fmtLongDate(d.date) + ', location: ' + d.location + (d.budget ? ', budget: RM' + d.budget : '') + (d.guests ? ', guests: ' + d.guests : '') + '.');
    var m = maskContacts(d.message || '');
    DB.messages.push({ id: uid('M'), enqId: id, from: 'customer', text: m.text, masked: m.masked, at: now() + 1, read: false });
    notify('vendor:' + v.id, 'New enquiry', 'New enquiry from ' + firstName(d.name), d.service + ' · ' + fmtLongDate(d.date) + ' · ' + d.location, linkFor(e, 'vendor'), { key: 'new_enquiry', params: waParams(e, {}), dedupe: 'new_enquiry:' + id });
    notify('customer:' + e.customerId, 'New enquiry', 'Enquiry sent to ' + v.name, 'We will let you know when they reply.', linkFor(e, 'customer'));
    save(); return e;
  }
  function sysMsg(id, text, extra) { var m = { id: uid('M'), enqId: id, from: 'system', text: text, at: now(), read: true }; for (var k in extra) m[k] = extra[k]; DB.messages.push(m); return m; }
  function sendMessage(id, from, text, att) {
    var e = enq(id); if (!e) return null;
    var m = isBooked(e) ? { text: text, masked: false } : maskContacts(text);
    var msg = { id: uid('M'), enqId: id, from: from, text: m.text, masked: m.masked, att: att || null, at: now(), read: false };
    DB.messages.push(msg);
    if (from === 'vendor') {
      if (!e.firstResponseAt) e.firstResponseAt = now();
      if (e.status === 'New Enquiry') e.status = 'Vendor Replied';
      e.vendorSeenAt = e.vendorSeenAt || now();
      notify('customer:' + e.customerId, 'New message', vendor(e.vendorId).name + ' sent you a message', m.text.slice(0, 90), linkFor(e, 'customer'));
    } else {
      notify('vendor:' + e.vendorId, 'New message', 'New message from ' + firstName(e.customer.name), 'About ' + e.service + ' (' + fmtLongDate(e.date) + ')', linkFor(e, 'vendor'), { key: 'new_message', params: waParams(e, {}), dedupe: 'new_message:' + id });
    }
    save(); return msg;
  }
  function markRead(id, viewer) {
    var e = enq(id), ch = false;
    msgs(id).forEach(function (m) { if (!m.read && m.from !== viewer && m.from !== 'system') { m.read = true; ch = true; } });
    if (viewer === 'vendor' && e && !e.vendorSeenAt) { e.vendorSeenAt = now(); ch = true; }
    if (ch) save();
  }
  function unread(id, viewer) { return msgs(id).filter(function (m) { return !m.read && m.from !== viewer && m.from !== 'system'; }).length; }
  function lastMsg(id) { var l = msgs(id).filter(function (m) { return m.from !== 'system'; }); return l[l.length - 1]; }

  /* ---------- quotations ---------- */
  function quote(id) { return DB.quotes.filter(function (q) { return q.id === id; })[0]; }
  function quotesFor(enqId) { return DB.quotes.filter(function (q) { return q.enqId === enqId; }).sort(function (a, b) { return b.at - a.at; }); }
  function sendQuote(enqId, q) {
    var e = enq(enqId);
    quotesFor(enqId).forEach(function (o) { if (['Sent', 'Viewed', 'Changes Requested'].indexOf(o.status) > -1) o.status = 'Superseded'; });
    q.id = 'QT-' + rnd(5); q.enqId = enqId; q.vendorId = e.vendorId; q.customerId = e.customerId; q.status = 'Sent'; q.at = now();
    q.total = Number(q.total); q.deposit = Number(q.deposit || 0);
    DB.quotes.push(q);
    e.status = 'Quotation Sent'; if (!e.firstResponseAt) e.firstResponseAt = now(); e.vendorSeenAt = e.vendorSeenAt || now();
    sysMsg(enqId, 'Quotation ' + q.id + ' sent: ' + q.pkg + ', RM' + q.total.toLocaleString('en-MY'), { quoteId: q.id });
    notify('customer:' + e.customerId, 'Quotation received', vendor(e.vendorId).name + ' sent a quotation', q.pkg + ' · RM' + q.total.toLocaleString('en-MY'), 'couple-dashboard.html#p-vb/' + enqId);
    save(); return q;
  }
  function viewQuote(qid) { var q = quote(qid); if (q && q.status === 'Sent') { q.status = 'Viewed'; var e = enq(q.enqId); if (e.status === 'Quotation Sent') e.status = 'Awaiting Customer Confirmation'; save(); } }
  function requestChange(qid, note) {
    var q = quote(qid), e = enq(q.enqId); q.status = 'Changes Requested'; q.changeNote = note;
    e.status = 'Awaiting Customer Confirmation';
    DB.messages.push({ id: uid('M'), enqId: e.id, from: 'customer', text: 'Change request for ' + q.id + ': ' + maskContacts(note).text, at: now(), read: false });
    notify('vendor:' + e.vendorId, 'Quotation change', firstName(e.customer.name) + ' asked for quotation changes', note.slice(0, 90), linkFor(e, 'vendor'), { key: 'quote_change', params: waParams(e, {}), dedupe: 'quote_change:' + qid });
    save();
  }
  function declineQuote(qid, reason) {
    var q = quote(qid), e = enq(q.enqId); q.status = 'Declined'; q.declineNote = reason || '';
    e.status = 'Vendor Replied';
    sysMsg(e.id, 'Customer declined quotation ' + q.id + (reason ? ': ' + reason : '.'));
    notify('vendor:' + e.vendorId, 'Quotation declined', 'Quotation ' + q.id + ' was declined', reason || '', linkFor(e, 'vendor'));
    save();
  }
  function acceptQuote(qid) {
    var q = quote(qid), e = enq(q.enqId), v = vendor(e.vendorId);
    if (q.validUntil && q.validUntil < isoDay(now())) { q.status = 'Expired'; save(); return null; }
    q.status = 'Accepted'; q.acceptedAt = now(); e.status = 'Awaiting Payment';
    var b = { id: uid('BK'), ref: null, enqId: e.id, quoteId: q.id, vendorId: v.id, cat: v.cat, customerId: e.customerId, customerName: e.customer.name, pkg: q.pkg, date: q.date, location: q.location, total: q.total, deposit: q.deposit, schedule: q.schedule, terms: q.terms, rate: rate(v.cat), status: 'Awaiting Payment', createdAt: now() };
    DB.bookings.push(b);
    sysMsg(e.id, 'Quotation ' + q.id + ' accepted. Waiting for payment to confirm the booking.');
    notify('vendor:' + v.id, 'Quotation accepted', firstName(e.customer.name) + ' accepted quotation ' + q.id, q.pkg + ' · RM' + q.total.toLocaleString('en-MY'), linkFor(e, 'vendor'), { key: 'quote_accepted', params: waParams(e, {}), dedupe: 'quote_accepted:' + qid });
    save(); return b;
  }

  /* ---------- bookings + payments ---------- */
  function booking(idOrRef) { return DB.bookings.filter(function (b) { return b.id === idOrRef || b.ref === idOrRef; })[0]; }
  function bookingForEnq(enqId) { return DB.bookings.filter(function (b) { return b.enqId === enqId; }).slice(-1)[0]; }
  function paymentsFor(b) { return DB.payments.filter(function (p) { return p.bookingId === b.id; }); }
  function paidTotal(b) { return round2(paymentsFor(b).filter(function (p) { return p.status === 'Succeeded'; }).reduce(function (s, p) { return s + p.amount; }, 0)); }
  function outstanding(b) { return round2(b.total - paidTotal(b)); }
  /* Step 1: customer starts checkout. Payment is PENDING until the provider confirms. */
  function startPayment(bid, type, method) {
    var b = booking(bid), amount = type === 'deposit' ? b.deposit : outstanding(b);
    var p = { id: 'PAY-' + rnd(6), bookingId: b.id, type: type, amount: round2(amount), fee: procFee(amount, method), method: method, status: 'Pending', providerRef: 'SIM-' + rnd(8), createdAt: now(), confirmedAt: null };
    p.charged = round2(p.amount + (DB.settings.feeBearer === 'customer' ? p.fee : 0));
    DB.payments.push(p); save(); return p;
  }
  /* Step 2: SIMULATED provider webhook. In production this runs on the server after
     verifying the webhook signature. Idempotent: a repeat call does nothing. */
  function webhook(pid, success) {
    var p = DB.payments.filter(function (x) { return x.id === pid; })[0]; if (!p || p.status !== 'Pending') return p;
    var b = booking(p.bookingId), e = enq(b.enqId);
    if (!success) { p.status = 'Failed'; notify('customer:' + b.customerId, 'Payment failed', 'Payment for ' + b.pkg + ' did not go through', 'No money was taken. You can try again.', 'couple-dashboard.html#p-vb/' + b.enqId); save(); return p; }
    p.status = 'Succeeded'; p.confirmedAt = now();
    recordCommission(b, p);
    var first = !b.ref;
    if (first) { b.ref = 'THD-' + rnd(6); b.status = 'Booking Confirmed'; b.confirmedAt = now(); e.status = 'Booking Confirmed'; }
    var amt = 'RM' + p.amount.toLocaleString('en-MY', { minimumFractionDigits: 2 });
    sysMsg(e.id, 'Payment ' + p.id + ' of ' + amt + ' confirmed by the payment provider (simulated).' + (first ? ' Booking ' + b.ref + ' is confirmed.' : ''));
    var ps = waParams(e, { ref: b.ref, amount: amt });
    notify('vendor:' + b.vendorId, 'Payment confirmation', 'Payment received for ' + b.ref, amt + ' · ' + b.pkg, 'vendor-dashboard.html#v-book/' + b.id, { key: 'payment', params: ps, dedupe: 'payment:' + p.id });
    notify('customer:' + b.customerId, 'Payment confirmation', 'Payment received: ' + amt, 'Reference ' + p.id + ' for ' + b.ref, 'couple-dashboard.html#p-vb/' + b.enqId);
    if (first) {
      notify('vendor:' + b.vendorId, 'Booking confirmation', 'Booking ' + b.ref + ' confirmed', e.customer.name + ' · ' + fmtLongDate(b.date), 'vendor-dashboard.html#v-book/' + b.id, { key: 'booking_confirmed', params: ps, dedupe: 'booking_confirmed:' + b.id });
      notify('customer:' + b.customerId, 'Booking confirmation', 'Your booking with ' + vendor(b.vendorId).name + ' is confirmed', 'Booking reference ' + b.ref, 'couple-dashboard.html#p-vb/' + b.enqId);
    }
    save(); return p;
  }
  function recordCommission(b, p) {
    var c = calc(p.amount, b.rate);
    DB.commissions.push({ id: 'COM-' + rnd(6), bookingId: b.id, paymentId: p.id, vendorId: b.vendorId, cat: b.cat, base: c.gross, rate: c.rate, commission: c.commission, fee: p.fee, feeBearer: DB.settings.feeBearer, vendorNet: c.vendorNet, type: 'Charge', at: now() });
    var when = b.date ? addDaysIso(b.date, 3) : isoDay(now() + 7 * DAY);
    DB.payouts.push({ id: 'PO-' + rnd(6), vendorId: b.vendorId, bookingId: b.id, paymentId: p.id, amount: c.vendorNet, status: 'Scheduled', scheduledFor: when, paidAt: null });
  }
  function completeService(bid) {
    var b = booking(bid), e = enq(b.enqId); b.status = 'Service Completed'; b.completedAt = now(); e.status = 'Service Completed';
    sysMsg(e.id, 'Vendor marked the service as completed.');
    notify('customer:' + b.customerId, 'Booking confirmation', 'Service completed for ' + b.ref, 'Thank you for booking through THEIDO.', 'couple-dashboard.html#p-vb/' + b.enqId);
    save();
  }
  function cancelBooking(bid, by, reason) {
    var b = booking(bid), e = enq(b.enqId), paid = paidTotal(b);
    b.cancelledAt = now(); b.cancelReason = reason; b.cancelledBy = by;
    if (paid > 0) {
      b.status = 'Refund Pending'; e.status = 'Refund Pending';
      DB.refunds.push({ id: 'RF-' + rnd(5), bookingId: b.id, amount: paid, reason: reason, by: by, status: 'Requested', at: now() });
      DB.payouts.forEach(function (po) { if (po.bookingId === b.id && po.status === 'Scheduled') po.status = 'On hold'; });
    } else { b.status = 'Cancelled'; e.status = 'Cancelled'; }
    sysMsg(e.id, 'Booking ' + (b.ref || b.id) + ' cancelled by ' + by + (reason ? ': ' + reason : '') + '.');
    var ps = waParams(e, { ref: b.ref || b.id, change: 'cancelled by ' + by });
    notify('vendor:' + b.vendorId, 'Booking cancellation', 'Booking ' + (b.ref || b.id) + ' cancelled', reason || '', 'vendor-dashboard.html#v-book/' + b.id, { key: 'booking_changed', params: ps, dedupe: 'booking_changed:' + b.id });
    notify('customer:' + b.customerId, 'Booking cancellation', 'Booking ' + (b.ref || b.id) + ' cancelled', paid > 0 ? 'A refund request has been opened.' : '', 'couple-dashboard.html#p-vb/' + b.enqId);
    notify('admin', 'Booking cancellation', 'Cancellation: ' + (b.ref || b.id), paid > 0 ? 'Refund review needed.' : '', 'admin-dashboard.html#a-refunds');
    save();
  }
  function processRefund(rid, approve) {
    var r = DB.refunds.filter(function (x) { return x.id === rid; })[0], b = booking(r.bookingId), e = enq(b.enqId);
    if (!approve) { r.status = 'Rejected'; b.status = 'Booking Confirmed'; e.status = 'Booking Confirmed'; DB.payouts.forEach(function (po) { if (po.bookingId === b.id && po.status === 'On hold') po.status = 'Scheduled'; }); save(); return; }
    r.status = 'Refunded'; r.doneAt = now();
    paymentsFor(b).forEach(function (p) {
      if (p.status !== 'Succeeded') return; p.status = 'Refunded';
      DB.commissions.filter(function (c) { return c.paymentId === p.id && c.type === 'Charge'; }).forEach(function (c) {
        DB.commissions.push({ id: 'COM-' + rnd(6), bookingId: b.id, paymentId: p.id, vendorId: b.vendorId, cat: c.cat, base: -c.base, rate: c.rate, commission: -c.commission, fee: 0, feeBearer: c.feeBearer, vendorNet: -c.vendorNet, type: 'Reversal', at: now() });
      });
    });
    DB.payouts.forEach(function (po) { if (po.bookingId === b.id) po.status = po.status === 'Paid' ? 'Recover from vendor' : 'Cancelled'; });
    b.status = 'Refunded'; e.status = 'Refunded';
    sysMsg(e.id, 'Refund of RM' + r.amount.toLocaleString('en-MY') + ' processed (simulated).');
    notify('customer:' + b.customerId, 'Booking cancellation', 'Refund processed for ' + b.ref, 'RM' + r.amount.toLocaleString('en-MY'), 'couple-dashboard.html#p-vb/' + b.enqId);
    notify('vendor:' + b.vendorId, 'Booking cancellation', 'Refund processed for ' + b.ref, 'Commission reversed.', 'vendor-dashboard.html#v-book/' + b.id, { key: 'booking_changed', params: waParams(e, { ref: b.ref, change: 'refund processed' }), dedupe: 'refund:' + r.id });
    save();
  }

  /* ---------- availability ---------- */
  function unavailable(vid) {
    var a = (VENDOR_BOOKED[vid] || []).slice();
    (DB.availability[vid] || []).forEach(function (d) { a.push(d); });
    DB.bookings.forEach(function (b) { if (b.vendorId === vid && ['Booking Confirmed', 'Service Completed', 'Awaiting Payment'].indexOf(b.status) > -1 && b.date) a.push(b.date); });
    return a;
  }
  function isAvailable(vid, date) { return unavailable(vid).indexOf(date) < 0; }

  /* ---------- response time ---------- */
  function responseStats(vid) {
    var l = DB.enquiries.filter(function (e) { return e.vendorId === vid && e.firstResponseAt; });
    if (!l.length) return { count: 0, avgH: null, label: '' };
    var avg = l.reduce(function (s, e) { return s + (e.firstResponseAt - e.createdAt); }, 0) / l.length / HOUR;
    var label = l.length < 3 ? '' : avg <= 1 ? 'Usually responds within an hour' : avg <= 24 ? 'Usually responds within ' + Math.ceil(avg) + ' hours' : 'Usually responds within ' + Math.ceil(avg / 24) + ' days';
    return { count: l.length, avgH: avg, label: label };
  }

  /* ---------- reminders (configurable, no spam: each fires once per enquiry) ---------- */
  function runReminders() {
    var t = now(), ch = false;
    DB.enquiries.forEach(function (e) {
      if (e.firstResponseAt || ['New Enquiry'].indexOf(e.status) < 0) return;
      var c = waCfg(e.vendorId).reminders, age = (t - e.createdAt) / HOUR;
      [['h1', 1, !e.vendorSeenAt, 'unread for 1 hour'], ['h6', 6, true, 'unanswered for 6 hours'], ['h24', 24, true, 'unanswered for 24 hours']].forEach(function (r) {
        if (!c[r[0]] || age < r[1] || !r[2] || e.reminders.indexOf(r[0]) > -1) return;
        if (r[0] === 'h1' && age >= 6) { e.reminders.push('h1'); return; } /* skip stale lower tiers */
        if (r[0] === 'h6' && age >= 24) { e.reminders.push('h6'); return; }
        e.reminders.push(r[0]); ch = true;
        notify('vendor:' + e.vendorId, 'Vendor response reminder', 'Reminder: enquiry ' + r[3], firstName(e.customer.name) + ' · ' + e.service, linkFor(e, 'vendor'), { key: 'reminder', params: waParams(e, {}), dedupe: 'reminder:' + e.id + ':' + r[0] });
      });
    });
    if (ch) save();
  }
  function advance(hours) { DB.clock = (DB.clock || 0) + hours * HOUR; runReminders(); save(); }

  /* ---------- audit ---------- */
  function audit(action, target, reason) { DB.audit.unshift({ id: uid('AU'), at: now(), admin: DB.session.adminName || 'Demo Admin', role: DB.session.adminRole || 'Support Lead', action: action, target: target, reason: reason || '' }); save(); }

  /* ---------- wedding journey helpers ---------- */
  function monthsBefore(dateIso, m) { var d = new Date(dateIso + 'T00:00:00'); d.setDate(d.getDate() - Math.round(m * 30.4)); return isoDay(d.getTime()); }
  function buildTasks(mainDate, doneCount) {
    return CHECKLIST_TEMPLATE.map(function (t, i) {
      return { id: 'T' + (i + 1), name: t[1], cat: t[0], desc: t[2], due: mainDate ? monthsBefore(mainDate, t[3]) : '', priority: t[4], stage: t[5], status: i < (doneCount || 0) ? 'Completed' : 'Not Started', assignee: 'Both', notes: '', files: [], eventId: '' };
    });
  }
  function blankWedding(bride, groom, email) {
    return { setupDone: false, bride: bride || '', groom: groom || '', email: email || '', partner: { email: '', status: 'Not invited' }, events: [], total: 0, contrib: { bride: '', groom: '', family: '' }, cats: BUDGET_CATS.map(function (c) { return { name: c[0], alloc: 0 }; }), checklistCats: CHECKLIST_CATS.slice(), tasks: [], expenses: [], calendar: [], guests: [], activity: [], actingAs: 'Bride', notifPrefs: { web: true, email: true, tasks: true, payments: true, bookings: true, rsvp: true }, remKeys: {}, rsvpDeadline: '' };
  }

  /* ---------- seed ---------- */
  function seed() {
    var t0 = Date.now();
    DB = {
      v: 2, seq: 1, clock: 0, session: { role: 'couple', vendorId: 'seri-nikah', adminRole: 'Support Lead', adminName: 'Demo Admin' },
      me: { id: 'CUST-1', name: 'Nur Aisyah & Muhammad Hakim', first: 'Aisyah', email: 'demo1@example.com', phone: '012-000 1111' },
      enquiries: [], messages: [], quotes: [], bookings: [], payments: [], commissions: [], payouts: [], refunds: [], disputes: [],
      notifs: [], wa: {}, waLog: [], emailLog: [], audit: [], rates: {}, availability: { 'seri-nikah': ['2027-03-27'] },
      settings: { feeBearer: 'customer', waGlobal: true, waFailSim: false, depositDefault: 30 }, wedding: null
    };
    VENDOR_CATS.forEach(function (c) { DB.rates[c.name] = SAMPLE_COMMISSION_RATE; });
    var w = waCfg('seri-nikah'); w.number = '120001234'; w.enabled = true; w.verified = true; w.consent = true; w.consentAt = t0 - 30 * DAY;

    function at(offsetH) { DB.clock = offsetH * HOUR; }
    function mkEnq(cid, name, vid, svc, date, loc, msg, hAgo, extra) {
      at(-hAgo);
      var e = createEnquiry({ customerId: cid, name: name, email: cid.toLowerCase() + '@example.com', phone: '012-000 0000', vendorId: vid, service: svc, date: date, location: loc, message: msg, budget: extra && extra.budget, guests: extra && extra.guests });
      return e;
    }
    function reply(e, from, text, hAgo) { at(-hAgo); sendMessage(e.id, from, text); }
    function q(e, pkg, total, dep, hAgo, validDays) {
      at(-hAgo);
      return sendQuote(e.id, { pkg: pkg, desc: 'As discussed in our messages.', date: e.date, location: e.location, total: total, deposit: dep, schedule: dep ? '30% deposit to confirm. Balance 30 days before the event.' : 'Full payment to confirm.', included: 'See package details on our profile.', extras: 'Travel outside the district: RM150.', validUntil: isoDay(t0 + (validDays || 14) * DAY), terms: 'Deposit is non-refundable within 60 days of the event. Date changes subject to availability.' });
    }
    function pay(b, type, method, hAgo) { at(-hAgo); var p = startPayment(b.id, type, method); webhook(p.id, true); return p; }

    /* --- the demo couple (CUST-1) --- */
    var e1 = mkEnq('CUST-1', 'Nur Aisyah', 'dewan-seroja', 'Reception Hall (full day)', '2027-03-20', 'Shah Alam, Selangor', 'Assalamualaikum, is the hall available on 20 March 2027 for about 600 guests?', 40 * 24, { guests: 600, budget: 10000 });
    reply(e1, 'vendor', 'Waalaikumsalam! Yes, 20 March is open. The full-day hall fits 800 guests. Would you like a quotation?', 40 * 24 - 2);
    reply(e1, 'customer', 'Yes please, with the bridal suite.', 40 * 24 - 3);
    var q1 = q(e1, 'Reception Hall (full day)', 9000, 2700, 39 * 24, 30); viewQuote(q1.id);
    at(-38 * 24); var b1 = acceptQuote(q1.id); pay(b1, 'deposit', 'fpx', 38 * 24 - 1);

    var e2 = mkEnq('CUST-1', 'Nur Aisyah', 'cahaya-lensa', 'Nikah + Sanding + Album', '2027-03-20', 'Shah Alam, Selangor', 'Hi, we need photography for nikah on 19 March and sanding on 20 March 2027.', 5 * 24, { budget: 5000 });
    reply(e2, 'vendor', 'Thank you for reaching out! Both dates are open. I have sent a quotation for both events with an album.', 4 * 24);
    q(e2, 'Nikah + Sanding + Album', 4800, 1440, 4 * 24 - 0.1, 10);

    var e3 = mkEnq('CUST-1', 'Nur Aisyah', 'dapur-kenduri', 'Kenduri 600 pax', '2027-03-20', 'Shah Alam, Selangor', 'Can you cater 600 pax in Shah Alam? Nasi minyak preferred.', 2 * 24, { guests: 600 });
    reply(e3, 'vendor', 'Boleh! We do travel to Shah Alam. Do you need a canopy as well?', 2 * 24 - 5);

    var e4 = mkEnq('CUST-1', 'Nur Aisyah', 'seri-nikah', 'Day-of Coordination', '2027-03-20', 'Shah Alam, Selangor', 'Hi, we are looking for day-of coordination for our reception. Are you free?', 3, { guests: 600, budget: 3000 });

    /* --- other customers for Seri Nikah Planners --- */
    var e5 = mkEnq('CUST-2', 'Farah Hanim', 'seri-nikah', 'Full Planning', '2027-04-17', 'Petaling Jaya, Selangor', 'We would love full planning for April 2027.', 60 * 24, { guests: 500 });
    reply(e5, 'vendor', 'Thank you Farah! Sending our full planning quotation now.', 60 * 24 - 1.5);
    var q5 = q(e5, 'Full Planning', 12000, 0, 60 * 24 - 1.6, 30); viewQuote(q5.id); at(-59 * 24); var b5 = acceptQuote(q5.id); pay(b5, 'full', 'card', 59 * 24 - 1);

    var e6 = mkEnq('CUST-3', 'Nabila Rahim', 'seri-nikah', 'Partial Planning', '2027-06-12', 'Klang, Selangor', 'Hi, do you offer partial planning?', 6 * 24, {});
    reply(e6, 'vendor', 'Yes we do! Quotation attached.', 6 * 24 - 3);
    var q6 = q(e6, 'Partial Planning', 6000, 1800, 6 * 24 - 3.1, 10); at(-5 * 24); viewQuote(q6.id);

    var e7 = mkEnq('CUST-4', 'Sarah Lim', 'seri-nikah', 'Day-of Coordination', '2027-03-20', 'Shah Alam, Selangor', 'Hello! Day-of coordination needed for 20 March 2027.', 30, {});
    reply(e7, 'vendor', 'Hi Sarah, happy to help. How many guests are you expecting?', 29.5);
    reply(e7, 'customer', 'Around 400 guests, at Dewan Seroja. Could you also handle the emcee?', 8);

    var e8 = mkEnq('CUST-5', 'Liyana Aziz', 'seri-nikah', 'Partial Planning', '2026-12-05', 'Kajang, Selangor', 'Interested in partial planning for December.', 50 * 24, {});
    reply(e8, 'vendor', 'Hi Liyana! Sorry, December 5 is already booked.', 50 * 24 - 2);
    at(-49 * 24); e8.status = 'Cancelled'; sysMsg(e8.id, 'Enquiry closed: date unavailable.');

    var e9 = mkEnq('CUST-6', 'Hana Yusof', 'seri-nikah', 'Day-of Coordination', '2026-10-10', 'Bangi, Selangor', 'Day-of coordination for October please.', 120 * 24, {});
    reply(e9, 'vendor', 'Hi Hana! Quotation coming right up.', 120 * 24 - 1);
    var q9 = q(e9, 'Day-of Coordination', 2500, 0, 120 * 24 - 1.1, 30); viewQuote(q9.id); at(-119 * 24); var b9 = acceptQuote(q9.id); pay(b9, 'full', 'fpx', 119 * 24 - 1);
    at(-38 * 24); completeService(b9.id); DB.payouts.forEach(function (po) { if (po.bookingId === b9.id) { po.status = 'Paid'; po.paidAt = t0 - 35 * DAY; } });

    DB.clock = 0;
    DB.disputes.push({ id: 'DSP-101', bookingId: b9.id, raisedBy: 'Customer', summary: 'Coordinator arrived 30 minutes late. Customer requests a partial goodwill refund.', status: 'Open', at: t0 - 20 * DAY, notes: [] });
    /* Seed notifications are history: mark older ones read */
    DB.notifs.forEach(function (n) { if (t0 - n.at > 2 * DAY) n.read = true; });
    [DB.notifs, DB.waLog, DB.emailLog].forEach(function (l) { l.sort(function (a, b) { return b.at - a.at; }); });

    /* --- My Wedding Journey: sample workspace --- */
    var wd = blankWedding('Nur Aisyah', 'Muhammad Hakim', 'demo1@example.com');
    wd.setupDone = true; wd.total = 75000; wd.contrib = { bride: 20000, groom: 30000, family: 25000 };
    wd.partner = { email: 'hakim@example.com', status: 'Joined' };
    wd.events = [
      { id: 'EV1', name: 'Akad Nikah', type: 'Nikah', date: '2027-03-19', location: 'Masjid Shah Alam', state: 'Selangor', district: 'Shah Alam', guests: 80, budget: 8000 },
      { id: 'EV2', name: 'Wedding Reception', type: 'Reception', date: '2027-03-20', location: 'Dewan Seroja, Shah Alam', state: 'Selangor', district: 'Shah Alam', guests: 600, budget: 52000 },
      { id: 'EV3', name: 'Family Reception (groom side)', type: 'Reception', date: '2027-04-10', location: 'Kuantan', state: 'Pahang', district: 'Kuantan', guests: 300, budget: 15000 }
    ];
    wd.cats.forEach(function (c) { var s = BUDGET_CATS.filter(function (x) { return x[0] === c.name; })[0]; c.alloc = Math.round(wd.total * s[1] / 100); });
    wd.tasks = buildTasks('2027-03-20', 0);
    var done = ['Set wedding date', 'Decide wedding event type', 'Set total wedding budget', 'Estimate number of guests', 'Discuss wedding requirements with families', 'Choose wedding venue location', 'Research wedding venues', 'Compare venue packages', 'Check venue availability', 'Arrange venue visit', 'Confirm venue booking', 'Pay booking deposit', 'Prepare digital wedding invitation'];
    var prog = ['Find caterer', 'Find photographer', 'Find wedding planner', 'Check relevant marriage application requirements', 'Create guest list'];
    var cut = isoDay(t0 - 14 * DAY), late = ['Find wedding planner', 'Find photographer', 'Check relevant marriage application requirements'];
    wd.tasks.forEach(function (t) {
      if (done.indexOf(t.name) > -1 || (t.due < cut && late.indexOf(t.name) < 0 && prog.indexOf(t.name) < 0)) t.status = 'Completed'; else if (prog.indexOf(t.name) > -1) t.status = 'In Progress';
      if (/caterer|photographer|makeup|attire|fitting/i.test(t.name)) t.assignee = 'Bride';
      if (/documents|appointments|emcee|venue visit/i.test(t.name)) t.assignee = 'Groom';
      if (t.name === 'Find photographer') t.notes = 'Comparing Cahaya Lensa quotation.';
    });
    wd.expenses = [
      { id: 'X1', cat: 'Catering', name: 'Kenduri catering (600 pax)', vendor: 'To be decided', est: 25000, actual: 0, paid: 0, due: '', notes: 'Waiting for quotations', receipt: '', source: 'manual', eventId: 'EV2' },
      { id: 'X2', cat: 'Wedding attire', name: 'Bridal outfits (3 sets)', vendor: 'Booked outside THEIDO', est: 3500, actual: 3800, paid: 1500, due: '2027-02-01', notes: 'Booked at a boutique in Kuantan', receipt: 'deposit-receipt.jpg', source: 'outside', eventId: '' },
      { id: 'X3', cat: 'Marriage preparation', name: 'Pre-marriage course and documents', vendor: '', est: 400, actual: 350, paid: 350, due: '', notes: '', receipt: '', source: 'manual', eventId: 'EV1' },
      { id: 'X4', cat: 'Wedding gifts', name: 'Door gifts', vendor: '', est: 2500, actual: 0, paid: 0, due: '', notes: '', receipt: '', source: 'manual', eventId: 'EV2' },
      { id: 'X5', cat: 'Transportation', name: 'Bridal car rental', vendor: '', est: 1500, actual: 0, paid: 0, due: '', notes: '', receipt: '', source: 'manual', eventId: '' },
      { id: 'X6', cat: 'Accommodation', name: 'Hotel for family from Kuantan', vendor: '', est: 2400, actual: 2600, paid: 2600, due: '', notes: '4 rooms, 2 nights', receipt: 'hotel.pdf', source: 'manual', eventId: 'EV2' }
    ];
    var tday = isoDay(t0);
    wd.calendar = [
      { id: 'C1', title: 'Venue visit: Dewan Seroja', type: 'Venue visit', date: addDaysIso(tday, -38), time: '10:00', notes: '' },
      { id: 'C2', title: 'Makeup trial', type: 'Vendor appointment', date: addDaysIso(tday, 9), time: '14:00', notes: 'Bring hijab options' },
      { id: 'C3', title: 'Family meeting (both sides)', type: 'Family meeting', date: addDaysIso(tday, 4), time: '20:30', notes: 'Discuss hantaran' },
      { id: 'C4', title: 'First outfit fitting', type: 'Fitting', date: addDaysIso(tday, 16), time: '11:00', notes: '' },
      { id: 'C5', title: 'Photographer call', type: 'Vendor appointment', date: addDaysIso(tday, 2), time: '21:00', notes: 'Through THEIDO messages' }
    ];
    wd.guests = [
      { id: 'G1', name: 'Mak Su Aminah', group: 'Family', pax: 3, invited: true, rsvp: 'Pending', notes: 'Needs wheelchair access', source: 'manual' },
      { id: 'G2', name: 'Pejabat FedEx team', group: 'Colleagues', pax: 6, invited: false, rsvp: 'Pending', notes: '', source: 'manual' },
      { id: 'G3', name: 'Cik Nabila', group: 'Friends', pax: 1, invited: true, rsvp: 'Pending', notes: 'Added before RSVP sync', source: 'manual' }
    ];
    wd.rsvpDeadline = '2027-03-10';
    wd.activity = [
      { at: t0 - 2 * DAY, who: 'Muhammad Hakim', what: 'marked "Arrange venue visit" as Completed' },
      { at: t0 - 3 * DAY, who: 'Nur Aisyah', what: 'added expense "Hotel for family from Kuantan"' },
      { at: t0 - 38 * DAY, who: 'System', what: 'synced booking with Dewan Seroja from THEIDO' }
    ];
    DB.wedding = wd;
    return DB;
  }

  load();
  runReminders();

  window.TD = {
    db: function () { return DB; }, save: save, reset: reset, now: now, uid: uid, isoDay: isoDay, addDaysIso: addDaysIso, fmtLongDate: fmtLongDate, round2: round2,
    vendor: vendor, firstName: firstName, rate: rate, calc: calc, procFee: procFee, maskContacts: maskContacts,
    notify: notify, notifsFor: notifsFor, currentAud: currentAud, waCfg: waCfg, waRetry: waRetry, fillTpl: fill,
    enq: enq, msgs: msgs, createEnquiry: createEnquiry, sendMessage: sendMessage, markRead: markRead, unread: unread, lastMsg: lastMsg, isBooked: isBooked,
    quote: quote, quotesFor: quotesFor, sendQuote: sendQuote, viewQuote: viewQuote, requestChange: requestChange, declineQuote: declineQuote, acceptQuote: acceptQuote,
    booking: booking, bookingForEnq: bookingForEnq, paymentsFor: paymentsFor, paidTotal: paidTotal, outstanding: outstanding, startPayment: startPayment, webhook: webhook,
    completeService: completeService, cancelBooking: cancelBooking, processRefund: processRefund,
    unavailable: unavailable, isAvailable: isAvailable, responseStats: responseStats, runReminders: runReminders, advance: advance, audit: audit,
    buildTasks: buildTasks, blankWedding: blankWedding, monthsBefore: monthsBefore
  };
})();
