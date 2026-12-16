/* THEIDO marketplace, live data from Supabase.
   Loads the logged-in couple's or vendor's real enquiries, messages, quotations and bookings
   into the dashboard, and sends their actions to the database.
   Load after store.js and before script.js. Needs supabase-config.js and auth.js. */
(function () {
  var sb = window.sb;
  if (!sb || !window.TD) return;
  var LIVE = { on: false, me: null, side: null, vendor: null };
  window.THEIDO_live = LIVE;
  var ORIG = {};
  ['sendMessage', 'markRead', 'sendQuote', 'viewQuote', 'requestChange', 'declineQuote', 'acceptQuote', 'completeService', 'cancelBooking'].forEach(function (k) { ORIG[k] = TD[k]; });

  function ms(t) { return t ? new Date(t).getTime() : null; }
  function say(msg) { if (window.THEIDO && THEIDO.toast) THEIDO.toast(msg); }
  function D() { return TD.db(); }

  function mapVendor(v) {
    var areas = (v.vendor_areas || []).slice().sort(function (a, b) { return (a.state + a.district).localeCompare(b.state + b.district); });
    var f = areas[0] || { state: '', district: '' };
    return { id: v.id, live: true, featured: 0, name: v.name, cat: v.category, desc: v.description || '', state: f.state, district: f.district, areas: areas,
      services: [], address: v.address || '', phone: v.phone || '', ig: v.instagram, fb: v.facebook, tt: v.tiktok, web: v.website, logo: v.logo_url, cover: v.cover_url };
  }
  function addVendor(v) {
    if (!v || !window.VENDORS) return;
    var m = mapVendor(v);
    for (var i = 0; i < VENDORS.length; i++) if (VENDORS[i].id === m.id) { VENDORS[i] = m; return; }
    VENDORS.push(m);
  }

  /* ---------- load everything for this user ---------- */
  async function pull() {
    var p = window.THEIDO_auth ? await THEIDO_auth.profile() : null;
    LIVE.me = p;
    var adminPage = document.body.getAttribute('data-page') === 'admin';
    LIVE.on = !!p && (p.role === 'couple' || p.role === 'vendor' || (p.role === 'admin' && adminPage));
    if (!LIVE.on) return false;
    LIVE.side = p.role === 'vendor' ? 'vendor' : p.role === 'admin' ? 'admin' : 'customer';
    var db = D(), meId = db.me.id;

    if (p.role === 'vendor') {
      var vr = await sb.from('vendors').select('*, vendor_areas(state, district)').eq('owner_id', p.id).maybeSingle();
      LIVE.vendor = vr.data || null;
      if (LIVE.vendor) { addVendor(LIVE.vendor); db.session.vendorId = LIVE.vendor.id; }
    }

    var er = await sb.from('enquiries').select('*, vendors(id, name, category, description, address, instagram, facebook, tiktok, website, logo_url, cover_url, vendor_areas(state, district))').order('created_at', { ascending: false });
    if (er.error) throw er.error;
    var ens = er.data || [], byDb = {}, ids = [];
    ens.forEach(function (e) { byDb[e.id] = e.ref; ids.push(e.id); if (e.vendors) addVendor(e.vendors); });
    /* Vendors not public any more (pending, paused or rejected): still show their name to the couple */
    if (LIVE.side === 'customer' && ens.some(function (e) { return !e.vendors; })) {
      var mv = await sb.rpc('my_enquiry_vendors');
      (mv.data || []).forEach(function (v) {
        if (!VENDORS.some(function (x) { return x.id === v.id; })) addVendor({ id: v.id, name: v.name, category: v.category, logo_url: v.logo_url, vendor_areas: [] });
      });
    }

    var r = await Promise.all([
      ids.length ? sb.from('messages').select('*').in('enquiry_id', ids).order('created_at').limit(5000) : { data: [] },
      ids.length ? sb.from('quotes').select('*').in('enquiry_id', ids).order('created_at') : { data: [] },
      ids.length ? sb.from('bookings').select('*').in('enquiry_id', ids).order('created_at') : { data: [] }
    ]);
    var bIds = (r[2].data || []).map(function (b) { return b.id; });
    var pr = bIds.length ? await sb.from('payments').select('*').in('booking_id', bIds).order('created_at') : { data: [] };
    /* Admin only: refunds, disputes, payouts, commissions, rates and settings */
    var ad = null;
    if (LIVE.side === 'admin') {
      ad = await Promise.all([
        sb.from('refunds').select('*').order('created_at', { ascending: false }),
        sb.from('disputes').select('*').order('created_at', { ascending: false }),
        sb.from('payouts').select('*').order('created_at', { ascending: false }),
        sb.from('commissions').select('*').order('created_at'),
        sb.from('commission_rates').select('*'),
        sb.from('platform_settings').select('*').eq('id', 1).maybeSingle()
      ]);
    }

    var cid = function (e) { return LIVE.side === 'customer' ? meId : 'cust-' + e.customer_id; };
    var enqById = {};
    db.enquiries = ens.map(function (e) {
      var x = { id: e.ref, dbId: e.id, live: true, customerId: cid(e), customer: { name: e.customer_name, email: '', phone: '' },
        vendorId: e.vendor_id, date: e.event_date || '', location: e.location || '', service: e.service,
        budget: e.budget == null ? '' : Number(e.budget), guests: e.guests == null ? '' : e.guests,
        createdAt: ms(e.created_at), status: e.status, firstResponseAt: ms(e.first_response_at), vendorSeenAt: ms(e.vendor_seen_at), reminders: [] };
      enqById[e.id] = x; return x;
    });
    var qRefById = {};
    db.quotes = (r[1].data || []).map(function (q) {
      qRefById[q.id] = q.ref;
      return { id: q.ref, dbId: q.id, live: true, enqId: byDb[q.enquiry_id], vendorId: q.vendor_id, customerId: cid(q),
        pkg: q.package, desc: q.description || '', date: q.event_date || '', location: q.location || '', total: Number(q.total), deposit: Number(q.deposit),
        schedule: q.schedule || '', included: q.included || '', extras: q.extras || '', validUntil: q.valid_until || '', terms: q.terms || '',
        status: q.status, at: ms(q.created_at), changeNote: q.change_note || '', declineNote: q.decline_note || '', acceptedAt: ms(q.accepted_at) };
    });
    db.messages = (r[0].data || []).map(function (m) {
      var x = { id: 'M' + m.id, enqId: byDb[m.enquiry_id], from: m.sender_role, text: m.text, masked: m.masked, att: null, at: ms(m.created_at),
        read: m.sender_role === 'system' || m.sender_role === LIVE.side || !!m.read_at };
      var qm = m.sender_role === 'system' && /^Quotation (QT-\d+) sent/.exec(m.text);
      if (qm) x.quoteId = qm[1];
      return x;
    });
    db.bookings = (r[2].data || []).map(function (b) {
      return { id: b.id, live: true, ref: b.ref, enqId: byDb[b.enquiry_id], quoteId: qRefById[b.quote_id], vendorId: b.vendor_id, cat: b.category,
        customerId: cid(b), customerName: b.customer_name, pkg: b.package, date: b.event_date || '', location: b.location || '',
        total: Number(b.total), deposit: Number(b.deposit), schedule: b.schedule || '', terms: b.terms || '', rate: Number(b.commission_rate),
        status: b.status, createdAt: ms(b.created_at), confirmedAt: ms(b.confirmed_at), completedAt: ms(b.completed_at) };
    });
    db.payments = (pr.data || []).map(function (x) {
      return { id: x.ref, dbId: x.id, live: true, bookingId: x.booking_id, type: x.type, method: x.method, amount: Number(x.amount), fee: Number(x.fee), charged: Number(x.charged), status: x.status, providerRef: x.provider_ref || '', at: ms(x.created_at) };
    });
    /* Couple planner: load once per page, then the page keeps it, saves changes back
       and picks up changes made by the partner */
    if (LIVE.side === 'customer') {
      if (!LIVE.plannerLoaded) { await joinFromLink(p); await loadPlanner(p); }
      else await checkPlanner(p);
    }
    /* Sample marketplace records are not shown to real accounts */
    db.refunds = []; db.disputes = []; db.payouts = []; db.commissions = []; db.waLog = [];
    db.notifs = (db.notifs || []).filter(function (n) { return n.dbn || /reminder/i.test(n.type || ''); });
    if (ad) {
      var by = function (s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };
      db.refunds = (ad[0].data || []).map(function (x) { return { id: x.ref, dbId: x.id, live: true, bookingId: x.booking_id, amount: Number(x.amount), reason: x.reason || '', by: by(x.requested_by), status: x.status, at: ms(x.created_at) }; });
      db.disputes = (ad[1].data || []).map(function (x) { return { id: x.ref, dbId: x.id, live: true, bookingId: x.booking_id, raisedBy: by(x.raised_by), summary: x.summary, status: x.status, resolution: x.resolution || '', at: ms(x.created_at), notes: [] }; });
      db.payouts = (ad[2].data || []).map(function (x) { return { id: x.ref, dbId: x.id, live: true, vendorId: x.vendor_id, bookingId: x.booking_id, paymentId: x.payment_id, amount: Number(x.amount), status: x.status, scheduledFor: x.scheduled_for, paidAt: ms(x.paid_at) }; });
      db.commissions = (ad[3].data || []).map(function (x) { return { id: 'COM-' + x.id, live: true, bookingId: x.booking_id, paymentId: x.payment_id, vendorId: x.vendor_id, cat: x.category, base: Number(x.base), rate: Number(x.rate), commission: Number(x.commission), fee: Number(x.fee), feeBearer: x.fee_bearer, vendorNet: Number(x.vendor_net), type: x.type, at: ms(x.created_at) }; });
      db.rates = db.rates || {};
      (window.VENDOR_CATS || []).forEach(function (c) { db.rates[c.name] = window.SAMPLE_COMMISSION_RATE || 10; });
      (ad[4].data || []).forEach(function (x) { db.rates[x.category] = Number(x.rate); });
      if (ad[5].data) { db.settings.feeBearer = ad[5].data.fee_bearer; db.settings.depositDefault = ad[5].data.deposit_default; }
    }
    TD.save();
    return true;
  }

  /* ---------- redraw the open panel after a change ---------- */
  var lastSig = '';
  function sig() { var d = D(); return JSON.stringify([d.enquiries.map(function (e) { return e.id + e.status; }), d.messages.length, d.messages.filter(function (m) { return m.read; }).length, d.quotes.map(function (q) { return q.id + q.status; }), d.bookings.map(function (b) { return b.id + b.status; })]); }
  function redraw(force) {
    var s = sig(), pc = LIVE.planChanged;
    if (!force && !pc && s === lastSig) return; lastSig = s;
    var a = document.activeElement;
    if (!force && a && (a.tagName === 'TEXTAREA' || a.tagName === 'INPUT' || a.tagName === 'SELECT') && (a.value || pc)) return;
    LIVE.planChanged = false;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  async function refresh(force) {
    try { await pull(); redraw(force); } catch (e) { console.warn('THEIDO live refresh failed', e); }
  }
  LIVE.refresh = refresh;

  /* ---------- couple planner: shared by the couple ---------- */
  var PCOLS = 'owner_id,data,rev,partner_id,partner_email,invite_expires';
  LIVE.plan = null;
  function setPlanInfo(row, p) {
    LIVE.plan = {
      exists: !!row, owner: row ? row.owner_id : p.id, rev: row ? row.rev : 0,
      role: row && row.partner_id === p.id ? 'partner' : 'owner',
      partnerJoined: !!(row && row.partner_id), partnerEmail: row ? row.partner_email || '' : '',
      inviteExpires: row && row.invite_expires ? ms(row.invite_expires) : null
    };
  }
  /* Each person picks whether they are the bride or the groom; it is kept per account */
  function applyRole(w) {
    if (!w || !LIVE.me) return;
    var r = w.roles && w.roles[LIVE.me.id];
    w.actingAs = r || (LIVE.plan && LIVE.plan.role === 'partner' ? 'Groom' : 'Bride');
  }
  async function loadPlanner(p) {
    var db = D();
    var pl = await sb.from('planners').select(PCOLS).or('owner_id.eq.' + p.id + ',partner_id.eq.' + p.id);
    if (pl.error) throw pl.error;
    var rows = pl.data || [];
    var row = rows.filter(function (x) { return x.partner_id === p.id; })[0] || rows.filter(function (x) { return x.owner_id === p.id; })[0] || null;
    setPlanInfo(row, p);
    var w = row && row.data, migrate = false;
    if (w && w.bride !== undefined) db.wedding = w;
    else if (LIVE.plan.role === 'owner' && db.wedding && db.wedding.setupDone && db.wedding.email === p.email && !db.wedding.liveOwner) migrate = true;   /* their own plan from this browser */
    else db.wedding = TD.blankWedding(p.full_name || '', '', p.email);
    db.wedding.liveOwner = LIVE.plan.owner;
    applyRole(db.wedding);
    LIVE.plannerLoaded = true;
    LIVE.plannerSig = migrate ? '' : JSON.stringify(db.wedding);
    if (migrate) setTimeout(pushPlanner, 0);
  }
  /* Every 15 seconds: did the partner save a newer version, join, or leave? */
  async function checkPlanner(p) {
    if (!LIVE.plan || !LIVE.plan.exists || saving) return;
    var r = await sb.from('planners').select('rev,partner_id,partner_email,invite_expires').eq('owner_id', LIVE.plan.owner).maybeSingle();
    if (r.error) return;
    if (!r.data) {   /* the partner was removed from this plan */
      LIVE.plannerLoaded = false; await loadPlanner(p);
      say('You are no longer sharing this wedding plan.'); LIVE.planChanged = true; return;
    }
    var info = { owner_id: LIVE.plan.owner, rev: LIVE.plan.rev, partner_id: r.data.partner_id, partner_email: r.data.partner_email, invite_expires: r.data.invite_expires };
    if (LIVE.plan.role === 'partner') info.partner_id = p.id;
    var was = LIVE.plan.partnerJoined;
    setPlanInfo(info, p);
    if (was !== LIVE.plan.partnerJoined) LIVE.planChanged = true;
    if (r.data.rev > LIVE.plan.rev && JSON.stringify(D().wedding) === LIVE.plannerSig && !planTimer) await reloadPlanner(p, false);
  }
  async function reloadPlanner(p, conflict) {
    var r = await sb.from('planners').select(PCOLS).eq('owner_id', LIVE.plan.owner).maybeSingle();
    if (r.error || !r.data) return;
    setPlanInfo(r.data, p);
    if (LIVE.plan.role !== 'partner' && r.data.partner_id === p.id) LIVE.plan.role = 'partner';
    var w = r.data.data; w.liveOwner = LIVE.plan.owner; applyRole(w);
    D().wedding = w; LIVE.plannerSig = JSON.stringify(w); origSave.call(TD);
    LIVE.planChanged = true;
    if (conflict) say('Your partner updated the plan at the same time. The latest version is now shown, so please check your last change.');
  }
  /* Invite link: couple-dashboard.html?join=... (kept through login and sign up) */
  async function joinFromLink(p) {
    var tok = null;
    try { tok = new URLSearchParams(location.search).get('join') || localStorage.getItem('theido_join'); } catch (e) {}
    if (!tok) return;
    try { localStorage.removeItem('theido_join'); } catch (e) {}
    if (/[?&]join=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
    var own = await sb.from('planners').select('owner_id,partner_id,data').or('owner_id.eq.' + p.id + ',partner_id.eq.' + p.id);
    var rows = own.data || [];
    if (rows.some(function (x) { return x.partner_id === p.id; })) { say('You are already sharing a wedding plan.'); return; }
    var mine = rows.filter(function (x) { return x.owner_id === p.id; })[0];
    if (mine && mine.data && mine.data.setupDone &&
        !window.confirm('You already started your own wedding plan in this account. If you join your partner\'s plan, you will work on their plan instead and yours will be hidden. Join their plan?')) return;
    var j = await sb.rpc('join_partner_plan', { p_token: tok });
    if (j.error) { setTimeout(function () { say(j.error.message); }, 600); return; }
    setTimeout(function () { say('You have joined your partner\'s wedding plan. You can now plan together.'); }, 600);
  }
  LIVE.invitePartner = async function (email) {
    var r = await sb.rpc('create_partner_invite', { p_email: email });
    if (r.error) throw new Error(r.error.message);
    await reloadPlanner(LIVE.me, false);
    return location.origin + '/couple-dashboard.html?join=' + r.data;
  };
  LIVE.endPartner = async function () {
    var r = await sb.rpc('end_partner_sharing');
    if (r.error) throw new Error(r.error.message);
    LIVE.plannerLoaded = false; await loadPlanner(LIVE.me); origSave.call(TD);
  };

  /* ---------- couple planner saving ---------- */
  var planTimer = null, saving = false;
  async function pushPlanner() {
    planTimer = null;
    if (!LIVE.on || LIVE.side !== 'customer' || !LIVE.plannerLoaded || !LIVE.plan) return;
    if (saving) { planTimer = setTimeout(pushPlanner, 800); return; }
    var w = D().wedding, s = JSON.stringify(w);
    if (!w || s === LIVE.plannerSig) return;
    saving = true;
    try {
      var r;
      if (!LIVE.plan.exists) r = await sb.from('planners').insert({ data: w }).select('rev').single();
      else r = await sb.from('planners').update({ data: w }).eq('owner_id', LIVE.plan.owner).eq('rev', LIVE.plan.rev).select('rev');
      if (r.error) { say('Your plan could not be saved. ' + r.error.message); return; }
      var row = Array.isArray(r.data) ? r.data[0] : r.data;
      if (!row) { await reloadPlanner(LIVE.me, true); if (window.dispatchEvent) window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
      LIVE.plan.exists = true; LIVE.plan.rev = row.rev; LIVE.plannerSig = s;
    } catch (e) { say('Your plan could not be saved. Please check your internet connection.'); }
    finally { saving = false; }
  }
  var origSave = TD.save;
  TD.save = function () {
    origSave.apply(TD, arguments);
    if (!LIVE.plannerLoaded) return;
    clearTimeout(planTimer); planTimer = setTimeout(pushPlanner, 1200);
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden) { clearTimeout(planTimer); pushPlanner(); } });

  function fail(prefix) { return function (r) { if (r && r.error) { say(prefix + ' ' + r.error.message); } refresh(true); }; }
  function isLiveEnq(id) { var e = TD.enq(id); return e && e.live ? e : null; }
  function liveQuote(qid) { var q = TD.quote(qid); return q && q.live ? q : null; }

  /* ---------- actions ---------- */
  TD.sendMessage = function (id, from, text, att) {
    var e = isLiveEnq(id); if (!e) return ORIG.sendMessage.apply(TD, arguments);
    if (att) say('File sharing is coming soon. Only your text was sent.');
    if (!text || text === '(attachment)') return { masked: false };
    var m = TD.isBooked(e) ? { text: text, masked: false } : TD.maskContacts(text);
    var msg = { id: 'tmp' + Date.now(), enqId: id, from: from, text: m.text, masked: m.masked, at: Date.now(), read: true };
    D().messages.push(msg);
    sb.from('messages').insert({ enquiry_id: e.dbId, text: text }).then(fail('Message not sent.'));
    return msg;
  };
  TD.markRead = function (id, viewer) {
    var e = isLiveEnq(id); if (!e) return ORIG.markRead.apply(TD, arguments);
    var ch = false;
    TD.msgs(id).forEach(function (m) { if (!m.read && m.from !== viewer && m.from !== 'system') { m.read = true; ch = true; } });
    if (viewer === 'vendor' && !e.vendorSeenAt) { e.vendorSeenAt = Date.now(); ch = true; }
    if (ch) sb.rpc('mark_messages_read', { p_enquiry_id: e.dbId }).then(function () {});
  };
  TD.sendQuote = function (enqId, q) {
    var e = isLiveEnq(enqId); if (!e) return ORIG.sendQuote.apply(TD, arguments);
    sb.rpc('send_quote', { p_enquiry_id: e.dbId, p_package: q.pkg, p_total: Number(q.total), p_deposit: Number(q.deposit || 0),
      p_description: q.desc || null, p_event_date: q.date || null, p_location: q.location || null, p_schedule: q.schedule || null,
      p_included: q.included || null, p_extras: q.extras || null, p_valid_until: q.validUntil || null, p_terms: q.terms || null })
      .then(fail('Quotation not sent.'));
    q.id = 'sending'; return q;
  };
  TD.viewQuote = function (qid) {
    var q = liveQuote(qid); if (!q) return ORIG.viewQuote.apply(TD, arguments);
    if (q.status === 'Sent') { q.status = 'Viewed'; sb.rpc('view_quote', { p_quote_id: q.dbId }).then(function () {}); }
  };
  TD.requestChange = function (qid, note) {
    var q = liveQuote(qid); if (!q) return ORIG.requestChange.apply(TD, arguments);
    q.status = 'Changes Requested';
    sb.rpc('request_quote_change', { p_quote_id: q.dbId, p_note: note }).then(fail('Change request not sent.'));
  };
  TD.declineQuote = function (qid, reason) {
    var q = liveQuote(qid); if (!q) return ORIG.declineQuote.apply(TD, arguments);
    q.status = 'Declined';
    sb.rpc('decline_quote', { p_quote_id: q.dbId, p_reason: reason || null }).then(fail('Could not decline.'));
  };
  TD.acceptQuote = function (qid) {
    var q = liveQuote(qid); if (!q) return ORIG.acceptQuote.apply(TD, arguments);
    sb.rpc('accept_quote', { p_quote_id: q.dbId }).then(function (r) {
      if (r.error) { say('Could not accept. ' + r.error.message); refresh(true); return; }
      if (!r.data) { say('This quotation has expired. Ask the vendor for a new one.'); refresh(true); return; }
      say('Quotation accepted. The vendor has been told.');
      refresh(true);
    });
    return { pending: true };
  };
  TD.completeService = function (bid) {
    var b = TD.booking(bid); if (!b || !b.live) return ORIG.completeService.apply(TD, arguments);
    sb.rpc('complete_service', { p_booking_id: b.id }).then(fail('Could not update.'));
  };
  TD.cancelBooking = function (bid, by, reason) {
    var b = TD.booking(bid); if (!b || !b.live) return ORIG.cancelBooking.apply(TD, arguments);
    sb.rpc('cancel_booking', { p_booking_id: b.id, p_reason: reason }).then(fail('Could not cancel.'));
  };

  /* ---------- admin actions ---------- */
  var ORIG_REFUND = TD.processRefund;
  TD.processRefund = function (rid, ok) {
    var rf = D().refunds.filter(function (x) { return x.id === rid; })[0];
    if (!rf || !rf.live) return ORIG_REFUND.apply(TD, arguments);
    rf.status = ok ? 'Refunded' : 'Rejected';
    sb.rpc('process_refund', { p_refund_id: rf.dbId, p_approve: !!ok }).then(fail('Refund not processed.'));
  };
  LIVE.resolveDispute = function (d, text) {
    return sb.rpc('resolve_dispute', { p_dispute_id: d.dbId, p_resolution: text || 'Resolved' }).then(fail('Dispute not saved.'));
  };
  LIVE.markPayoutPaid = function (p) {
    return sb.rpc('mark_payout_paid', { p_payout_id: p.dbId }).then(fail('Payout not updated.'));
  };
  LIVE.saveRates = function (rates) {
    var rows = Object.keys(rates).map(function (k) { return { category: k, rate: rates[k], updated_at: new Date().toISOString() }; });
    return sb.from('commission_rates').upsert(rows).then(fail('Rates not saved.'));
  };
  LIVE.saveSettings = function (o) {
    return sb.from('platform_settings').update({ fee_bearer: o.feeBearer, deposit_default: o.depositDefault, updated_at: new Date().toISOString() }).eq('id', 1).then(fail('Settings not saved.'));
  };

  /* New enquiry from a vendor profile. Returns the reference, for example ENQ-1001 */
  LIVE.createEnquiry = async function (vendorId, d) {
    var r = await sb.from('enquiries').insert({
      vendor_id: vendorId, customer_name: d.name, service: d.service, event_date: d.date || null,
      location: d.location || null, budget: d.budget ? Number(d.budget) : null, guests: d.guests ? Number(d.guests) : null
    }).select('id, ref').single();
    if (r.error) throw r.error;
    var m = await sb.from('messages').insert({ enquiry_id: r.data.id, text: d.message });
    if (m.error) throw m.error;
    if (d.phone && LIVE.me && !LIVE.me.phone) sb.from('profiles').update({ phone: d.phone }).eq('id', LIVE.me.id).then(function () {});
    return r.data.ref;
  };

  /* ---------- start ---------- */
  var page = document.body.getAttribute('data-page');
  var dash = page === 'couple' || page === 'vendorDash' || page === 'admin';
  var first = pull().then(function (on) {
    lastSig = sig();
    if (on && page === 'vendorDash') {
      /* A vendor account without a business goes to the registration form, never to the sample business */
      if (!LIVE.vendor) { location.replace('vendor-registration.html'); return; }
      var sw = document.getElementById('v-switch'); if (sw) (sw.closest('label') || sw).style.display = 'none';
      var st = { pending: 'Your listing is waiting for review by the THEIDO team.', approved: 'Your listing is live.', rejected: 'Your listing was not approved. Please contact THEIDO.' }[LIVE.vendor.status] || '';
      var bar = document.querySelector('.demo-bar'); if (bar) bar.firstChild.textContent = st + ' Online payment and WhatsApp alerts are coming soon. ';
      /* Business Profile panel: edit on the registration form, which saves to the database */
      var pf = document.getElementById('profile-form');
      if (pf) {
        pf.style.display = 'none';
        var box = document.createElement('div'); box.className = 'form-card'; box.style.cssText = 'margin-top:1.2rem;max-width:760px';
        var v = LIVE.vendor, e = window.THEIDO ? THEIDO.esc : function (x) { return x; };
        box.innerHTML = (v.cover_url ? '<div style="height:140px;border-radius:12px;background:url(&quot;' + e(v.cover_url) + '&quot;) center/cover;margin-bottom:1rem"></div>' : '') +
          '<h3>' + e(v.name) + '</h3><p class="hint" style="margin:.2rem 0 1rem">' + e(v.category) + ' &middot; Status: <b>' + e(v.status) + '</b>' + (v.plan === 'trial' ? ' &middot; Free trial until ' + e(v.trial_end) : '') + '</p>' +
          '<p style="white-space:pre-wrap;margin-bottom:1.2rem">' + e(v.description || '') + '</p>' +
          (v.status === 'rejected' ? '<p class="hint">Please contact THEIDO to update a listing that was not approved.</p>' : '<a class="btn btn-primary" href="vendor-registration.html">Edit Business Details</a>') +
          ' <a class="btn" href="vendor-profile.html?id=' + encodeURIComponent(v.id) + '" target="_blank" rel="noopener">View Public Profile</a>';
        pf.parentNode.insertBefore(box, pf);
      }
    }
    if (on && dash) setInterval(function () { if (!document.hidden) refresh(false); }, 15000);
  }).catch(function (e) { console.warn('THEIDO live load failed', e); });
  (window.THEIDO_waits = window.THEIDO_waits || []).push(Promise.race([first, new Promise(function (r) { setTimeout(r, 6000); })]));
})();
