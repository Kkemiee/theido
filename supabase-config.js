/* THEIDO connection to Supabase.
   Only the Project URL and the publishable key belong here. They are safe to be public.
   Never put the secret key or the database password in any website file. */
(function () {
  var SUPABASE_URL = 'https://wsetdywuqcztpxquyetk.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_ZRxRVPp8pBqmG6DR2bC2OA_YVF8eWWY';
  if (window.supabase && window.supabase.createClient) {
    window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  } else {
    window.sb = null;
    console.warn('THEIDO: Supabase library did not load.');
  }
})();
