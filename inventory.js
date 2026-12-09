(() => {
  'use strict';
  const KEY = 'tdg-inventory-v1';
  const BUCKET = 'inventory-photos';
  const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (value) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0}).format(Number(value) || 0);
  const fields = ['year','make','model','trim','price','mileage','type','color','transmission','drivetrain','fuel','stock','image','description'];
  let client, vehicles = [];
  const form = $('#vehicle-form'), editor = $('#vehicle-editor');
  function notice(message, isError = false) { const el = $('#admin-notice'); el.textContent = message; el.classList.toggle('is-error', isError); }
  function ready() {
    if (!window.supabase || !window.TDG_SUPABASE_URL || !window.TDG_SUPABASE_ANON_KEY) {
      notice('Sign-in is not configured yet. Follow SUPABASE-SETUP.md to connect the secure inventory service.', true);
      $('#sign-in-form').querySelector('button').disabled = true;
      return;
    }
    client = window.supabase.createClient(window.TDG_SUPABASE_URL, window.TDG_SUPABASE_ANON_KEY);
    $('#sign-in-form').addEventListener('submit', signIn);
    $('#sign-out').addEventListener('click', async () => { await client.auth.signOut(); });
    client.auth.onAuthStateChange((_event, session) => { setSession(session); });
    client.auth.getSession().then(({data, error}) => { if (error) notice(error.message, true); else setSession(data.session); });
    $('#add-vehicle').addEventListener('click', () => showEditor());
    $('#cancel-editor').addEventListener('click', () => editor.close());
    editor.querySelector('.dialog-close').addEventListener('click', () => editor.close());
    editor.addEventListener('click', (event) => { if (event.target === editor) editor.close(); });
    $('#admin-search').addEventListener('input', render);
    $('#admin-vehicle-list').addEventListener('click', handleAction);
    form.addEventListener('submit', saveVehicle);
    $('#export-data').addEventListener('click', exportData);
    $('#import-file').addEventListener('change', importData);
  }
  async function signIn(event) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    const {error} = await client.auth.signInWithPassword({email:data.get('email'), password:data.get('password')});
    if (error) notice(`Sign-in failed: ${error.message}`, true);
  }
  async function setSession(session) {
    $('#sign-in-panel').hidden = Boolean(session);
    $('#manager-panel').hidden = !session;
    if (!session) { $('#signed-in-as').textContent = ''; return; }
    $('#signed-in-as').textContent = `Signed in: ${session.user.email}`;
    await loadVehicles();
  }
  async function loadVehicles() {
    notice('Loading shared inventory…');
    const {data, error} = await client.from('vehicles').select('*').order('created_at', {ascending:false});
    if (error) { notice(`Could not load inventory: ${error.message}`, true); return; }
    vehicles = data || []; render(); notice('Inventory is connected and saved securely.');
  }
  function render() {
    const query = ($('#admin-search').value || '').trim().toLowerCase();
    const shown = vehicles.filter(v => `${v.year} ${v.make} ${v.model} ${v.trim || ''} ${v.stock || ''}`.toLowerCase().includes(query));
    $('#admin-vehicle-list').innerHTML = shown.map(v => `<tr><td><strong>${esc(v.year)} ${esc(v.make)} ${esc(v.model)}</strong><small>${esc(v.trim || '')}</small></td><td>${esc(v.stock || '—')}</td><td>${money(v.price)}</td><td>${v.sold ? 'Sold' : 'Available'}</td><td>${v.featured ? 'Yes' : 'No'}</td><td class="row-actions"><button class="button button-outline" data-action="edit" data-id="${esc(v.id)}">Edit</button><button class="button button-outline" data-action="sold" data-id="${esc(v.id)}">${v.sold ? 'Available' : 'Mark sold'}</button><button class="button button-outline" data-action="delete" data-id="${esc(v.id)}">Delete</button></td></tr>`).join('');
    $('#admin-empty').hidden = shown.length > 0;
    $('#admin-stats').innerHTML = `<div><strong>${vehicles.length}</strong><span>Total listings</span></div><div><strong>${vehicles.filter(v => !v.sold).length}</strong><span>Available</span></div><div><strong>${vehicles.filter(v => v.sold).length}</strong><span>Sold</span></div>`;
  }
  function showEditor(vehicle) {
    form.reset(); form.elements.id.value = vehicle?.id || '';
    fields.forEach(name => { if (form.elements[name]) form.elements[name].value = vehicle?.[name] ?? ''; });
    form.elements.featured.checked = Boolean(vehicle?.featured); form.elements.sold.checked = Boolean(vehicle?.sold);
    $('#editor-title').textContent = vehicle ? 'Edit vehicle' : 'Add vehicle'; editor.showModal();
  }
  async function uploadPhoto(file) {
    if (!file) return null;
    if (!ALLOWED_TYPES.includes(file.type)) throw new Error('Choose a JPEG, PNG, or WebP image.');
    if (file.size > MAX_PHOTO_BYTES) throw new Error('Photo must be 8 MB or smaller.');
    const ext = ({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type];
    const path = `${crypto.randomUUID()}.${ext}`;
    const {error} = await client.storage.from(BUCKET).upload(path, file, {contentType:file.type, upsert:false});
    if (error) throw error;
    const {data} = client.storage.from(BUCKET).getPublicUrl(path);
    return data.publicUrl;
  }
  async function saveVehicle(event) {
    event.preventDefault(); const submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try {
      const data = new FormData(form), id = data.get('id') || crypto.randomUUID();
      const image = await uploadPhoto(data.get('photo')) || data.get('image') || null;
      const vehicle = {id, year:Number(data.get('year')), make:String(data.get('make')).trim(), model:String(data.get('model')).trim(), trim:String(data.get('trim')).trim(), price:Number(data.get('price')), mileage:Number(data.get('mileage') || 0), type:data.get('type'), color:String(data.get('color')).trim(), transmission:String(data.get('transmission')).trim(), drivetrain:String(data.get('drivetrain')).trim(), fuel:String(data.get('fuel')).trim(), stock:String(data.get('stock')).trim() || null, image, description:String(data.get('description')).trim(), featured:form.elements.featured.checked, sold:form.elements.sold.checked};
      const {error} = await client.from('vehicles').upsert(vehicle, {onConflict:'id'});
      if (error) throw error;
      editor.close(); notice('Vehicle saved to the shared inventory.'); await loadVehicles();
    } catch (error) { notice(`Could not save vehicle: ${error.message}`, true); }
    finally { submit.disabled = false; }
  }
  async function handleAction(event) {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    const vehicle = vehicles.find(v => v.id === button.dataset.id); if (!vehicle) return;
    try {
      if (button.dataset.action === 'edit') { showEditor(vehicle); return; }
      if (button.dataset.action === 'delete') {
        if (!confirm(`Delete ${vehicle.year} ${vehicle.make} ${vehicle.model}?`)) return;
        const {error} = await client.from('vehicles').delete().eq('id', vehicle.id); if (error) throw error;
      } else {
        const {error} = await client.from('vehicles').update({sold:!vehicle.sold}).eq('id', vehicle.id); if (error) throw error;
      }
      await loadVehicles();
    } catch (error) { notice(`Action failed: ${error.message}`, true); }
  }
  function exportData() { const blob = new Blob([JSON.stringify(vehicles,null,2)], {type:'application/json'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='tdg-inventory.json'; a.click(); URL.revokeObjectURL(url); }
  async function importData(event) {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()); if (!Array.isArray(parsed)) throw new Error('The JSON file must contain an array of vehicles.');
      const rows = parsed.map(v => ({id:String(v.id || crypto.randomUUID()), year:Number(v.year), make:String(v.make || ''), model:String(v.model || ''), trim:String(v.trim || ''), price:Number(v.price || 0), mileage:Number(v.mileage || 0), type:String(v.type || 'Other'), color:String(v.color || ''), transmission:String(v.transmission || ''), drivetrain:String(v.drivetrain || ''), fuel:String(v.fuel || ''), stock:v.stock ? String(v.stock) : null, image:v.image || null, description:String(v.description || ''), featured:Boolean(v.featured), sold:Boolean(v.sold)}));
      if (rows.some(v => !v.make || !v.model || !v.year)) throw new Error('Every vehicle needs a year, make, and model.');
      const {error} = await client.from('vehicles').upsert(rows, {onConflict:'id'}); if (error) throw error;
      notice(`Imported ${rows.length} vehicle(s).`); await loadVehicles();
    } catch (error) { notice(`Import failed: ${error.message}`, true); }
    finally { event.target.value = ''; }
  }
  document.addEventListener('DOMContentLoaded', ready);
})();
