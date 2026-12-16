/* THEIDO real accounts (Supabase Auth). Needs supabase-config.js loaded first. */
(function () {
  var sb = window.sb;
  var DASH = { couple: 'couple-dashboard.html', vendor: 'vendor-dashboard.html', admin: 'admin-dashboard.html' };

  function friendly(err) {
    var m = (err && (err.message || err.error_description || err)) || '';
    m = String(m);
    if (/already registered|already been registered|already exists/i.test(m)) return 'An account with this email already exists. Please log in instead.';
    if (/invalid login credentials/i.test(m)) return 'Wrong username, email or password.';
    if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox.';
    if (/should be different from the old/i.test(m)) return 'Please choose a password you have not used before.';
    if (/password should be at least|weak password/i.test(m)) return 'Please choose a stronger password with at least 8 characters.';
    if (/rate limit|too many/i.test(m)) return 'Too many attempts. Please wait a few minutes and try again.';
    if (/unable to validate email|invalid email/i.test(m)) return 'Please enter a valid email address.';
    if (/database error saving new user/i.test(m)) return 'This username cannot be used. Please choose another.';
    if (/failed to fetch|network/i.test(m)) return 'Cannot reach THEIDO right now. Please check your internet connection.';
    return m || 'Something went wrong. Please try again.';
  }
  function fail(msg) { return { ok: false, error: msg }; }

  async function usernameAvailable(username) {
    var r = await sb.rpc('username_available', { p_username: username });
    if (r.error) throw r.error;
    return r.data === true;
  }

  async function signUp(o) {
    if (!sb) return fail('Accounts are unavailable right now. Please try again later.');
    var email = (o.email || '').trim(), username = (o.username || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.');
    if ((o.password || '').length < 8) return fail('Your password needs at least 8 characters.');
    try {
      if (!(await usernameAvailable(username))) return fail('This username is already taken. Please choose another.');
      var r = await sb.auth.signUp({
        email: email,
        password: o.password,
        options: {
          emailRedirectTo: location.origin + '/login.html',
          data: { username: username, role: o.role === 'vendor' ? 'vendor' : 'couple', full_name: (o.fullName || '').trim() || null }
        }
      });
      if (r.error) return fail(friendly(r.error));
      if (r.data && r.data.user && r.data.user.identities && r.data.user.identities.length === 0) {
        return fail('An account with this email already exists. Please log in instead.');
      }
      return { ok: true, needsConfirm: !r.data.session };
    } catch (e) { return fail(friendly(e)); }
  }

  async function signIn(identifier, password) {
    if (!sb) return fail('Log in is unavailable right now. Please try again later.');
    var who = (identifier || '').trim(), email = who;
    if (!who || !password) return fail('Please enter your email or username and your password.');
    try {
      if (who.indexOf('@') < 0) {
        var r1 = await sb.rpc('email_for_login', { p_username: who });
        if (r1.error) return fail(friendly(r1.error));
        if (!r1.data) return fail('Wrong username, email or password.');
        email = r1.data;
      }
      var r = await sb.auth.signInWithPassword({ email: email, password: password });
      if (r.error) return fail(friendly(r.error));
      var p = await profile();
      if (!p) return fail('Your account profile is missing. Please contact THEIDO support.');
      return { ok: true, profile: p };
    } catch (e) { return fail(friendly(e)); }
  }

  async function profile() {
    if (!sb) return null;
    var s = await sb.auth.getSession();
    var user = s.data && s.data.session && s.data.session.user;
    if (!user) return null;
    var r = await sb.from('profiles').select('id, username, email, role, full_name, phone').eq('id', user.id).maybeSingle();
    return r.data || null;
  }

  async function signOut() {
    if (sb) await sb.auth.signOut();
    try { localStorage.removeItem('theido_vendor_account'); } catch (e) {}
    try { if (window.TD) TD.reset(); } catch (e) {}
    location.href = 'index.html';
  }

  /* Keep the demo dashboards in step with the real account for now */
  function syncDemo(p) {
    if (!p || !window.TD) return;
    try {
      var db = TD.db();
      db.session.role = p.role;
      if (p.role === 'admin') db.session.adminName = p.username;
      if (p.role === 'couple') { if (p.full_name) { db.me.name = p.full_name; db.me.first = p.full_name.split(' ')[0]; } db.me.email = p.email; db.me.phone = p.phone || ''; }
      TD.save();
    } catch (e) {}
  }

  /* Header. Show My Account and Log Out when logged in */
  async function updateHeader() {
    var p = await profile();
    if (!p) return;
    syncDemo(p);
    /* Real accounts: the bell shows their real notifications, never the samples */
    startNotifs(p);
    var link = document.querySelector('#site-header .nav-links a[href="login.html"]');
    if (link) {
      link.textContent = 'My Account';
      link.setAttribute('href', DASH[p.role] || DASH.couple);
      var li = document.createElement('li');
      li.innerHTML = '<a href="#" id="nav-logout">Log Out</a>';
      link.parentNode.parentNode.insertBefore(li, link.parentNode.nextSibling);
      li.firstChild.addEventListener('click', function (e) { e.preventDefault(); signOut(); });
    }
    var tab = document.querySelector('.tabbar a[href="login.html"]');
    if (tab) tab.setAttribute('href', DASH[p.role] || DASH.couple);
  }

  /* Forgot password. Always shows the same message, so nobody can test which accounts exist */
  async function sendReset(identifier) {
    var who = (identifier || '').trim(), email = who;
    if (!sb || !who) return;
    if (who.indexOf('@') < 0) {
      var r = await sb.rpc('email_for_login', { p_username: who });
      email = r.data || null;
    }
    if (email) await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/reset-password.html' });
  }
  function forgotModal() {
    var T = window.THEIDO; if (!T) return;
    var pre = (document.getElementById('email') || {}).value || '';
    T.modal('<h3>Reset your password</h3><p style="margin:.4rem 0 1rem">Enter your email or username. We will email you a link to set a new password.</p>' +
      '<form id="fp-form"><div class="field"><label for="fp-who">Email or username</label><input id="fp-who" type="text" autocapitalize="none" required value="' + T.esc(pre) + '"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">Send Reset Link</button></form>');
    document.getElementById('fp-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Sending…';
      sendReset(document.getElementById('fp-who').value).catch(function () {}).then(function () {
        T.modal('<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#9993;</div><h3>Check your email</h3><p style="margin:.6rem 0">If that account exists, a reset link is on its way. Check your Spam folder too.</p><p class="hint">The link works once and expires after a short time.</p></div>');
      });
    });
  }
  var fl = document.getElementById('forgot-link');
  if (fl) fl.addEventListener('click', function (e) { e.preventDefault(); forgotModal(); });

  /* Reset page. The link from the email logs the person in for this one purpose */
  if (document.body.getAttribute('data-page') === 'reset') {
    var form = document.getElementById('reset-form'), note = document.getElementById('reset-note'), shown = false;
    var show = function () { if (shown) return; shown = true; note.textContent = 'Choose a new password for your THEIDO account.'; form.style.display = ''; };
    if (sb) {
      sb.auth.onAuthStateChange(function (ev, session) { if ((ev === 'PASSWORD_RECOVERY' || ev === 'SIGNED_IN') && session) show(); });
      setTimeout(function () {
        sb.auth.getSession().then(function (s) {
          if (s.data && s.data.session) show();
          else if (!shown) note.innerHTML = 'This reset link is not valid or has expired. <a href="login.html" style="color:var(--gold-t);font-weight:600">Request a new one</a> from the log in page.';
        });
      }, 1500);
    } else note.textContent = 'Password reset is unavailable right now. Please try again later.';
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var p1 = form.password.value, p2 = form.confirm.value, err = document.getElementById('reset-err'), b = form.querySelector('button');
      if (p1.length < 8) { err.textContent = 'Your password needs at least 8 characters.'; return; }
      if (p1 !== p2) { err.textContent = 'The passwords do not match.'; return; }
      b.disabled = true; b.textContent = 'Saving…'; err.textContent = '';
      var r = await sb.auth.updateUser({ password: p1 });
      if (r.error) { b.disabled = false; b.textContent = 'Save New Password'; err.textContent = friendly(r.error); return; }
      var p = await profile();
      document.getElementById('reset-card').innerHTML = '<div class="center"><div style="font-size:2.4rem;color:var(--sage-d)">&#10003;</div><h3>Password updated</h3><p style="margin:.6rem 0 1.2rem">You are now logged in with your new password.</p><a class="btn btn-primary" href="' + (p ? (DASH[p.role] || 'index.html') : 'login.html') + '">Continue</a></div>';
    });
  }

  /* Name for greetings. Couples: the preferred names from their wedding plan, e.g. "Aimy & Aiman" */
  async function greetName(p) {
    var first = function (full, pref) { return String(pref || '').trim() || String(full || '').trim().split(/\s+/)[0] || ''; };
    if (p && p.role === 'couple' && sb) {
      try {
        var r = await sb.from('planners').select('data,partner_id').or('owner_id.eq.' + p.id + ',partner_id.eq.' + p.id);
        var rows = r.data || [];
        var row = rows.filter(function (x) { return x.partner_id === p.id; })[0] || rows[0];
        var w = row && row.data;
        if (w && w.setupDone && (w.bride || w.groom)) {
          var b = first(w.bride, w.brideShort), g = first(w.groom, w.groomShort);
          if (b && g) return b + ' & ' + g;
          if (b || g) return b || g;
        }
      } catch (e) {}
    }
    return p ? (first(p.full_name) || p.username) : '';
  }

  /* ---------- notifications (bell) ---------- */
  var notifUser = null;
  function bellRefresh() { if (window.THEIDO && THEIDO.refreshBell) THEIDO.refreshBell(); }
  async function loadNotifs() {
    if (!sb || !notifUser || !window.TD) return;
    var r = await sb.from('notifications').select('*').order('created_at', { ascending: false }).limit(50);
    if (r.error) return;
    var db = TD.db();
    /* Keep the planner's own reminders (checklist, payments, appointments) made in this browser */
    var keep = (db.notifs || []).filter(function (n) { return !n.dbn && /reminder/i.test(n.type || ''); });
    db.notifs = keep.concat((r.data || []).map(function (n) {
      return { id: 'DBN' + n.id, dbId: n.id, dbn: true, aud: '*', type: n.type, title: n.title, body: n.body || '', link: n.link || '', at: new Date(n.created_at).getTime(), read: !!n.read_at, channels: ['web'] };
    }));
    db.waLog = [];
    TD.save(); bellRefresh();
    if (/notif/.test(location.hash)) window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  function markRead(ids) {
    if (!ids.length) return;
    sb.from('notifications').update({ read_at: new Date().toISOString() }).in('id', ids).is('read_at', null).then(function () {});
  }
  function startNotifs(p) {
    if (!window.TD || notifUser) return;
    notifUser = p;
    /* Every audience (couple, vendor, admin) sees the same personal list */
    TD.notifsFor = function () {
      return (TD.db().notifs || []).filter(function (n) { return n.dbn || /reminder/i.test(n.type || ''); }).sort(function (a, b) { return b.at - a.at; });
    };
    document.addEventListener('click', function (e) {
      var it = e.target.closest && e.target.closest('[data-nid^="DBN"]');
      if (it) { markRead([+it.getAttribute('data-nid').slice(3)]); return; }
      if (e.target.id === 'bd-all' || e.target.id === 'nl-all') {
        markRead((TD.db().notifs || []).filter(function (n) { return n.dbn; }).map(function (n) { return n.dbId; }));
      }
    }, true);
    loadNotifs();
    setInterval(function () { if (!document.hidden) loadNotifs(); }, 30000);
  }

  window.THEIDO_auth = {
    greetName: greetName,
    ready: !!sb,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    profile: profile,
    syncDemo: syncDemo,
    dashboardFor: function (role) { return DASH[role] || DASH.couple; }
  };

  /* Lock pages to the right role. Each dashboard only opens for its own role.
     Real data is still protected by the database rules, this just stops the wrong person seeing a page. */
  /* Partner invite link: remember it through login, sign up and email confirmation */
  try { var jt = new URLSearchParams(location.search).get('join'); if (jt && /^P[0-9a-f]{32}$/.test(jt)) localStorage.setItem('theido_join', jt); } catch (e) {}

  (function () {
    var pg = location.pathname.split('/').pop();
    var has = false; try { has = !!localStorage.getItem('theido_join'); } catch (e) {}
    if (!has || (pg !== 'login.html' && pg !== 'register.html')) return;
    var show = function () {
      var f = document.getElementById('auth-form'); if (!f || document.getElementById('join-note')) return;
      var n = document.createElement('p'); n.id = 'join-note'; n.className = 'hint';
      n.style.cssText = 'background:var(--k-soft,#f6efe4);border-radius:10px;padding:.7rem .9rem;margin:0 0 1rem';
      n.textContent = 'Your partner invited you to their wedding plan. ' + (pg === 'login.html' ? 'Log in' : 'Sign up as a couple') + ' with the email they invited, and you will join their plan after logging in.';
      f.parentNode.insertBefore(n, f);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', show); else show();
  })();

  var LOCK = { couple: 'couple', vendorDash: 'vendor', admin: 'admin', checkout: 'couple' };
  var need = LOCK[document.body.getAttribute('data-page')];
  if (need) {
    document.body.style.visibility = 'hidden';
    (async function () {
      var p = null;
      try { p = await profile(); } catch (e) {}
      var here = location.pathname.split('/').pop() + location.search + location.hash;
      if (!p) {
        location.replace('login.html?' + (need === 'vendor' ? 'as=vendor&' : '') + 'next=' + encodeURIComponent(here));
        return;
      }
      if (p.role !== need) {
        location.replace(DASH[p.role] || 'index.html');
        return;
      }
      syncDemo(p);
      document.body.style.visibility = '';
    })();
  }

  if (sb) {
    if (document.readyState === 'complete') updateHeader();
    else window.addEventListener('load', updateHeader);
  }
})();
