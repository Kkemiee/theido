/* THEIDO approved vendors from Supabase, shown next to the sample listings.
   Load after data.js and before script.js. Only approved vendors are visible (database rule). */
(function () {
  var sb = window.sb;
  function timeout(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  async function load() {
    if (!sb || !window.VENDORS) return;
    var r = await sb.from('vendors')
      .select('id, name, category, description, address, instagram, facebook, tiktok, website, logo_url, cover_url, created_at, vendor_areas(state, district)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });
    if (r.error || !r.data) return;
    r.data.forEach(function (v) {
      var areas = (v.vendor_areas || []).slice().sort(function (a, b) { return (a.state + a.district).localeCompare(b.state + b.district); });
      var first = areas[0] || { state: '', district: '' };
      if (VENDORS.some(function (x) { return x.id === v.id; })) return;
      VENDORS.push({
        id: v.id, live: true, featured: 0,
        name: v.name, cat: v.category, desc: v.description || '',
        state: first.state, district: first.district, areas: areas,
        services: [], address: v.address || '',
        ig: v.instagram, fb: v.facebook, tt: v.tiktok, web: v.website, logo: v.logo_url, cover: v.cover_url
      });
    });
  }
  /* script.js waits for this (at most 4 seconds) before drawing vendor pages */
  (window.THEIDO_waits = window.THEIDO_waits || []).push(Promise.race([load().catch(function () {}), timeout(4000)]));
})();
