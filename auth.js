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
      if (p.role === 'couple' && p.full_name) { db.me.name = p.full_name; db.me.first = p.full_name.split(' ')[0]; db.me.email = p.email; }
      TD.save();
    } catch (e) {}
  }

  /* Header. Show My Account and Log Out when logged in */
  async function updateHeader() {
    var p = await profile();
    if (!p) return;
    syncDemo(p);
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

  window.THEIDO_auth = {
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
