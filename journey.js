/* THEIDO – Customer dashboard + My Wedding Journey (personal wedding planner).
   Data is private to the demo couple and stored in this browser only (prototype).
   Depends on data.js, store.js, script.js and market.js. */
(function () {
  'use strict';
  const H = window.THEIDO, { $, $$, esc, toast, modal, closeModal, ago } = H;
  const M = () => window.MK;
  const D = () => TD.db(), W = () => D().wedding;
  const money = (n) => 'RM' + Number(n || 0).toLocaleString('en-MY', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const dshort = (iso) => iso ? new Date(iso + 'T00:00:00').toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
  const today = () => TD.isoDay(TD.now());
  const daysTo = (iso) => Math.round((new Date(iso + 'T00:00:00') - new Date(today() + 'T00:00:00')) / 864e5);
  const ACTIVE_BK = ['Booking Confirmed', 'Service Completed', 'Refund Pending'];

  /* ---------- core helpers ---------- */
  /* Name used in greetings: the preferred name, or the first word of the full name */
  const nick = (full, pref) => (pref || '').trim() || String(full || '').trim().split(/\s+/)[0] || '';
  /* Open a private receipt with a short-lived link */
  document.addEventListener('click', async (ev) => {
    const a = ev.target.closest && ev.target.closest('[data-receipt]'); if (!a || !window.sb) return;
    ev.preventDefault();
    const win = window.open('', '_blank');
    const r = await sb.storage.from('receipts').createSignedUrl(a.getAttribute('data-receipt'), 300);
    if (r.error || !r.data) { if (win) win.close(); toast('Could not open the receipt.'); return; }
    if (win) win.location = r.data.signedUrl; else location.href = r.data.signedUrl;
  });
  function livePlan() { const L = window.THEIDO_live; return L && L.on && L.side === 'customer' && L.plan ? L.plan : null; }
  function who() { const w = W(); return w.actingAs === 'Groom' ? (w.groom || 'Groom') : (w.bride || 'Bride'); }
  function log(what) { W().activity.unshift({ at: TD.now(), who: who(), what: what }); if (W().activity.length > 80) W().activity.length = 80; }
  function commit(what) { if (what) log(what); TD.save(); }
  function events() { return W().events.slice().sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1); }
  function mainEvent() { return events().filter((e) => e.date)[0] || events()[0] || null; }
  function myEnq() { return D().enquiries.filter((e) => e.customerId === D().me.id).sort((a, b) => b.createdAt - a.createdAt); }
  function myBookings() { return D().bookings.filter((b) => b.customerId === D().me.id); }

  /* Booking sync: confirmed bookings become budget rows automatically. Enquiries and
     unaccepted quotations are never counted. Each booking appears once (keyed by ref). */
  function bookingRows() {
    return myBookings().filter((b) => b.ref && ACTIVE_BK.indexOf(b.status) > -1).map((b) => {
      const v = TD.vendor(b.vendorId), paid = TD.paidTotal(b);
      return { id: 'BK:' + b.ref, cat: VENDOR_TO_BUDGET[v.cat] || 'Miscellaneous', name: b.pkg, vendor: v.name, est: b.total, actual: b.total, paid: paid, due: TD.outstanding(b) > 0 && b.date ? TD.addDaysIso(b.date, -30) : '', notes: 'Booking ' + b.ref + (b.status === 'Refund Pending' ? ' (refund pending)' : ''), source: 'booking', ref: b.ref, bookingId: b.id, enqId: b.enqId, eventId: '' };
    });
  }
  function syncBookings() {
    const w = W(); w.synced = w.synced || [];
    bookingRows().forEach((r) => {
      if (w.synced.indexOf(r.ref) > -1) return;
      w.synced.push(r.ref);
      const est = w.expenses.filter((x) => x.cat === r.cat && x.source === 'manual' && !x.actual && !x.replacedBy)[0];
      if (est) est.replacedBy = r.ref;
      w.activity.unshift({ at: TD.now(), who: 'System', what: 'synced booking ' + r.ref + ' with ' + r.vendor + (est ? ' and replaced the estimate "' + est.name + '"' : '') });
      const t = w.tasks.filter((x) => x.status !== 'Completed' && new RegExp('find ' + ({ Photography: 'photographer', Catering: 'caterer', Venue: 'venue', Decoration: 'decorator', Videography: 'videographer', Makeup: 'makeup', Miscellaneous: 'wedding planner', 'Entertainment and emcee': 'emcee', 'Wedding attire': 'bridal' }[r.cat] || '#none#'), 'i').test(x.name))[0];
      if (t) { t.status = 'Completed'; t.notes = (t.notes ? t.notes + ' ' : '') + 'Booked ' + r.vendor + ' (' + r.ref + ').'; }
    });
    TD.save();
  }
  function allRows() { return W().expenses.concat(bookingRows()); }
  function totals() {
    const rows = allRows().filter((r) => !r.replacedBy), sum = (f) => rows.reduce((s, r) => s + (+r[f] || 0), 0);
    const est = sum('est'), actual = sum('actual'), paid = sum('paid'), w = W();
    const projected = rows.reduce((s, r) => s + Math.max(+r.est || 0, +r.actual || 0), 0);
    const byCat = {}; w.cats.forEach((c) => { byCat[c.name] = { alloc: +c.alloc || 0, est: 0, actual: 0, paid: 0, proj: 0 }; });
    rows.forEach((r) => { const c = byCat[r.cat] || (byCat[r.cat] = { alloc: 0, est: 0, actual: 0, paid: 0, proj: 0 }); c.est += +r.est || 0; c.actual += +r.actual || 0; c.paid += +r.paid || 0; c.proj += Math.max(+r.est || 0, +r.actual || 0); });
    const pendingQuotes = D().quotes.filter((q) => q.customerId === D().me.id && ['Sent', 'Viewed', 'Changes Requested'].indexOf(q.status) > -1).reduce((s, q) => s + q.total, 0);
    return { total: +w.total || 0, alloc: w.cats.reduce((s, c) => s + (+c.alloc || 0), 0), est: est, actual: actual, paid: paid, outstanding: actual - paid, available: (+w.total || 0) - actual, projectedLeft: (+w.total || 0) - projected, byCat: byCat, over: Object.keys(byCat).filter((k) => byCat[k].alloc && byCat[k].proj > byCat[k].alloc), pendingQuotes: pendingQuotes };
  }
  function progress() { const t = W().tasks, d = t.filter((x) => x.status === 'Completed').length; return { done: d, total: t.length, pct: t.length ? Math.round(d / t.length * 100) : 0 }; }
  function stageInfo() {
    return JOURNEY_STAGES.map((name, i) => { const ts = W().tasks.filter((t) => t.stage === i), d = ts.filter((t) => t.status === 'Completed').length; return { i: i, name: name, total: ts.length, done: d, pct: ts.length ? Math.round(d / ts.length * 100) : 0 }; });
  }
  function currentStage() { const s = stageInfo(); return (s.filter((x) => x.total && x.done < x.total)[0] || s[s.length - 1]); }
  function overdue() { return W().tasks.filter((t) => t.status !== 'Completed' && t.due && t.due < today()); }
  function upcomingTasks(n) { return W().tasks.filter((t) => t.status !== 'Completed' && t.due && t.due >= today()).sort((a, b) => a.due < b.due ? -1 : 1).slice(0, n || 5); }
  function upcomingPayments() { return allRows().filter((r) => !r.replacedBy && r.due && r.due >= today() && (+r.actual || +r.est) - (+r.paid || 0) > 0).sort((a, b) => a.due < b.due ? -1 : 1); }
  function calItems() {
    const w = W(), out = [];
    w.calendar.forEach((c) => out.push({ date: c.date, title: c.title, kind: c.type, time: c.time, id: c.id, editable: true }));
    w.events.forEach((e) => e.date && out.push({ date: e.date, title: e.name, kind: 'Wedding event' }));
    w.tasks.forEach((t) => t.due && t.status !== 'Completed' && out.push({ date: t.due, title: t.name, kind: 'Checklist deadline', task: t.id }));
    upcomingPayments().forEach((r) => out.push({ date: r.due, title: 'Payment due: ' + r.name, kind: 'Payment due' }));
    return out;
  }
  function pct(a, b) { return b ? Math.min(100, Math.round(a / b * 100)) : 0; }
  function ring(p, label) { return `<div class="ring" style="--p:${p}" role="img" aria-label="${p}% ${esc(label)}"><b>${p}%</b><span>${esc(label)}</span></div>`; }

  /* Reminders for the couple (website + email; WhatsApp for couples is a future option) */
  function coupleReminders() {
    const w = W(), pr = w.notifPrefs, k = w.remKeys = w.remKeys || {}, aud = 'customer:' + D().me.id, day = today();
    if (!w.setupDone) return;
    const once = (key, fn) => { if (!k[key]) { k[key] = day; fn(); } };
    if (pr.tasks) {
      overdue().slice(0, 5).forEach((t) => once('od:' + t.id, () => TD.notify(aud, 'Checklist reminder', 'Overdue: ' + t.name, 'Was due ' + dshort(t.due), 'couple-dashboard.html#p-check')));
      W().tasks.filter((t) => t.status !== 'Completed' && t.due && daysTo(t.due) >= 0 && daysTo(t.due) <= 7).forEach((t) => once('due:' + t.id, () => TD.notify(aud, 'Checklist reminder', 'Due soon: ' + t.name, 'Due ' + dshort(t.due), 'couple-dashboard.html#p-check')));
    }
    if (pr.payments) upcomingPayments().filter((r) => daysTo(r.due) <= 14).forEach((r) => once('pay:' + r.id + r.due, () => TD.notify(aud, 'Payment reminder', 'Payment due soon: ' + r.name, 'Due ' + dshort(r.due), 'couple-dashboard.html#p-budget')));
    w.calendar.filter((c) => daysTo(c.date) >= 0 && daysTo(c.date) <= 3).forEach((c) => once('cal:' + c.id, () => TD.notify(aud, 'Appointment reminder', c.title, dshort(c.date) + (c.time ? ' at ' + c.time : ''), 'couple-dashboard.html#p-cal')));
    if (pr.rsvp && w.rsvpDeadline && daysTo(w.rsvpDeadline) >= 0 && daysTo(w.rsvpDeadline) <= 14) once('rsvp', () => TD.notify(aud, 'RSVP reminder', 'RSVP deadline in ' + daysTo(w.rsvpDeadline) + ' days', 'Follow up with pending guests.', 'couple-dashboard.html#p-guest'));
    TD.save();
  }

  /* =====================================================================
     PAGE
     ===================================================================== */
  H.pages.couple = function () {
    const s = D().session; if (s.role !== 'couple') { s.role = 'couple'; TD.save(); }
    syncBookings();
    if (W().setupDone && !W().rsvpSyncedAt) syncRsvps();
    coupleReminders();
    let vbTab = 'enq', chk = { cat: '', status: '', who: '', sort: 'due' }, cal = { y: new Date(TD.now()).getFullYear(), m: new Date(TD.now()).getMonth() }, gFilter = '', stageSel = null;

    function acting() {
      const w = W(), L = livePlan();
      if (L) {
        const shared = L.partnerJoined || L.role === 'partner';
        $('#acting').innerHTML = `You are <select id="act-sel" aria-label="You are"><option value="Bride">the bride, ${esc(w.brideShort || w.bride || 'Bride')}</option><option value="Groom">the groom, ${esc(w.groomShort || w.groom || 'Groom')}</option></select>${shared ? ' <span class="sample-note">planning together</span>' : ''}`;
        $('#act-sel').value = w.actingAs;
        $('#act-sel').onchange = (e) => { w.roles = w.roles || {}; w.roles[THEIDO_live.me.id] = e.target.value; w.actingAs = e.target.value; TD.save(); toast('Saved. Your changes are recorded as ' + who() + '.'); };
        return;
      }
      $('#acting').innerHTML = `Working as <select id="act-sel" aria-label="Acting as"><option value="Bride">${esc(w.bride || 'Bride')}</option><option value="Groom">${esc(w.groom || 'Groom')}</option></select> <span class="sample-note">demo of partner collaboration</span>`;
      $('#act-sel').value = w.actingAs; $('#act-sel').onchange = (e) => { w.actingAs = e.target.value; TD.save(); toast('Now working as ' + who() + '. Changes are recorded in the activity history.'); };
    }
    function needSetup(root) { if (W().setupDone) return false; root.innerHTML = `<div class="box center" style="padding:2.5rem"><h2 style="font-size:2rem">Let's set up your wedding</h2><p style="margin:.6rem auto 1.4rem;max-width:460px">Answer a few questions and we will prepare your checklist, budget and timeline.</p><a class="btn btn-primary" href="#p-journey">Start Setup</a></div>`; return true; }

    const R = {
      _badges() {
        M().badge('p-msg', myEnq().reduce((a, e) => a + TD.unread(e.id, 'customer'), 0));
        M().badge('p-notif', TD.notifsFor('customer:' + D().me.id).filter((n) => !n.read).length);
        M().badge('p-check', W().setupDone ? overdue().length : 0);
        M().badge('p-vb', myBookings().filter((b) => b.status === 'Awaiting Payment').length + D().quotes.filter((q) => q.customerId === D().me.id && q.status === 'Sent').length);
      },

      /* ---------------- Overview ---------------- */
      'p-over'() {
        const w = W(), root = $('#po-root'); acting();
        $('#po-title').textContent = w.setupDone ? `Welcome, ${nick(w.bride, w.brideShort)} & ${nick(w.groom, w.groomShort)}` : 'Welcome to THEIDO';
        if (needSetup(root)) return;
        const me = mainEvent(), t = totals(), p = progress(), st = currentStage(), od = overdue(), up = upcomingTasks(5), pays = upcomingPayments().slice(0, 4);
        const appts = W().calendar.filter((c) => c.date >= today()).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 4);
        const dd = me && me.date ? daysTo(me.date) : null, gs = guestStats();
        const enqOpen = myEnq().filter((e) => ['Cancelled', 'Refunded', 'Booking Confirmed', 'Service Completed'].indexOf(e.status) < 0).length;
        root.innerHTML = `
        <div class="ov-hero">
          <div><span class="eyebrow">${esc(me ? me.type : '')} &middot; ${esc(me ? me.location : '')}</span><h2>${esc(w.bride)} <i>&amp;</i> ${esc(w.groom)}</h2>
            <p>${events().map((e) => `${esc(e.name)}: <b>${dshort(e.date)}</b>`).join(' &middot; ')}</p></div>
          <div class="countdown">${dd == null ? '<b>–</b><span>Set a date</span>' : dd >= 0 ? `<b>${dd}</b><span>days to go</span>` : '<b>&#10084;</b><span>Married!</span>'}</div>
        </div>
        <div class="stats">
          <div class="stat"><b>${money(t.total)}</b><span>Total budget</span></div>
          <div class="stat"><b>${money(t.est)}</b><span>Estimated expenses</span></div>
          <div class="stat"><b>${money(t.actual)}</b><span>Actual (committed)</span></div>
          <div class="stat ${t.available < 0 ? 'neg' : ''}"><b>${money(t.available)}</b><span>Remaining budget</span></div>
        </div>
        ${t.over.length ? `<div class="alert warn-alert">Over budget in: <b>${t.over.map(esc).join(', ')}</b>. <a href="#p-budget">Review budget</a></div>` : ''}
        <div class="ov-grid">
          <div class="box ov-prog">${ring(p.pct, 'prepared')}<div><h3>Current stage: ${esc(st.name)}</h3><p>${p.done} of ${p.total} checklist tasks completed.</p>
            <div class="mini-stages">${stageInfo().map((x) => `<span class="${x.pct === 100 ? 'done' : x.i === st.i ? 'cur' : ''}" title="${esc(x.name)}: ${x.pct}%"></span>`).join('')}</div><a class="more" href="#p-journey">View timeline</a></div></div>
          <div class="box"><h3>Overdue tasks <span class="pill ${od.length ? 'no' : 'ok'}">${od.length}</span></h3>${od.length ? `<ul class="tlist">${od.slice(0, 4).map((x) => `<li><b>${esc(x.name)}</b><small class="due-late">was due ${dshort(x.due)}</small></li>`).join('')}</ul>` : '<p class="meta">Nothing overdue. Well done!</p>'}<a class="more" href="#p-check">Open checklist</a></div>
          <div class="box"><h3>Upcoming tasks</h3><ul class="tlist">${up.map((x) => `<li><b>${esc(x.name)}</b><small>${dshort(x.due)} · ${esc(x.assignee)}</small></li>`).join('') || '<li class="meta">No upcoming deadlines.</li>'}</ul></div>
          <div class="box"><h3>Upcoming appointments</h3><ul class="tlist">${appts.map((c) => `<li><b>${esc(c.title)}</b><small>${dshort(c.date)}${c.time ? ' · ' + esc(c.time) : ''}</small></li>`).join('') || '<li class="meta">None scheduled.</li>'}</ul><a class="more" href="#p-cal">Open calendar</a></div>
          <div class="box"><h3>Upcoming payments</h3><ul class="tlist">${pays.map((r) => `<li><b>${esc(r.name)}</b><small>${money((+r.actual || +r.est) - (+r.paid || 0))} due ${dshort(r.due)}</small></li>`).join('') || '<li class="meta">No payments due.</li>'}</ul><a class="more" href="#p-budget">Budget tracker</a></div>
          <div class="box"><h3>Vendors &amp; guests</h3><ul class="vg-list"><li><b>${myBookings().filter((b) => b.ref && ACTIVE_BK.indexOf(b.status) > -1).length}</b> vendors booked through THEIDO</li><li><b>${enqOpen}</b> open enquiries</li><li><b>${gs.attending}</b> guests attending, <b>${gs.pending}</b> pending</li><li><b>248</b> invitation views</li></ul><div class="btn-row"><a class="btn btn-sm" href="vendors.html">Find Vendors</a><a class="btn btn-sm" href="#p-guest">Guest List</a></div></div>
        </div>
        <div class="box"><h3>Recent activity</h3><ul class="activity">${W().activity.slice(0, 6).map((a) => `<li><b>${esc(a.who)}</b> ${esc(a.what)} <small>${ago(a.at)}</small></li>`).join('')}</ul></div>`;
      },

      /* ---------------- My Wedding Journey ---------------- */
      'p-journey'() {
        const root = $('#pj-root'); acting();
        if (!W().setupDone) { wizard(root); return; }
        const st = stageInfo(), cur = currentStage(), sel = stageSel == null ? cur.i : stageSel, ts = W().tasks.filter((t) => t.stage === sel), w = W();
        const evAlloc = w.events.reduce((s, e) => s + (+e.budget || 0), 0);
        root.innerHTML = `
          <div class="box"><h3>Preparation timeline</h3><p class="hint">Progress is based on your completed checklist tasks, not just the calendar.</p>
            <ol class="timeline">${st.map((x) => `<li class="${x.pct === 100 ? 'done' : ''}${x.i === cur.i ? ' cur' : ''}${x.i === sel ? ' sel' : ''}"><button type="button" data-stage="${x.i}"><span class="tl-dot">${x.pct === 100 ? '&#10003;' : x.i + 1}</span><b>${esc(x.name)}</b><small>${x.total ? x.done + '/' + x.total + ' tasks' : 'No tasks'}</small><span class="bar"><i style="width:${x.pct}%"></i></span></button></li>`).join('')}</ol></div>
          <div class="box"><div class="toolbar" style="margin-bottom:.8rem"><h3 style="margin:0">${esc(JOURNEY_STAGES[sel])}${sel === cur.i ? ' <span class="pill new">Current stage</span>' : ''}</h3><a class="btn btn-sm" href="#p-check">Open full checklist</a></div>
            ${ts.length ? `<ul class="task-mini">${ts.map((t) => `<li class="${t.status === 'Completed' ? 'done' : ''}"><label><input type="checkbox" data-tdone="${t.id}"${t.status === 'Completed' ? ' checked' : ''}> ${esc(t.name)}</label><small class="${t.status !== 'Completed' && t.due < today() ? 'due-late' : ''}">${dshort(t.due)} · ${esc(t.assignee)}</small></li>`).join('')}</ul>` : '<p class="meta">No tasks in this stage. Add tasks from the checklist.</p>'}</div>
          <div class="box"><div class="toolbar" style="margin-bottom:.8rem"><h3 style="margin:0">Wedding events</h3><button class="btn btn-sm btn-primary" id="ev-add">+ Add Event</button></div>
            <div class="tbl-wrap"><table><thead><tr><th>Event</th><th>Type</th><th>Date</th><th>Location</th><th>Guests</th><th>Budget allocation</th><th></th></tr></thead><tbody>${events().map((e) => `<tr><td><b>${esc(e.name)}</b></td><td>${esc(e.type)}</td><td>${dshort(e.date)}</td><td>${esc(e.location)}<br><small class="meta">${esc(e.district)}${e.district ? ', ' : ''}${esc(e.state)}</small></td><td>${esc(e.guests)}</td><td>${money(e.budget)}</td><td><button class="btn btn-sm" data-ev="${e.id}">Edit</button></td></tr>`).join('')}</tbody></table></div>
            <p class="hint" style="margin-top:.6rem">Allocated to events: ${money(evAlloc)} of ${money(w.total)} total budget.${evAlloc > w.total ? ' <b style="color:#8a3a31">More than your total budget.</b>' : ''}</p></div>
          <div class="box"><h3>Activity history</h3><p class="hint" style="margin-bottom:.6rem">Both partners see the same workspace. Every change is recorded here.</p><ul class="activity">${w.activity.slice(0, 15).map((a) => `<li><b>${esc(a.who)}</b> ${esc(a.what)} <small>${ago(a.at)}</small></li>`).join('')}</ul></div>`;
        $$('[data-stage]', root).forEach((b) => b.addEventListener('click', () => { stageSel = +b.getAttribute('data-stage'); R['p-journey'](); }));
        $$('[data-tdone]', root).forEach((c) => c.addEventListener('change', () => { setTaskStatus(c.getAttribute('data-tdone'), c.checked ? 'Completed' : 'Not Started'); R['p-journey'](); }));
        $('#ev-add').onclick = () => eventForm(null, () => R['p-journey']());
        $$('[data-ev]', root).forEach((b) => b.addEventListener('click', () => eventForm(b.getAttribute('data-ev'), () => R['p-journey']())));
      },

      /* ---------------- Checklist ---------------- */
      'p-check'() {
        const root = $('#pc-root'); if (needSetup(root)) return;
        const w = W(), p = progress();
        let list = w.tasks.filter((t) => (!chk.cat || t.cat === chk.cat) && (!chk.status || t.status === chk.status) && (!chk.who || t.assignee === chk.who));
        list.sort(chk.sort === 'due' ? (a, b) => (a.due || '9') < (b.due || '9') ? -1 : 1 : chk.sort === 'priority' ? (a, b) => ['High', 'Medium', 'Low'].indexOf(a.priority) - ['High', 'Medium', 'Low'].indexOf(b.priority) : (a, b) => w.checklistCats.indexOf(a.cat) - w.checklistCats.indexOf(b.cat));
        root.innerHTML = `<div class="box ov-prog">${ring(p.pct, 'complete')}<div><h3>${p.done} of ${p.total} tasks completed</h3><p>${overdue().length} overdue · ${w.tasks.filter((t) => t.status === 'In Progress').length} in progress · ${w.tasks.filter((t) => t.status === 'On Hold').length} on hold</p><div class="bar" style="margin-top:.6rem"><i style="width:${p.pct}%"></i></div></div></div>
          <div class="filters chk-filters">
            <div><label for="cf-cat">Category</label><select id="cf-cat"><option value="">All categories</option>${w.checklistCats.map((c) => `<option${c === chk.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
            <div><label for="cf-st">Status</label><select id="cf-st"><option value="">All statuses</option>${['Not Started', 'In Progress', 'Completed', 'On Hold'].map((c) => `<option${c === chk.status ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
            <div><label for="cf-who">Assigned to</label><select id="cf-who"><option value="">Everyone</option>${['Bride', 'Groom', 'Both'].map((c) => `<option${c === chk.who ? ' selected' : ''}>${c}</option>`).join('')}</select></div>
            <div><label for="cf-sort">Sort by</label><select id="cf-sort"><option value="due">Deadline</option><option value="priority">Priority</option><option value="cat">Category</option></select></div>
          </div>
          <div class="toolbar"><strong>${list.length} task${list.length === 1 ? '' : 's'}</strong><div class="btn-row"><button class="btn btn-sm" id="cat-manage">Manage categories</button><button class="btn btn-sm btn-primary" id="task-add">+ Add Task</button></div></div>
          <div class="tasks">${list.map(taskCard).join('') || '<div class="empty">No tasks match these filters.</div>'}</div>
          <p class="hint" style="margin-top:1rem">Nikah tasks are general guidance only, not legal advice. Official marriage requirements depend on your state religious authority, so please check with them directly.</p>`;
        $('#cf-sort').value = chk.sort;
        [['cf-cat', 'cat'], ['cf-st', 'status'], ['cf-who', 'who'], ['cf-sort', 'sort']].forEach((x) => $('#' + x[0]).addEventListener('change', (e) => { chk[x[1]] = e.target.value; R['p-check'](); }));
        $('#task-add').onclick = () => taskForm(null, () => R['p-check']());
        $('#cat-manage').onclick = () => catManager(() => R['p-check']());
        root.onclick = (e) => {
          const a = e.target.closest('[data-tact]'); if (!a) return;
          const id = a.getAttribute('data-id'), t = w.tasks.filter((x) => x.id === id)[0], act = a.getAttribute('data-tact');
          if (act === 'edit') taskForm(id, () => R['p-check']());
          if (act === 'dup') { const c = JSON.parse(JSON.stringify(t)); c.id = 'T' + TD.uid('').slice(1); c.name += ' (copy)'; c.status = 'Not Started'; w.tasks.splice(w.tasks.indexOf(t) + 1, 0, c); commit('duplicated task "' + t.name + '"'); R['p-check'](); }
          if (act === 'del') { modal(`<h3>Delete task?</h3><p style="margin:.5rem 0 1rem">"${esc(t.name)}" will be removed.</p><div class="btn-row"><button class="btn" id="td-yes">Delete</button><button class="btn" id="td-no">Cancel</button></div>`); $('#td-no').onclick = closeModal; $('#td-yes').onclick = () => { w.tasks.splice(w.tasks.indexOf(t), 1); commit('deleted task "' + t.name + '"'); closeModal(); R['p-check'](); }; }
        };
        root.onchange = (e) => {
          const c = e.target.closest('[data-tcheck]'), s = e.target.closest('[data-tstatus]');
          if (c) { setTaskStatus(c.getAttribute('data-tcheck'), c.checked ? 'Completed' : 'Not Started'); R['p-check'](); }
          if (s) { setTaskStatus(s.getAttribute('data-tstatus'), s.value); R['p-check'](); }
        };
      },

      /* ---------------- Budget ---------------- */
      'p-budget'() {
        const root = $('#pb-root'); if (needSetup(root)) return;
        syncBookings();
        const w = W(), t = totals(), rows = allRows();
        const maxV = Math.max.apply(null, Object.keys(t.byCat).map((k) => Math.max(t.byCat[k].alloc, t.byCat[k].est, t.byCat[k].actual)).concat([1]));
        root.innerHTML = `
          <div class="stats">
            <div class="stat"><b>${money(t.total)}</b><span>Total budget</span></div>
            <div class="stat"><b>${money(t.alloc)}</b><span>Allocated to categories</span></div>
            <div class="stat"><b>${money(t.est)}</b><span>Estimated expenses</span></div>
            <div class="stat"><b>${money(t.actual)}</b><span>Actual / committed</span></div>
            <div class="stat"><b>${money(t.paid)}</b><span>Paid</span></div>
            <div class="stat"><b>${money(t.outstanding)}</b><span>Outstanding payments</span></div>
            <div class="stat ${t.available < 0 ? 'neg' : ''}"><b>${money(t.available)}</b><span>Still available</span></div>
          </div>
          ${t.available < 0 ? `<div class="alert warn-alert">You have committed ${money(-t.available)} more than your total budget.</div>` : ''}
          ${t.over.length ? `<div class="alert warn-alert">Over budget in <b>${t.over.map(esc).join(', ')}</b> (estimate or actual is above the allocation).</div>` : ''}
          <div class="box"><h3>Where the money stands</h3>
            <div class="money-bar" role="img" aria-label="Paid ${money(t.paid)}, committed but unpaid ${money(t.outstanding)}, still available ${money(Math.max(0, t.available))}"><i class="paid" style="width:${pct(t.paid, Math.max(t.total, t.actual))}%"></i><i class="committed" style="width:${pct(t.outstanding, Math.max(t.total, t.actual))}%"></i></div>
            <div class="legend"><span class="lg paid"></span>Paid ${money(t.paid)} <span class="lg committed"></span>Committed, not yet paid ${money(t.outstanding)} <span class="lg"></span>Available ${money(Math.max(0, t.available))}</div>
            <p class="hint" style="margin-top:.6rem">Projected remaining after all estimates: <b>${money(t.projectedLeft)}</b>. ${t.pendingQuotes ? `Quotations awaiting your decision (${money(t.pendingQuotes)}) are <b>not</b> counted until you book.` : ''}</p></div>
          <div class="box"><div class="toolbar" style="margin-bottom:.6rem"><h3 style="margin:0">Estimated vs actual by category</h3><div class="legend" style="margin:0"><span class="lg est"></span>Estimated <span class="lg act"></span>Actual <span class="lg alloc"></span>Allocation</div></div>
            <p class="hint" style="margin:-.2rem 0 .9rem">The allocation for each category is a suggested split of your total budget, made by THEIDO when you created your plan. It is not a vendor price. Change it any time in <b>Edit Budget &amp; Categories</b>.</p>
            <div class="cat-chart">${Object.keys(t.byCat).filter((k) => t.byCat[k].alloc || t.byCat[k].est || t.byCat[k].actual).map((k) => { const c = t.byCat[k], over = t.over.indexOf(k) > -1;
              return `<div class="cc-row${over ? ' over' : ''}"><span class="cc-name">${esc(k)}${over ? ' <span class="pill no">Over</span>' : ''}</span><div class="cc-bars"><i class="est" style="width:${c.est / maxV * 100}%"></i><i class="act" style="width:${c.actual / maxV * 100}%"></i>${c.alloc ? `<em class="alloc" style="left:${Math.min(100, c.alloc / maxV * 100)}%"></em>` : ''}</div><span class="cc-v">${money(c.actual || c.est)} <small class="meta">of ${money(c.alloc)}</small></span></div>`; }).join('')}</div></div>
          <div class="box"><div class="toolbar" style="margin-bottom:.8rem"><h3 style="margin:0">Expenses</h3><div class="btn-row"><button class="btn btn-sm" id="bc-edit">Edit budget &amp; categories</button><button class="btn btn-sm" id="bx-out">+ Booking made outside THEIDO</button><button class="btn btn-sm btn-primary" id="bx-add">+ Add Expense</button></div></div>
            <div class="tbl-wrap"><table class="exp"><thead><tr><th>Item</th><th>Category</th><th>Estimated</th><th>Actual</th><th>Paid</th><th>Outstanding</th><th>Due</th><th></th></tr></thead><tbody>
            ${rows.sort((a, b) => w.cats.map((c) => c.name).indexOf(a.cat) - w.cats.map((c) => c.name).indexOf(b.cat)).map((r) => `<tr class="${r.replacedBy ? 'replaced' : ''}"><td><b>${esc(r.name)}</b>${r.vendor ? `<br><small class="meta">${esc(r.vendor)}</small>` : ''}<br>${r.source === 'booking' ? '<span class="pill ok">Synced from THEIDO booking</span>' : r.source === 'outside' ? '<span class="pill">Booked outside THEIDO</span>' : ''}${r.replacedBy ? `<span class="pill">Estimate replaced by ${esc(r.replacedBy)}</span>` : ''}${r.receipt ? (r.receiptPath ? ` <a href="#" class="meta" data-receipt="${esc(r.receiptPath)}" style="font-size:.8rem">&#128206; ${esc(r.receipt)}</a>` : ` <small class="meta">&#128206; ${esc(r.receipt)}</small>`) : ''}${r.notes ? `<br><small class="meta">${esc(r.notes)}</small>` : ''}</td><td>${esc(r.cat)}</td><td>${money(r.est)}</td><td>${money(r.actual)}</td><td>${money(r.paid)}</td><td>${money(Math.max(0, (+r.actual || 0) - (+r.paid || 0)))}</td><td>${r.due ? `<span class="${r.due < today() && (+r.actual - +r.paid) > 0 ? 'due-late' : ''}">${dshort(r.due)}</span>` : '–'}</td><td>${r.source === 'booking' ? `<a class="btn btn-sm" href="#p-vb/${r.enqId}">View</a>` : `<button class="btn btn-sm" data-x="${r.id}">Edit</button>${r.replacedBy ? ` <button class="btn btn-sm" data-unlink="${r.id}">Restore</button>` : ''}`}</td></tr>`).join('')}
            </tbody></table></div><p class="hint" style="margin-top:.6rem">Bookings paid through THEIDO are added and updated automatically and counted once. Enquiries and unaccepted quotations are never counted.</p></div>`;
        $('#bx-add').onclick = () => expenseForm(null, 'manual', () => R['p-budget']());
        $('#bx-out').onclick = () => expenseForm(null, 'outside', () => R['p-budget']());
        $('#bc-edit').onclick = () => budgetEditor(() => R['p-budget']());
        root.onclick = (e) => { const x = e.target.closest('[data-x]'), u = e.target.closest('[data-unlink]'); if (x) expenseForm(x.getAttribute('data-x'), null, () => R['p-budget']()); if (u) { const r = w.expenses.filter((y) => y.id === u.getAttribute('data-unlink'))[0]; delete r.replacedBy; commit('restored estimate "' + r.name + '"'); R['p-budget'](); } };
      },

      /* ---------------- Vendors & bookings ---------------- */
      'p-vb'(id) {
        const root = $('#pv-root');
        if (id && TD.enq(id)) { enquiryDetail(root, id); return; }
        const es = myEnq(), qs = D().quotes.filter((q) => q.customerId === D().me.id).sort((a, b) => b.at - a.at), bk = myBookings().filter((b) => b.ref || b.status === 'Awaiting Payment'), pays = D().payments.filter((p) => { const b = TD.booking(p.bookingId); return b && b.customerId === D().me.id; }).sort((a, b) => b.createdAt - a.createdAt);
        const tabs = [['enq', 'My Enquiries', es.length], ['quotes', 'My Quotations', qs.length], ['book', 'My Bookings', bk.length], ['pay', 'Payment History', pays.length]];
        let body = '';
        if (vbTab === 'enq') body = es.map((e) => { const v = TD.vendor(e.vendorId), l = TD.lastMsg(e.id), u = TD.unread(e.id, 'customer'); return `<div class="enq-card"><div class="ec-top"><div><span class="tag">${esc(v.cat)}</span><h4>${esc(v.name)}</h4><p class="meta">${esc(e.service)} · ${dshort(e.date)} · sent ${ago(e.createdAt)}</p></div>${M().pill(e.status)}</div>${M().stepper(e.status)}${l ? `<p class="ec-last">${esc((l.from === 'customer' ? 'You: ' : v.name + ': ') + l.text).slice(0, 120)}</p>` : ''}<div class="btn-row"><a class="btn btn-sm btn-primary" href="#p-msg/${e.id}">Messages${u ? ` (${u} new)` : ''}</a><a class="btn btn-sm" href="#p-vb/${e.id}">Details</a></div></div>`; }).join('') || '<div class="empty">No enquiries yet. <a href="vendors.html" style="color:var(--sage-d);font-weight:600">Find vendors</a></div>';
        if (vbTab === 'quotes') body = qs.map((q) => `<div class="qwrap"><p class="meta" style="margin-bottom:.4rem">From <b>${esc(TD.vendor(q.vendorId).name)}</b> · ${M().dtime(q.at)}</p>${M().quoteCard(q, 'customer')}</div>`).join('') || '<div class="empty">No quotations yet.</div>';
        if (vbTab === 'book') body = `<div class="tbl-wrap"><table><thead><tr><th>Reference</th><th>Vendor</th><th>Package</th><th>Event date</th><th>Agreed</th><th>Paid</th><th>Status</th><th></th></tr></thead><tbody>${bk.map((b) => `<tr><td><b>${esc(b.ref || '–')}</b></td><td>${esc(TD.vendor(b.vendorId).name)}</td><td>${esc(b.pkg)}</td><td>${dshort(b.date)}</td><td>${money(b.total)}</td><td>${money(TD.paidTotal(b))}</td><td>${M().pill(b.status)}</td><td><button class="btn btn-sm" data-bk="${b.id}">Details</button></td></tr>`).join('') || '<tr><td colspan="8" class="empty">No bookings yet.</td></tr>'}</tbody></table></div><p class="hint" style="margin-top:.6rem">Booked a vendor outside THEIDO? <a href="#p-budget" style="color:var(--sage-d);font-weight:600">Add it in the Budget Tracker</a> so your budget stays complete.</p>`;
        if (vbTab === 'pay') body = `<div class="tbl-wrap"><table><thead><tr><th>Payment</th><th>Booking</th><th>Vendor</th><th>Type</th><th>Amount</th><th>Fee</th><th>Charged</th><th>Method</th><th>Status</th><th>Date</th></tr></thead><tbody>${pays.map((p) => { const b = TD.booking(p.bookingId); return `<tr><td>${esc(p.id)}</td><td>${esc(b.ref || '–')}</td><td>${esc(TD.vendor(b.vendorId).name)}</td><td>${esc(p.type)}</td><td>${money(p.amount)}</td><td>${money(p.fee)}</td><td>${money(p.charged)}</td><td>${esc(PAYMENT_METHODS[p.method].label)}</td><td>${M().pill(p.status)}</td><td>${M().dtime(p.createdAt)}</td></tr>`; }).join('') || '<tr><td colspan="10" class="empty">No payments yet.</td></tr>'}</tbody></table></div>`;
        root.innerHTML = `<div class="chips" style="margin-bottom:1.2rem">${tabs.map((t) => `<button class="chip${vbTab === t[0] ? ' on' : ''}" data-vbt="${t[0]}">${t[1]} <b>${t[2]}</b></button>`).join('')}</div><div class="${vbTab === 'enq' || vbTab === 'quotes' ? 'enq-grid' : 'box'}">${body}</div>`;
        $$('[data-vbt]', root).forEach((b) => b.addEventListener('click', () => { vbTab = b.getAttribute('data-vbt'); R['p-vb'](); }));
        $$('[data-bk]', root).forEach((b) => b.addEventListener('click', () => M().bookingModal(TD.booking(b.getAttribute('data-bk')), 'customer', () => R['p-vb']())));
        if (!root._qb) { M().bindQuoteActions(root, () => R['p-vb']()); root._qb = true; }
      },

      /* ---------------- Guests ---------------- */
      'p-guest'() {
        const root = $('#pg-root'), w = W(), gs = guestStats();
        const list = w.guests.filter((g) => !gFilter || g.group === gFilter || g.rsvp === gFilter);
        root.innerHTML = `<div class="stats">
            <div class="stat"><b>${w.guests.length}</b><span>Guest entries</span></div><div class="stat"><b>${gs.invited}</b><span>Invitations sent</span></div>
            <div class="stat"><b>${gs.attending}</b><span>Confirmed attending (pax)</span></div><div class="stat"><b>${gs.declined}</b><span>Not attending (pax)</span></div>
            <div class="stat"><b>${gs.pending}</b><span>Awaiting reply (pax)</span></div><div class="stat"><b>${gs.expected}</b><span>Expected attendance</span></div></div>
          <div class="box sync-box"><div><b>Linked invitation:</b> Wedding Reception – Shah Alam (Classic Ivory) · RSVP deadline ${dshort(w.rsvpDeadline)}<br><small class="meta">${w.rsvpSyncedAt ? 'Last synced ' + ago(w.rsvpSyncedAt) : 'Not synced yet'}. Matching names are updated, not duplicated.</small></div><button class="btn btn-sm btn-primary" id="g-sync">Sync RSVPs</button></div>
          <div class="toolbar"><div class="chips">${['', 'Family', 'Friends', 'Colleagues', 'Other', 'Attending', 'Not attending', 'Pending'].map((f) => `<button class="chip${gFilter === f ? ' on' : ''}" data-gf="${f}">${f || 'All'}</button>`).join('')}</div><button class="btn btn-sm btn-primary" id="g-add">+ Add Guest</button></div>
          <div class="box"><div class="tbl-wrap"><table><thead><tr><th>Guest</th><th>Group</th><th>Pax</th><th>Invited</th><th>RSVP</th><th>Notes</th><th></th></tr></thead><tbody>${list.map((g) => `<tr><td><b>${esc(g.name)}</b>${g.source === 'invitation' ? '<br><small class="meta">from invitation RSVP</small>' : ''}</td><td>${esc(g.group)}</td><td>${g.pax}</td><td><input type="checkbox" data-ginv="${g.id}"${g.invited ? ' checked' : ''} aria-label="Invited"></td><td><select data-grsvp="${g.id}" aria-label="RSVP">${['Pending', 'Attending', 'Not attending'].map((s) => `<option${g.rsvp === s ? ' selected' : ''}>${s}</option>`).join('')}</select></td><td class="ell">${esc(g.notes)}</td><td><button class="btn btn-sm" data-ged="${g.id}">Edit</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No guests here.</td></tr>'}</tbody></table></div></div>`;
        $$('[data-gf]', root).forEach((b) => b.addEventListener('click', () => { gFilter = b.getAttribute('data-gf'); R['p-guest'](); }));
        $('#g-sync').onclick = () => { const n = syncRsvps(); toast(n.added + ' added, ' + n.updated + ' updated. No duplicates created.'); R['p-guest'](); };
        $('#g-add').onclick = () => guestForm(null, () => R['p-guest']());
        root.onchange = (e) => { const i = e.target.closest('[data-ginv]'), r = e.target.closest('[data-grsvp]'); const g = (id) => w.guests.filter((x) => x.id === id)[0];
          if (i) { const x = g(i.getAttribute('data-ginv')); x.invited = i.checked; commit('marked ' + x.name + (i.checked ? ' as invited' : ' as not invited')); R['p-guest'](); }
          if (r) { const x = g(r.getAttribute('data-grsvp')); x.rsvp = r.value; commit('set RSVP for ' + x.name + ' to ' + r.value); R['p-guest'](); } };
        root.onclick = (e) => { const b = e.target.closest('[data-ged]'); if (b) guestForm(b.getAttribute('data-ged'), () => R['p-guest']()); };
      },

      /* ---------------- Calendar ---------------- */
      'p-cal'() {
        const root = $('#pk-root'), items = calItems(), nav = M().monthNav(cal, () => R['p-cal']());
        const KCLS = { 'Wedding event': 'k-wed', 'Checklist deadline': 'k-task', 'Payment due': 'k-pay' };
        const up = items.filter((x) => x.date >= today()).sort((a, b) => a.date < b.date ? -1 : 1).slice(0, 10);
        root.innerHTML = `<div class="cal-wrap"><div class="box">${nav.html}${M().monthGrid(cal.y, cal.m, (iso) => { const its = items.filter((x) => x.date === iso); return { cls: 'click' + (iso === today() ? ' today' : ''), html: its.slice(0, 3).map((x) => `<span class="ce ${KCLS[x.kind] || 'k-appt'}"${x.editable ? ` data-ce="${x.id}"` : ''} title="${esc(x.kind)}: ${esc(x.title)}">${esc(x.title)}</span>`).join('') + (its.length > 3 ? `<span class="ce more">+${its.length - 3} more</span>` : '') }; })}
          <div class="legend"><span class="lg k-wed"></span>Wedding event <span class="lg k-appt"></span>Appointment / visit / meeting <span class="lg k-task"></span>Checklist deadline <span class="lg k-pay"></span>Payment due</div></div>
          <div class="box"><div class="toolbar" style="margin-bottom:.6rem"><h3 style="margin:0">Coming up</h3><button class="btn btn-sm btn-primary" id="ce-add">+ Add</button></div><ul class="tlist">${up.map((x) => `<li><b>${esc(x.title)}</b><small>${dshort(x.date)}${x.time ? ' · ' + esc(x.time) : ''} · ${esc(x.kind)}</small>${x.editable ? ` <button class="linkish" data-ce="${x.id}">Edit</button>` : ''}</li>`).join('') || '<li class="meta">Nothing coming up.</li>'}</ul></div></div>`;
        nav.bind(root);
        $('#ce-add').onclick = () => calForm(null, today(), () => R['p-cal']());
        root.onclick = (e) => { const c = e.target.closest('[data-ce]'); if (c) { e.stopPropagation(); calForm(c.getAttribute('data-ce'), null, () => R['p-cal']()); return; } const d = e.target.closest('.mg-c.click'); if (d) calForm(null, d.getAttribute('data-day'), () => R['p-cal']()); };
      },

      'p-msg'(id) { M().inbox($('#pm-root'), myEnq(), 'customer', id, (nid) => { location.hash = 'p-msg' + (nid ? '/' + nid : ''); }); R._badges(); },
      'p-inv'() {
        /* Real accounts: list their saved e-cards */
        const L = window.THEIDO_live, body = $('#pi-rows');
        if (!L || !L.on || !body || !window.sb) return;
        const head = body.parentNode.querySelector('thead tr'); if (head) head.innerHTML = '<th>Invitation</th><th>Template</th><th>Status</th><th>Replies</th><th>Actions</th>';
        body.innerHTML = '<tr><td colspan="5">Loading…</td></tr>';
        sb.from('invitations').select('id, slug, type, template_id, template_version, published, data, updated_at, rsvps(count), wishes(count)').eq('owner_id', L.me.id).order('updated_at', { ascending: false }).then((r) => {
          const rows = r.data || [];
          if (!rows.length) { body.innerHTML = '<tr><td colspan="5">No invitations yet. Create your first e-card below.</td></tr>'; return; }
          body.innerHTML = rows.map((x) => {
            const f = (x.data && x.data.fields) || {}, two = x.type === '2d';
            const tp = two ? (typeof getTemplate === 'function' ? getTemplate(x.template_id) : null) : (typeof ecardGetTemplate === 'function' ? ecardGetTemplate(x.template_id, x.template_version) : null);
            const n = ((x.rsvps && x.rsvps[0] && x.rsvps[0].count) || 0), w = ((x.wishes && x.wishes[0] && x.wishes[0].count) || 0);
            const link = (two ? 'invite.html?i=' : 'ecard.html?i=') + encodeURIComponent(x.slug) + (x.published || two ? '' : '&draft=1');
            return `<tr><td><b>${esc((f.groom || '') + (f.groom && f.bride ? ' & ' : '') + (f.bride || '')) || esc(x.slug)}</b><br><small>${esc(x.slug)}</small></td><td>${esc(tp ? tp.name : x.template_id)}${two ? ' <small>(2D)</small>' : ''}</td>` +
              `<td>${x.published ? '<span class="pill ok">Published</span>' : '<span class="pill warn">Draft</span>'}</td><td>${n} RSVP · ${w} wishes</td>` +
              `<td><a class="btn btn-sm" href="${two ? 'invitation-editor.html' : 'ecard-editor.html'}?i=${encodeURIComponent(x.slug)}">Edit</a> <a class="btn btn-sm" href="${link}" target="_blank" rel="noopener">Open</a></td></tr>`;
          }).join('');
        });
      },
      'p-notif'() { M().notifList($('#pn-root'), 'customer:' + D().me.id); },
      'p-set'() { settings($('#ps-root')); }
    };
    acting();
    const router = M().Dash(R);
    $$('[data-demo-inv]').forEach((b) => b.addEventListener('click', () => toast('Demo: ' + b.getAttribute('data-demo-inv'))));

    /* ---------- enquiry detail ---------- */
    function enquiryDetail(root, id) {
      const e = TD.enq(id), v = TD.vendor(e.vendorId), b = TD.bookingForEnq(id), qs = TD.quotesFor(id);
      qs.forEach((q) => TD.viewQuote(q.id));
      root.innerHTML = `<a class="btn btn-sm" href="#p-vb">&larr; All vendors &amp; bookings</a>
        <div class="box" style="margin-top:1rem"><div class="ec-top"><div><span class="tag">${esc(v.cat)} · ${esc(e.id)}</span><h3 style="margin:.2rem 0">${esc(v.name)}</h3><p class="meta">${esc(e.service)} · ${esc(TD.fmtLongDate(e.date))} · ${esc(e.location)}</p></div>${M().pill(e.status)}</div>${M().stepper(e.status)}
        <div class="btn-row"><a class="btn btn-sm btn-primary" href="#p-msg/${e.id}">Open Messages</a><a class="btn btn-sm" href="vendor-profile.html?id=${v.id}">Vendor Profile</a>${b ? `<button class="btn btn-sm" id="ed-bk">Booking Details</button>` : ''}</div></div>
        ${b && b.ref ? `<div class="box"><h3>Booking ${esc(b.ref)}</h3><table class="kv"><tbody><tr><td>Agreed price</td><td>${money(b.total)}</td></tr><tr><td>Paid</td><td>${money(TD.paidTotal(b))}</td></tr><tr><td>Outstanding</td><td>${money(TD.outstanding(b))}</td></tr><tr><td>Payment schedule</td><td>${esc(b.schedule)}</td></tr></tbody></table><p class="hint" style="margin-top:.6rem">This booking is included in your Budget Tracker automatically.</p></div>` : ''}
        <h3 style="margin:1.4rem 0 .8rem">Quotations</h3>${qs.map((q) => M().quoteCard(TD.quote(q.id), 'customer')).join('') || '<p class="meta">No quotation yet. The vendor will send one in your conversation.</p>'}`;
      if (!root._qb) { M().bindQuoteActions(root, () => router.refresh()); root._qb = true; }
      const bb = $('#ed-bk'); if (bb) bb.onclick = () => M().bookingModal(b, 'customer', () => router.refresh());
      R._badges();
    }

    /* ---------- tasks ---------- */
    function setTaskStatus(id, st) { const t = W().tasks.filter((x) => x.id === id)[0]; if (!t || t.status === st) return; t.status = st; commit('marked "' + t.name + '" as ' + st); }
    function taskCard(t) {
      const late = t.status !== 'Completed' && t.due && t.due < today();
      return `<div class="task ${t.status === 'Completed' ? 'done' : ''}${late ? ' late' : ''}"><input type="checkbox" data-tcheck="${t.id}"${t.status === 'Completed' ? ' checked' : ''} aria-label="Mark ${esc(t.name)} completed">
        <div class="task-b"><b>${esc(t.name)}</b><span class="meta">${esc(t.cat)}${t.desc ? ' · ' + esc(t.desc) : ''}</span>${t.notes ? `<span class="meta">&#9998; ${esc(t.notes)}</span>` : ''}${t.files && t.files.length ? `<span class="meta">&#128206; ${t.files.map(esc).join(', ')}</span>` : ''}</div>
        <div class="task-m"><span class="${late ? 'due-late' : 'meta'}">${t.due ? (late ? 'Overdue · ' : 'Due ') + dshort(t.due) : 'No deadline'}</span><span class="pill ${t.priority === 'High' ? 'no' : t.priority === 'Medium' ? 'warn' : ''}">${t.priority}</span><span class="who">${esc(t.assignee)}</span>
        <select data-tstatus="${t.id}" aria-label="Status">${['Not Started', 'In Progress', 'Completed', 'On Hold'].map((s) => `<option${t.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select>
        <span class="task-a"><button class="linkish" data-tact="edit" data-id="${t.id}">Edit</button><button class="linkish" data-tact="dup" data-id="${t.id}">Duplicate</button><button class="linkish" data-tact="del" data-id="${t.id}">Delete</button></span></div></div>`;
    }
    function taskForm(id, after) {
      const w = W(), t = id ? w.tasks.filter((x) => x.id === id)[0] : { name: '', cat: chk.cat || w.checklistCats[0], desc: '', due: '', priority: 'Medium', status: 'Not Started', assignee: 'Both', notes: '', files: [], stage: 0, eventId: '' };
      modal(`<h3>${id ? 'Edit task' : 'Add task'}</h3><form id="tf" novalidate style="margin-top:1rem">
        <div class="field"><label for="tf-n">Task name</label><input id="tf-n" required value="${esc(t.name)}"></div>
        <div class="row2"><div class="field"><label for="tf-c">Category</label><select id="tf-c">${w.checklistCats.map((c) => `<option${c === t.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div><div class="field"><label for="tf-s">Timeline stage</label><select id="tf-s">${JOURNEY_STAGES.map((s, i) => `<option value="${i}"${i === t.stage ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></div></div>
        <div class="field"><label for="tf-d">Description</label><textarea id="tf-d" rows="2">${esc(t.desc)}</textarea></div>
        <div class="row2"><div class="field"><label for="tf-due">Due date</label><input id="tf-due" type="date" value="${esc(t.due)}"></div><div class="field"><label for="tf-p">Priority</label><select id="tf-p">${['High', 'Medium', 'Low'].map((x) => `<option${x === t.priority ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
        <div class="row2"><div class="field"><label for="tf-st">Status</label><select id="tf-st">${['Not Started', 'In Progress', 'Completed', 'On Hold'].map((x) => `<option${x === t.status ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label for="tf-a">Assigned to</label><select id="tf-a">${['Bride', 'Groom', 'Both'].map((x) => `<option${x === t.assignee ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
        <div class="field"><label for="tf-ev">Wedding event (optional)</label><select id="tf-ev"><option value="">All events</option>${W().events.map((e) => `<option value="${e.id}"${e.id === t.eventId ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="tf-no">Notes</label><textarea id="tf-no" rows="2">${esc(t.notes)}</textarea></div>
        <div class="field"><label for="tf-f">Attachment (optional)</label><input id="tf-f" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"><div class="hint">${t.files && t.files.length ? 'Current: ' + t.files.map(esc).join(', ') + '. ' : ''}Demo: only the file name is kept.</div></div>
        <button class="btn btn-primary btn-block" type="submit">${id ? 'Save Task' : 'Add Task'}</button></form>`, true);
      $('#tf').onsubmit = (e) => {
        e.preventDefault(); const n = $('#tf-n').value.trim(); if (!n) { toast('Please name the task.'); return; }
        const f = $('#tf-f').files[0], o = id ? t : { id: 'T' + TD.uid('').slice(1), files: [] };
        Object.assign(o, { name: n, cat: $('#tf-c').value, stage: +$('#tf-s').value, desc: $('#tf-d').value.trim(), due: $('#tf-due').value, priority: $('#tf-p').value, status: $('#tf-st').value, assignee: $('#tf-a').value, eventId: $('#tf-ev').value, notes: $('#tf-no').value.trim() });
        if (f) o.files = (o.files || []).concat([f.name]);
        if (!id) w.tasks.push(o);
        commit((id ? 'updated' : 'added') + ' task "' + n + '"'); closeModal(); after();
      };
    }
    function catManager(after) {
      const w = W();
      const draw = () => {
        modal(`<h3>Checklist categories</h3><ul class="cat-list">${w.checklistCats.map((c, i) => `<li><input value="${esc(c)}" data-ci="${i}" aria-label="Category name"><small class="meta">${w.tasks.filter((t) => t.cat === c).length} tasks</small><button class="btn btn-sm" data-crm="${i}">Remove</button></li>`).join('')}</ul>
          <div class="toolbar" style="margin:1rem 0 0"><input id="cm-new" placeholder="New category" style="max-width:260px"><button class="btn btn-sm" id="cm-add">Add</button></div><button class="btn btn-primary" id="cm-save" style="margin-top:1rem">Save names</button>`);
        $('#cm-add').onclick = () => { const v = $('#cm-new').value.trim(); if (v && w.checklistCats.indexOf(v) < 0) { w.checklistCats.push(v); commit('added checklist category "' + v + '"'); draw(); } };
        $$('[data-crm]').forEach((b) => b.onclick = () => { const i = +b.getAttribute('data-crm'), c = w.checklistCats[i], n = w.tasks.filter((t) => t.cat === c).length; if (w.checklistCats.length < 2) return; const to = w.checklistCats[i === 0 ? 1 : 0]; w.tasks.forEach((t) => { if (t.cat === c) t.cat = to; }); w.checklistCats.splice(i, 1); commit('removed category "' + c + '"' + (n ? ' and moved ' + n + ' tasks to "' + to + '"' : '')); draw(); });
        $('#cm-save').onclick = () => { $$('[data-ci]').forEach((inp) => { const i = +inp.getAttribute('data-ci'), old = w.checklistCats[i], nv = inp.value.trim(); if (nv && nv !== old) { w.tasks.forEach((t) => { if (t.cat === old) t.cat = nv; }); w.checklistCats[i] = nv; } }); commit('renamed checklist categories'); closeModal(); after(); };
      };
      draw();
    }

    /* ---------- budget forms ---------- */
    function expenseForm(id, source, after) {
      const w = W(), x = id ? w.expenses.filter((e) => e.id === id)[0] : { cat: w.cats[0].name, name: '', vendor: '', est: '', actual: '', paid: '', due: '', notes: '', receipt: '', source: source, eventId: '' };
      const outside = x.source === 'outside';
      modal(`<h3>${id ? 'Edit expense' : outside ? 'Add a booking made outside THEIDO' : 'Add expense'}</h3>${outside ? '<p class="hint">Record vendors you booked elsewhere so your budget stays complete.</p>' : ''}<form id="xf" novalidate style="margin-top:1rem">
        <div class="field"><label for="xf-n">Item</label><input id="xf-n" required value="${esc(x.name)}"></div>
        <div class="row2"><div class="field"><label for="xf-c">Category</label><select id="xf-c">${w.cats.map((c) => `<option${c.name === x.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div><div class="field"><label for="xf-v">Vendor${outside ? '' : ' (optional)'}</label><input id="xf-v" value="${esc(x.vendor)}"></div></div>
        <div class="row2"><div class="field"><label for="xf-e">Estimated cost (RM)</label><input id="xf-e" type="number" min="0" value="${esc(x.est)}"><div class="hint">Your best guess before booking. Fill this first.</div></div><div class="field"><label for="xf-a">Actual / agreed cost (RM)</label><input id="xf-a" type="number" min="0" value="${esc(x.actual)}"><div class="hint">The final price agreed with the vendor. Leave blank until you book.</div></div></div>
        <div class="row2"><div class="field"><label for="xf-p">Paid so far, incl. deposits (RM)</label><input id="xf-p" type="number" min="0" value="${esc(x.paid)}"><div class="hint">Everything paid to the vendor until now.</div></div><div class="field"><label for="xf-d">Next payment due</label><input id="xf-d" type="date" value="${esc(x.due)}"><div class="hint">Shows in Upcoming payments with a reminder.</div></div></div>
        <div class="field"><label for="xf-ev">Wedding event (optional)</label><select id="xf-ev"><option value="">All events</option>${w.events.map((e) => `<option value="${e.id}"${e.id === x.eventId ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="xf-no">Notes</label><textarea id="xf-no" rows="2">${esc(x.notes)}</textarea></div>
        <div class="field"><label for="xf-r">Receipt or payment proof (optional)</label><input id="xf-r" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp"><div class="hint">${x.receipt ? 'Current: ' + esc(x.receipt) + '. ' : ''}${window.THEIDO_live && THEIDO_live.on ? 'Saved privately to your account. Only you can open it. Up to 5 MB.' : 'Log in to keep receipts in your account.'}</div></div>
        <div id="xf-err" class="form-err"></div><div class="btn-row"><button class="btn btn-primary" type="submit">Save</button>${id ? '<button class="btn" type="button" id="xf-del">Delete</button>' : ''}</div></form>`, true);
      $('#xf').onsubmit = async (e) => {
        e.preventDefault(); const n = $('#xf-n').value.trim(), es = +$('#xf-e').value || 0, ac = +$('#xf-a').value || 0, pd = +$('#xf-p').value || 0;
        if (!n) { $('#xf-err').textContent = 'Please name the item.'; return; }
        if (pd > Math.max(ac, es)) { $('#xf-err').textContent = 'Paid cannot be more than the cost.'; return; }
        const o = id ? x : { id: 'X' + TD.uid('').slice(1), source: x.source };
        Object.assign(o, { name: n, cat: $('#xf-c').value, vendor: $('#xf-v').value.trim(), est: es, actual: ac, paid: pd, due: $('#xf-d').value, eventId: $('#xf-ev').value, notes: $('#xf-no').value.trim() });
        const f = $('#xf-r').files[0];
        if (f) {
          const L = window.THEIDO_live;
          if (L && L.on && window.sb) {
            if (f.size > 5 * 1024 * 1024) { $('#xf-err').textContent = 'The receipt is larger than 5 MB. Please choose a smaller file.'; return; }
            const btn = $('#xf button[type=submit]'); btn.disabled = true; btn.textContent = 'Uploading…';
            const path = L.me.id + '/' + Date.now().toString(36) + '-' + f.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-60);
            const up = await sb.storage.from('receipts').upload(path, f, { contentType: f.type || 'application/octet-stream' });
            btn.disabled = false; btn.textContent = 'Save';
            if (up.error) { $('#xf-err').textContent = 'Could not upload the receipt. ' + up.error.message; return; }
            o.receiptPath = path;
          }
          o.receipt = f.name;
        }
        if (!id) w.expenses.push(o);
        commit((id ? 'updated' : 'added') + ' expense "' + n + '"'); closeModal(); after();
      };
      const del = $('#xf-del'); if (del) del.onclick = () => { w.expenses.splice(w.expenses.indexOf(x), 1); commit('deleted expense "' + x.name + '"'); closeModal(); after(); };
    }
    function budgetEditor(after) {
      const w = W();
      modal(`<h3>Budget &amp; categories</h3><form id="be" novalidate style="margin-top:1rem">
        <div class="field"><label for="be-t">Total wedding budget (RM)</label><input id="be-t" type="number" min="0" value="${w.total}"></div>
        <div class="row2" style="grid-template-columns:1fr 1fr 1fr"><div class="field"><label for="be-b">From bride (optional)</label><input id="be-b" type="number" min="0" value="${esc(w.contrib.bride)}"></div><div class="field"><label for="be-g">From groom (optional)</label><input id="be-g" type="number" min="0" value="${esc(w.contrib.groom)}"></div><div class="field"><label for="be-f">From family (optional)</label><input id="be-f" type="number" min="0" value="${esc(w.contrib.family)}"></div></div>
        <h4 style="margin:.6rem 0">Category allocations</h4><div class="alloc-list">${w.cats.map((c, i) => `<label class="alloc-row"><span>${esc(c.name)}</span><input type="number" min="0" data-al="${i}" value="${c.alloc}"></label>`).join('')}</div>
        <div class="toolbar" style="margin:1rem 0"><input id="be-new" placeholder="New category name" style="max-width:260px"><button class="btn btn-sm" type="button" id="be-add">Add category</button><button class="btn btn-sm" type="button" id="be-auto">Suggest split from total</button></div>
        <p class="hint" id="be-sum"></p><button class="btn btn-primary" type="submit">Save Budget</button></form>`, true);
      const sum = () => { const s = $$('[data-al]').reduce((a, i) => a + (+i.value || 0), 0), t = +$('#be-t').value || 0; $('#be-sum').innerHTML = `Allocated ${money(s)} of ${money(t)}${s > t ? ' <b style="color:#8a3a31">(over total)</b>' : ''}.`; };
      $('#be').oninput = sum; sum();
      $('#be-add').onclick = () => { const n = $('#be-new').value.trim(); if (n && !w.cats.some((c) => c.name === n)) { w.cats.push({ name: n, alloc: 0 }); commit('added budget category "' + n + '"'); closeModal(); budgetEditor(after); } };
      $('#be-auto').onclick = () => { const t = +$('#be-t').value || 0; $$('[data-al]').forEach((i) => { const c = w.cats[+i.getAttribute('data-al')], s = BUDGET_CATS.filter((x) => x[0] === c.name)[0]; i.value = s ? Math.round(t * s[1] / 100) : 0; }); sum(); };
      $('#be').onsubmit = (e) => { e.preventDefault(); w.total = +$('#be-t').value || 0; w.contrib = { bride: $('#be-b').value, groom: $('#be-g').value, family: $('#be-f').value }; $$('[data-al]').forEach((i) => { w.cats[+i.getAttribute('data-al')].alloc = +i.value || 0; }); commit('updated the wedding budget'); closeModal(); after(); };
    }

    /* ---------- events ---------- */
    function eventFields(e) {
      return `<div class="row2"><div class="field"><label>Event name</label><input data-k="name" value="${esc(e.name)}" placeholder="e.g. Akad Nikah"></div><div class="field"><label>Event type</label><select data-k="type">${['Nikah', 'Reception', 'Engagement', 'Wedding ceremony', 'Other'].map((x) => `<option${x === e.type ? ' selected' : ''}>${x}</option>`).join('')}</select></div></div>
        <div class="row2"><div class="field"><label>Date</label><input type="date" data-k="date" value="${esc(e.date)}"></div><div class="field"><label>Venue / location</label><input data-k="location" value="${esc(e.location)}"></div></div>
        <div class="row2"><div class="field"><label>State</label><select data-k="state"><option value="">Select state</option>${Object.keys(STATES).map((s) => `<option${s === e.state ? ' selected' : ''}>${s}</option>`).join('')}</select></div><div class="field"><label>District</label><select data-k="district">${(STATES[e.state] || []).map((d) => `<option${d === e.district ? ' selected' : ''}>${d}</option>`).join('') || '<option value="">Select state first</option>'}</select></div></div>
        <div class="row2"><div class="field"><label>Expected guests</label><input type="number" min="0" data-k="guests" value="${esc(e.guests)}"></div><div class="field"><label>Budget for this event (RM, optional)</label><input type="number" min="0" data-k="budget" value="${esc(e.budget)}"><div class="hint">Part of your total wedding budget. Skip it if you are not sure yet.</div></div></div>`;
    }
    function bindEventBlock(block) { const st = block.querySelector('[data-k=state]'), di = block.querySelector('[data-k=district]'); st.addEventListener('change', () => { di.innerHTML = (STATES[st.value] || []).map((d) => `<option>${d}</option>`).join(''); }); }
    function readEventBlock(block, base) { const o = base || { id: 'EV' + TD.uid('').slice(1) }; $$('[data-k]', block).forEach((i) => { o[i.getAttribute('data-k')] = i.type === 'number' ? (+i.value || 0) : i.value.trim(); }); return o; }
    function eventForm(id, after) {
      const w = W(), e = id ? w.events.filter((x) => x.id === id)[0] : { name: '', type: 'Reception', date: '', location: '', state: '', district: '', guests: '', budget: '' };
      modal(`<h3>${id ? 'Edit event' : 'Add wedding event'}</h3><div id="evb" style="margin-top:1rem">${eventFields(e)}</div><div class="btn-row"><button class="btn btn-primary" id="ev-save">Save</button>${id && w.events.length > 1 ? '<button class="btn" id="ev-del">Remove event</button>' : ''}</div>`, true);
      bindEventBlock($('#evb'));
      $('#ev-save').onclick = () => { const o = readEventBlock($('#evb'), id ? e : null); if (!o.name) { toast('Please name the event.'); return; } if (!id) w.events.push(o); commit((id ? 'updated' : 'added') + ' event "' + o.name + '"'); closeModal(); after(); };
      const d = $('#ev-del'); if (d) d.onclick = () => { w.events.splice(w.events.indexOf(e), 1); commit('removed event "' + e.name + '"'); closeModal(); after(); };
    }

    /* ---------- setup wizard ---------- */
    function wizard(root) {
      const w = W(); let step = w._wizStep || 1; const draft = w._draft = w._draft || { events: [{ name: 'Wedding Reception', type: 'Reception', date: '', location: '', state: '', district: '', guests: '', budget: '' }] };
      const steps = ['Couple', 'Wedding events', 'Budget'];
      const head = `<div class="wiz-head"><span class="eyebrow">My Wedding Journey setup</span><h2>Let's plan your wedding together</h2><ol class="wiz-steps">${steps.map((s, i) => `<li class="${i + 1 === step ? 'cur' : i + 1 < step ? 'done' : ''}">${i + 1}. ${s}</li>`).join('')}</ol></div>`;
      let body = '';
      if (step === 1) body = `<div class="row2"><div class="field"><label for="wz-b">Bride's full name</label><input id="wz-b" value="${esc(w.bride)}"></div><div class="field"><label for="wz-g">Groom's full name</label><input id="wz-g" value="${esc(w.groom)}"></div></div>
        <div class="row2"><div class="field"><label for="wz-bn">Bride's preferred name</label><input id="wz-bn" placeholder="e.g. Aimy" value="${esc(w.brideShort || '')}"></div><div class="field"><label for="wz-gn">Groom's preferred name</label><input id="wz-gn" placeholder="e.g. Aiman" value="${esc(w.groomShort || '')}"><div class="hint">Used in greetings. Leave blank to use the first name.</div></div></div>
        <div class="field"><label for="wz-e">Contact email</label><input id="wz-e" type="email" value="${esc(w.email)}"></div>
        <div class="field"><label for="wz-p">Invite your partner (optional)</label><input id="wz-p" type="email" placeholder="partner@email.com" value="${esc(w.partner.email)}"><div class="hint">They will see and edit the same plan. ${livePlan() ? 'After setup, open Account Settings to send them an invite link.' : 'You can do this later in Account Settings.'}</div></div>`;
      if (step === 2) body = `<p class="hint" style="margin-bottom:1rem">Add each event separately, for example the nikah, the reception and a family reception. Each gets its own date, location and budget.</p>${draft.events.map((e, i) => `<div class="ev-block" data-evi="${i}"><div class="toolbar" style="margin-bottom:.4rem"><b>Event ${i + 1}</b>${draft.events.length > 1 ? `<button type="button" class="linkish" data-evrm="${i}">Remove</button>` : ''}</div>${eventFields(e)}</div>`).join('')}<button type="button" class="btn btn-sm" id="wz-addev">+ Add another event</button>`;
      const evSum = draft.events.reduce((t, e) => t + (+e.budget || 0), 0), useSum = !draft.total && evSum > 0;
      if (step === 3) body = `<div class="field"><label for="wz-t">Total estimated wedding budget (RM)</label><input id="wz-t" type="number" min="0" value="${esc(useSum ? evSum : (draft.total || ''))}"><div class="hint">${useSum ? 'We added up the budgets of your events (' + money(evSum) + '). Change it if your total budget is different.' : 'You can change this any time. Leave blank to set it later.'}</div></div>
        <div class="row2" style="grid-template-columns:1fr 1fr 1fr"><div class="field"><label for="wz-cb">From bride (optional)</label><input id="wz-cb" type="number" min="0" value="${esc(draft.cb || '')}"></div><div class="field"><label for="wz-cg">From groom (optional)</label><input id="wz-cg" type="number" min="0" value="${esc(draft.cg || '')}"></div><div class="field"><label for="wz-cf">Family (optional)</label><input id="wz-cf" type="number" min="0" value="${esc(draft.cf || '')}"></div></div>`;
      root.innerHTML = `<div class="form-card wizard">${head}<form id="wz" novalidate>${body}<div id="wz-err" class="form-err"></div><div class="btn-row" style="margin-top:1.2rem">${step > 1 ? '<button type="button" class="btn" id="wz-back">Back</button>' : ''}${step === 2 ? '<button type="button" class="btn" id="wz-skip">Skip for now</button>' : ''}<button class="btn btn-primary" type="submit">${step === 3 ? 'Create My Wedding Plan' : 'Continue'}</button></div></form></div>`;
      $$('.ev-block', root).forEach(bindEventBlock);
      /* Step 3: add up who is paying, and help the total match */
      if (step === 3) {
        const tot = $('#wz-t'), ids = ['#wz-cb', '#wz-cg', '#wz-cf'];
        const row = ids.map((x) => $(x)).filter(Boolean)[0].closest('.row2');
        const sum = document.createElement('div'); sum.className = 'hint'; sum.style.margin = '-.4rem 0 .6rem'; row.after(sum);
        let typed = false; tot.addEventListener('input', () => { typed = true; show(); });
        const show = () => {
          const c = ids.reduce((t, x) => t + (+($(x) || {}).value || 0), 0), t = +tot.value || 0;
          if (!c) { sum.innerHTML = ''; return; }
          if (!t && !typed) { tot.value = c; }
          const t2 = +tot.value || 0, diff = c - t2;
          sum.innerHTML = 'Contributions add up to <b>' + money(c) + '</b>.' + (diff === 0 ? ' This matches your total budget.' :
            ' This is ' + money(Math.abs(diff)) + (diff > 0 ? ' more' : ' less') + ' than your total budget. <a href="#" id="wz-use" style="color:var(--gold-t);font-weight:600">Use ' + money(c) + ' as total</a>');
          const u = $('#wz-use'); if (u) u.onclick = (ev) => { ev.preventDefault(); tot.value = c; typed = true; show(); };
        };
        ids.forEach((x) => $(x) && $(x).addEventListener('input', show)); show();
      }
      const saveEvents = () => { if (step === 2) draft.events = $$('.ev-block', root).map((b) => readEventBlock(b, {})); };
      const go = (n) => { w._wizStep = n; TD.save(); wizard(root); };
      if ($('#wz-back')) $('#wz-back').onclick = () => { saveEvents(); go(step - 1); };
      if ($('#wz-skip')) $('#wz-skip').onclick = () => { draft.events = []; go(3); };
      if ($('#wz-addev')) $('#wz-addev').onclick = () => { saveEvents(); draft.events.push({ name: '', type: 'Nikah', date: '', location: '', state: '', district: '', guests: '', budget: '' }); wizard(root); };
      $$('[data-evrm]', root).forEach((b) => b.onclick = () => { saveEvents(); draft.events.splice(+b.getAttribute('data-evrm'), 1); wizard(root); });
      $('#wz').onsubmit = (e) => {
        e.preventDefault(); const err = $('#wz-err');
        if (step === 1) { const b = $('#wz-b').value.trim(), g = $('#wz-g').value.trim(); if (!b || !g) { err.textContent = 'Please add both names.'; return; } w.bride = b; w.groom = g; w.brideShort = $('#wz-bn').value.trim(); w.groomShort = $('#wz-gn').value.trim(); w.email = $('#wz-e').value.trim(); const p = $('#wz-p').value.trim(); if (p) w.partner = { email: p, status: 'Invited' }; go(2); return; }
        if (step === 2) { saveEvents(); draft.events = draft.events.filter((x) => x.name || x.date); if (draft.events.some((x) => x.date && x.date < today())) { err.textContent = 'Event dates should be in the future.'; return; } go(3); return; }
        draft.total = +$('#wz-t').value || 0;
        w.events = draft.events.map((x) => { x.id = x.id || 'EV' + TD.uid('').slice(1); return x; });
        w.total = draft.total; w.contrib = { bride: $('#wz-cb').value, groom: $('#wz-cg').value, family: $('#wz-cf').value };
        w.cats.forEach((c) => { const s = BUDGET_CATS.filter((x) => x[0] === c.name)[0]; c.alloc = s ? Math.round(w.total * s[1] / 100) : 0; });
        const m = mainEvent(); w.tasks = TD.buildTasks(m && m.date, 0);
        const q = w.tasks.filter((t) => t.name === 'Set wedding date')[0]; if (q && m && m.date) q.status = 'Completed';
        const q2 = w.tasks.filter((t) => t.name === 'Set total wedding budget')[0]; if (q2 && w.total) q2.status = 'Completed';
        const q3 = w.tasks.filter((t) => t.name === 'Decide wedding event type')[0]; if (q3 && w.events.length) q3.status = 'Completed';
        w.setupDone = true; delete w._draft; delete w._wizStep;
        commit('created the wedding plan'); syncBookings();
        toast('Your wedding plan is ready.'); location.hash = 'p-over'; router.refresh();
      };
    }

    /* ---------- guests ---------- */
    function norm(n) { return String(n).toLowerCase().replace(/\b(encik|cik|puan|tuan|dr|ustaz|pak cik|mak cik|kak long|datin|dato)\b\.?/g, '').replace(/[^a-z]/g, ''); }
    function syncRsvps() {
      const w = W(), r = { added: 0, updated: 0 };
      SAMPLE_RSVPS.forEach((x) => {
        const ex = w.guests.filter((g) => norm(g.name) === norm(x[0]))[0];
        if (ex) { if (ex.rsvp !== x[2] || ex.pax !== x[1]) { ex.rsvp = x[2]; ex.pax = x[1]; ex.invited = true; r.updated++; } ex.source = ex.source === 'manual' ? 'manual' : 'invitation'; ex.invId = 'inv-1'; }
        else { w.guests.push({ id: 'G' + TD.uid('').slice(1), name: x[0], group: x[4], pax: x[1], invited: true, rsvp: x[2], notes: '', source: 'invitation', invId: 'inv-1' }); r.added++; }
      });
      w.rsvpSyncedAt = TD.now(); commit('synced RSVPs from the digital invitation (' + r.added + ' added, ' + r.updated + ' updated)');
      return r;
    }
    function guestStats() {
      const g = W().guests, sum = (f) => g.filter(f).reduce((s, x) => s + (+x.pax || 0), 0);
      const a = sum((x) => x.rsvp === 'Attending'), p = sum((x) => x.rsvp === 'Pending' && x.invited);
      return { invited: g.filter((x) => x.invited).length, attending: a, declined: sum((x) => x.rsvp === 'Not attending'), pending: p, expected: a + Math.round(p * 0.7) };
    }
    function guestForm(id, after) {
      const w = W(), g = id ? w.guests.filter((x) => x.id === id)[0] : { name: '', group: 'Family', pax: 1, invited: false, rsvp: 'Pending', notes: '' };
      modal(`<h3>${id ? 'Edit guest' : 'Add guest'}</h3><form id="gf" novalidate style="margin-top:1rem"><div class="field"><label for="gf-n">Name</label><input id="gf-n" value="${esc(g.name)}"></div>
        <div class="row2"><div class="field"><label for="gf-g">Group</label><select id="gf-g">${['Family', 'Friends', 'Colleagues', 'Other'].map((x) => `<option${x === g.group ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label for="gf-p">Number of people</label><input id="gf-p" type="number" min="1" value="${g.pax}"></div></div>
        <div class="row2"><div class="field"><label for="gf-r">RSVP</label><select id="gf-r">${['Pending', 'Attending', 'Not attending'].map((x) => `<option${x === g.rsvp ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label class="chk" style="margin-top:1.7rem"><input type="checkbox" id="gf-i"${g.invited ? ' checked' : ''}> Invitation sent</label></div></div>
        <div class="field"><label for="gf-no">Notes</label><textarea id="gf-no" rows="2">${esc(g.notes)}</textarea></div><div class="btn-row"><button class="btn btn-primary" type="submit">Save</button>${id ? '<button class="btn" type="button" id="gf-del">Remove</button>' : ''}</div></form>`);
      $('#gf').onsubmit = (e) => { e.preventDefault(); const n = $('#gf-n').value.trim(); if (!n) { toast('Please enter a name.'); return; }
        if (!id && w.guests.some((x) => norm(x.name) === norm(n))) { toast('This guest is already on your list.'); return; }
        const o = id ? g : { id: 'G' + TD.uid('').slice(1), source: 'manual' }; Object.assign(o, { name: n, group: $('#gf-g').value, pax: Math.max(1, +$('#gf-p').value || 1), rsvp: $('#gf-r').value, invited: $('#gf-i').checked, notes: $('#gf-no').value.trim() });
        if (!id) w.guests.push(o); commit((id ? 'updated' : 'added') + ' guest ' + n); closeModal(); after(); };
      const d = $('#gf-del'); if (d) d.onclick = () => { w.guests.splice(w.guests.indexOf(g), 1); commit('removed guest ' + g.name); closeModal(); after(); };
    }

    /* ---------- calendar ---------- */
    function calForm(id, date, after) {
      const w = W(), c = id ? w.calendar.filter((x) => x.id === id)[0] : { title: '', type: 'Vendor appointment', date: date, time: '', notes: '' };
      modal(`<h3>${id ? 'Edit calendar entry' : 'Add to calendar'}</h3><form id="cf" novalidate style="margin-top:1rem"><div class="field"><label for="cf-t">Title</label><input id="cf-t" value="${esc(c.title)}"></div>
        <div class="row2"><div class="field"><label for="cf-k">Type</label><select id="cf-k">${['Vendor appointment', 'Venue visit', 'Fitting', 'Family meeting', 'Payment', 'Other'].map((x) => `<option${x === c.type ? ' selected' : ''}>${x}</option>`).join('')}</select></div><div class="field"><label for="cf-d">Date</label><input id="cf-d" type="date" value="${esc(c.date)}"></div></div>
        <div class="field"><label for="cf-h">Time (optional)</label><input id="cf-h" type="time" value="${esc(c.time)}"></div><div class="field"><label for="cf-n">Notes</label><textarea id="cf-n" rows="2">${esc(c.notes)}</textarea></div>
        <div class="btn-row"><button class="btn btn-primary" type="submit">Save</button>${id ? '<button class="btn" type="button" id="cf-del">Delete</button>' : ''}</div></form>`);
      $('#cf').onsubmit = (e) => { e.preventDefault(); const t = $('#cf-t').value.trim(), d = $('#cf-d').value; if (!t || !d) { toast('Please add a title and date.'); return; }
        const o = id ? c : { id: 'C' + TD.uid('').slice(1) }; Object.assign(o, { title: t, type: $('#cf-k').value, date: d, time: $('#cf-h').value, notes: $('#cf-n').value.trim() }); if (!id) w.calendar.push(o);
        commit((id ? 'updated' : 'added') + ' calendar entry "' + t + '"'); closeModal(); after(); };
      const del = $('#cf-del'); if (del) del.onclick = () => { w.calendar.splice(w.calendar.indexOf(c), 1); commit('deleted calendar entry "' + c.title + '"'); closeModal(); after(); };
    }

    /* ---------- settings ---------- */
    function partnerCard(w) {
      const L = livePlan(), d = (t) => new Date(t).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
      let body;
      if (L.role === 'partner') body = `<p style="margin-bottom:.8rem">You are planning together on <b>${esc(w.brideShort || w.bride || 'Bride')} &amp; ${esc(w.groomShort || w.groom || 'Groom')}</b>'s wedding plan.</p><div class="btn-row"><button class="btn btn-sm" id="pt-leave">Leave this plan</button></div><p class="hint" style="margin-top:.8rem">If you leave, you go back to your own plan in this account.</p>`;
      else if (L.partnerJoined) body = `<p style="margin-bottom:.8rem">Status: ${M().pill('Joined')} ${esc(L.partnerEmail)}</p><div class="btn-row"><button class="btn btn-sm" id="pt-rm">Remove access</button></div>`;
      else if (L.inviteExpires && L.inviteExpires > Date.now()) body = `<p style="margin-bottom:.8rem">Status: ${M().pill('Invited')} ${esc(L.partnerEmail)}</p><p class="hint" style="margin-bottom:.8rem">Waiting for them to open the link. It expires on ${d(L.inviteExpires)}. Lost the link? Create a new one.</p><div id="pt-link"></div><div class="btn-row"><button class="btn btn-sm btn-primary" id="pt-new">Create new link</button><button class="btn btn-sm" id="pt-rm">Cancel invite</button></div>`;
      else body = `<div class="field"><label for="pt-e">Partner's email</label><input id="pt-e" type="email" placeholder="partner@email.com" value="${esc(L.partnerEmail || (w.partner && w.partner.email) || '')}"><div class="hint">Use the email they will log in with. They need their own THEIDO couple account.</div></div><div id="pt-link"></div><div class="btn-row"><button class="btn btn-sm btn-primary" id="pt-inv">Create invite link</button></div>`;
      return `<div class="form-card"><h3 style="font-size:1.3rem;margin-bottom:1rem">Partner access</h3>${body}<p class="hint" style="margin-top:.8rem">Partners share the checklist, budget, guests, calendar and timeline. Vendor chats and bookings stay with the account that sent the enquiry.</p></div>`;
    }
    function partnerWire(root, w) {
      const L = livePlan(), busy = (b, t) => { b.disabled = true; b.textContent = t; };
      const showLink = (url, email) => {
        const msg = `Assalamualaikum! Join our wedding plan on THEIDO so we can plan together. Log in or sign up with ${email}, then open this link: ${url}`;
        $('#pt-link').innerHTML = `<div class="field"><label for="pt-url">Invite link (valid 14 days)</label><input id="pt-url" readonly value="${esc(url)}"></div><div class="btn-row" style="margin-bottom:.6rem"><button class="btn btn-sm" id="pt-copy">Copy link</button><a class="btn btn-sm btn-primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Send on WhatsApp</a></div><p class="hint" style="margin-bottom:.8rem">This link is shown only once. Send it to your partner now.</p>`;
        $('#pt-copy').onclick = () => { const i = $('#pt-url'); i.select(); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast('Link copied.'), () => { document.execCommand('copy'); toast('Link copied.'); }); };
      };
      const make = async (b, email) => {
        busy(b, 'Creating…');
        try { const url = await THEIDO_live.invitePartner(email); w.partner = { email: email, status: 'Invited' }; commit('invited partner ' + email); settings(root); showLink(url, email); }
        catch (e) { toast(e.message); settings(root); }
      };
      const inv = $('#pt-inv'); if (inv) inv.onclick = () => { const e = $('#pt-e').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { toast('Enter a valid email.'); return; } make(inv, e); };
      const nw = $('#pt-new'); if (nw) nw.onclick = () => make(nw, L.partnerEmail);
      const end = async (b, txt, done) => { if (!window.confirm(txt)) return; busy(b, 'Please wait…'); try { await THEIDO_live.endPartner(); toast(done); } catch (e) { toast(e.message); } location.hash = 'p-set'; router.refresh(); };
      const rm = $('#pt-rm'); if (rm) rm.onclick = () => end(rm, L.partnerJoined ? 'Remove your partner from this wedding plan? They will no longer see or edit it.' : 'Cancel this invite? The link will stop working.', L.partnerJoined ? 'Partner access removed.' : 'Invite cancelled.');
      const lv = $('#pt-leave'); if (lv) lv.onclick = () => end(lv, 'Leave this wedding plan? You will no longer see or edit it.', 'You have left the shared plan.');
    }
    function settings(root) {
      const w = W(), me = D().me, pr = w.notifPrefs;
      root.innerHTML = `<div class="set-grid"><form class="form-card" id="st-prof"><h3 style="font-size:1.3rem;margin-bottom:1rem">My profile</h3>
        <div class="row2"><div class="field"><label for="st-b">Bride's full name</label><input id="st-b" value="${esc(w.bride)}"></div><div class="field"><label for="st-g">Groom's full name</label><input id="st-g" value="${esc(w.groom)}"></div></div>
        <div class="row2"><div class="field"><label for="st-bn">Bride's preferred name</label><input id="st-bn" value="${esc(w.brideShort || '')}"></div><div class="field"><label for="st-gn">Groom's preferred name</label><input id="st-gn" value="${esc(w.groomShort || '')}"></div></div>
        <div class="row2"><div class="field"><label for="st-e">Email</label><input id="st-e" type="email" value="${esc(me.email)}"></div><div class="field"><label for="st-p">Phone</label><input id="st-p" value="${esc(me.phone)}"></div></div><button class="btn btn-primary" type="submit">Save Profile</button></form>
        ${livePlan() ? '' : `<div class="form-card"><h3 style="font-size:1.3rem;margin-bottom:1rem">Partner access</h3><p style="margin-bottom:.8rem">Status: ${M().pill(w.partner.status)} ${esc(w.partner.email)}</p>
          <div class="field"><label for="st-pe">Partner's email</label><input id="st-pe" type="email" value="${esc(w.partner.email)}"></div>
          <div class="btn-row"><button class="btn btn-sm btn-primary" id="st-inv">Send invitation</button>${w.partner.status === 'Invited' ? '<button class="btn btn-sm" id="st-acc">Demo: partner accepts</button>' : ''}${w.partner.status === 'Joined' ? '<button class="btn btn-sm" id="st-rm">Remove access</button>' : ''}</div>
          <p class="hint" style="margin-top:.8rem">Partners share the checklist, budget, bookings, guests and timeline. Family or planner access with limited permissions can be added in a later version.</p></div>`}
${livePlan() ? partnerCard(w) : ''}
        <form class="form-card" id="st-np"><h3 style="font-size:1.3rem;margin-bottom:1rem">Notification preferences</h3>
          <label class="chk"><input type="checkbox" data-np="web" checked disabled> Website notifications (always on)</label><label class="chk"><input type="checkbox" data-np="email"${pr.email ? ' checked' : ''}> Email notifications</label>
          <h4 style="margin:.8rem 0 .4rem">Remind me about</h4><label class="chk"><input type="checkbox" data-np="tasks"${pr.tasks ? ' checked' : ''}> Checklist deadlines and overdue tasks</label><label class="chk"><input type="checkbox" data-np="payments"${pr.payments ? ' checked' : ''}> Payment deadlines</label><label class="chk"><input type="checkbox" data-np="bookings"${pr.bookings ? ' checked' : ''}> Vendor booking updates</label><label class="chk"><input type="checkbox" data-np="rsvp"${pr.rsvp ? ' checked' : ''}> RSVP deadline</label>
          <div class="field" style="margin-top:.8rem"><label for="st-rd">RSVP deadline</label><input id="st-rd" type="date" value="${esc(w.rsvpDeadline)}"></div>
          <p class="hint">WhatsApp reminders for couples may be added later, with your consent.</p><button class="btn btn-primary" type="submit">Save Preferences</button></form>
        ${livePlan() ? '' : `<div class="form-card"><h3 style="font-size:1.3rem;margin-bottom:1rem">Demo controls</h3><p class="hint" style="margin-bottom:.8rem">Try the setup wizard as a new couple, or restore the sample data.</p><div class="btn-row"><button class="btn btn-sm" id="st-new">Start a new wedding plan</button><button class="btn btn-sm" id="st-reset">Reset all demo data</button></div></div>`}</div>`;
      $('#st-prof').onsubmit = (e) => { e.preventDefault(); w.bride = $('#st-b').value.trim(); w.groom = $('#st-g').value.trim(); w.brideShort = $('#st-bn').value.trim(); w.groomShort = $('#st-gn').value.trim(); me.email = $('#st-e').value.trim(); me.phone = $('#st-p').value.trim(); commit('updated the couple profile'); toast('Profile saved.'); };
      if (livePlan()) partnerWire(root, w);
      else $('#st-inv').onclick = () => { const e = $('#st-pe').value.trim(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) { toast('Enter a valid email.'); return; } w.partner = { email: e, status: 'Invited' }; commit('invited partner ' + e); toast('Invitation email simulated.'); settings(root); };
      const a = $('#st-acc'); if (a && !livePlan()) a.onclick = () => { w.partner.status = 'Joined'; W().activity.unshift({ at: TD.now(), who: w.groom || 'Partner', what: 'joined the wedding workspace' }); TD.save(); settings(root); };
      const rmv = $('#st-rm'); if (rmv) rmv.onclick = () => { w.partner.status = 'Not invited'; commit('removed partner access'); settings(root); };
      $('#st-np').onsubmit = (e) => { e.preventDefault(); $$('[data-np]').forEach((i) => { if (!i.disabled) pr[i.getAttribute('data-np')] = i.checked; }); w.rsvpDeadline = $('#st-rd').value; commit('updated notification preferences'); toast('Preferences saved.'); };
      if (!livePlan()) $('#st-new').onclick = () => { D().wedding = TD.blankWedding('', '', me.email); TD.save(); location.hash = 'p-journey'; router.refresh(); };
      if (!livePlan()) $('#st-reset').onclick = () => { TD.reset(); location.hash = 'p-over'; location.reload(); };
    }
  };
})();
