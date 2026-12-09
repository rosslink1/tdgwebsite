(() => {
  'use strict';
  const KEY = 'tdg-inventory-v1';
  if (!window.supabase || !window.TDG_SUPABASE_URL || !window.TDG_SUPABASE_ANON_KEY) return;
  const client = window.supabase.createClient(window.TDG_SUPABASE_URL, window.TDG_SUPABASE_ANON_KEY);
  async function sync() {
    const {data, error} = await client.from('vehicles').select('*').order('created_at', {ascending:false});
    if (error) { console.warn('TDG shared inventory could not be loaded:', error.message); return; }
    try { localStorage.setItem(KEY, JSON.stringify(data || [])); window.dispatchEvent(new StorageEvent('storage', {key:KEY})); }
    catch (error) { console.warn('TDG inventory could not be refreshed:', error); }
  }
  sync();
  client.channel('public-vehicle-inventory').on('postgres_changes', {event:'*', schema:'public', table:'vehicles'}, sync).subscribe();
})();
