(() => {
  'use strict';
  const KEY = 'tdg-inventory-v1';
  const BUCKET = 'inventory-photos';
  const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
  const MAX_PHOTOS = 50;
  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const $ = (selector) => document.querySelector(selector);
  const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = (value) => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0}).format(Number(value) || 0);
  const fields = ['year','make','model','trim','price','mileage','type','color','transmission','drivetrain','fuel','stock','vin','image','description'];
  let client, vehicles = [];
  const form = $('#vehicle-form'), editor = $('#vehicle-editor');

  function makeId() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    if (globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(16); globalThis.crypto.getRandomValues(bytes);
      bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
      const hex = [...bytes].map(b => b.toString(16).padStart(2,'0')).join('');
      return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    }
    return `tdg-${Date.now()}-${Math.random().toString(36).slice(2,12)}`;
  }
  function notice(message, isError = false) { const el=$('#admin-notice'); el.textContent=message; el.classList.toggle('is-error',isError); }
  function updatePhotoCount() {
    const input=form.elements.photo, counter=$('#photo-count'), save=form.querySelector('[type=submit]');
    const count=input?.files?.length||0, over=count>MAX_PHOTOS;
    if(counter){counter.textContent=over?`Selected ${count} photos — maximum is ${MAX_PHOTOS}. Remove ${count-MAX_PHOTOS} photo(s) before saving.`:`${count} of ${MAX_PHOTOS} photos selected.`;counter.classList.toggle('is-error',over);counter.setAttribute('role',over?'alert':'status');}
    if(input)input.setAttribute('aria-invalid',String(over));
    if(save)save.disabled=over;
    return !over;
  }
  function ready() {
    if (!window.supabase || !window.TDG_SUPABASE_URL || !window.TDG_SUPABASE_ANON_KEY) {
      notice('Sign-in is not configured yet. Follow SUPABASE-SETUP.md to connect the secure inventory service.',true);
      $('#sign-in-form').querySelector('button').disabled=true; return;
    }
    client=window.supabase.createClient(window.TDG_SUPABASE_URL,window.TDG_SUPABASE_ANON_KEY);
    $('#sign-in-form').addEventListener('submit',signIn);
    $('#sign-out').addEventListener('click',async()=>{await client.auth.signOut();});
    client.auth.onAuthStateChange((_event,session)=>{setSession(session);});
    client.auth.getSession().then(({data,error})=>{if(error)notice(error.message,true);else setSession(data.session);});
    $('#add-vehicle').addEventListener('click',()=>showEditor());
    $('#cancel-editor').addEventListener('click',()=>editor.close());
    editor.querySelector('.dialog-close').addEventListener('click',()=>editor.close());
    editor.addEventListener('click',event=>{if(event.target===editor)editor.close();});
    $('#admin-search').addEventListener('input',render);
    $('#admin-vehicle-list').addEventListener('click',handleAction);
    form.addEventListener('submit',saveVehicle);
    form.elements.photo.addEventListener('change',updatePhotoCount);
    $('#export-data').addEventListener('click',exportData);
    $('#export-csv').addEventListener('click',exportCsv);
    $('#import-file').addEventListener('change',importData);
  }
  async function signIn(event) {
    event.preventDefault();const data=new FormData(event.currentTarget);
    const {error}=await client.auth.signInWithPassword({email:data.get('email'),password:data.get('password')});
    if(error)notice(`Sign-in failed: ${error.message}`,true);
  }
  async function setSession(session) {
    $('#sign-in-panel').hidden=Boolean(session);$('#manager-panel').hidden=!session;
    if(!session){$('#signed-in-as').textContent='';return;}
    $('#signed-in-as').textContent=`Signed in: ${session.user.email}`;await loadVehicles();
  }
  async function loadVehicles() {
    notice('Loading shared inventory…');
    const {data,error}=await client.from('vehicles').select('*').order('created_at',{ascending:false});
    if(error){notice(`Could not load inventory: ${error.message}`,true);return;}
    vehicles=data||[];render();notice('Inventory is connected and saved securely.');
  }
  function render() {
    const query=($('#admin-search').value||'').trim().toLowerCase();
    const shown=vehicles.filter(v=>`${v.year} ${v.make} ${v.model} ${v.trim||''} ${v.stock||''} ${v.vin||''}`.toLowerCase().includes(query));
    $('#admin-vehicle-list').innerHTML=shown.map(v=>{
      const link=new URL(`vehicle.html?id=${encodeURIComponent(v.id)}`,location.href).href;
      return `<tr><td><strong>${esc(v.year)} ${esc(v.make)} ${esc(v.model)}</strong><small>${esc(v.trim||'')}</small></td><td>${esc(v.stock||'—')}</td><td>${esc(v.vin||'—')}</td><td><a class="button button-outline" href="${esc(link)}" target="_blank" rel="noopener">Open URL</a></td><td>${money(v.price)}</td><td>${v.sold?'Sold':'Available'}</td><td>${v.featured?'Yes':'No'}</td><td class="row-actions"><button class="button button-outline" data-action="edit" data-id="${esc(v.id)}">Edit</button><button class="button button-outline" data-action="sold" data-id="${esc(v.id)}">${v.sold?'Available':'Mark sold'}</button><button class="button button-outline" data-action="delete" data-id="${esc(v.id)}">Delete</button></td></tr>`;
    }).join('');
    $('#admin-empty').hidden=shown.length>0;
    $('#admin-stats').innerHTML=`<div><strong>${vehicles.length}</strong><span>Total listings</span></div><div><strong>${vehicles.filter(v=>!v.sold).length}</strong><span>Available</span></div><div><strong>${vehicles.filter(v=>v.sold).length}</strong><span>Sold</span></div>`;
  }
  function showEditor(vehicle) {
    form.reset();form.elements.id.value=vehicle?.id||'';
    fields.forEach(name=>{if(form.elements[name])form.elements[name].value=vehicle?.[name]??'';});
    form.elements.featured.checked=Boolean(vehicle?.featured);form.elements.sold.checked=Boolean(vehicle?.sold);
    const fileInput=form.elements.photo;if(fileInput){fileInput.value='';fileInput.multiple=true;fileInput.accept='image/jpeg,image/png,image/webp';}
    updatePhotoCount();$('#editor-title').textContent=vehicle?'Edit vehicle':'Add vehicle';editor.showModal();
  }
  async function uploadPhotos(files) {
    const urls=[];
    for(let i=0;i<files.length;i++){
      const file=files[i];
      if(!ALLOWED_TYPES.includes(file.type))throw new Error(`${file.name}: choose JPEG, PNG, or WebP photos.`);
      if(file.size>MAX_PHOTO_BYTES)throw new Error(`${file.name}: each photo must be 8 MB or smaller.`);
      const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[file.type],path=`${makeId()}.${ext}`;
      const {error}=await client.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
      if(error)throw new Error(`Upload failed for ${file.name}: ${error.message}`);
      urls.push(client.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
      notice(`Uploading photos… ${i+1} of ${files.length}`);
    }
    return urls;
  }
  async function saveVehicle(event) {
    event.preventDefault();
    // Validate the selection before changing button state or starting uploads; keep entered fields intact on errors.
    if(!updatePhotoCount()) { notice(`You selected more than ${MAX_PHOTOS} photos. Remove some; your vehicle details are still here.`,true);return; }
    const submit=form.querySelector('[type=submit]');submit.disabled=true;submit.textContent='Saving…';
    try {
      const data=new FormData(form),id=data.get('id')||makeId(),files=Array.from(form.elements.photo?.files||[]);
      for(const file of files){if(!ALLOWED_TYPES.includes(file.type))throw new Error(`${file.name}: choose JPEG, PNG, or WebP photos.`);if(file.size>MAX_PHOTO_BYTES)throw new Error(`${file.name}: each photo must be 8 MB or smaller.`);}
      const existing=vehicles.find(v=>String(v.id)===String(id));
      const uploaded=files.length?await uploadPhotos(files):null;
      let imageUrls=uploaded||existing?.image_urls||[];
      const imageField=String(data.get('image')||'').trim();
      if(!uploaded&&imageField&&(!imageUrls.length||imageUrls[0]!==imageField))imageUrls=[imageField];
      if(!imageUrls.length&&imageField)imageUrls=[imageField];
      const vehicle={id,year:Number(data.get('year')),make:String(data.get('make')).trim(),model:String(data.get('model')).trim(),trim:String(data.get('trim')).trim(),price:Number(data.get('price')),mileage:Number(data.get('mileage')||0),type:data.get('type'),color:String(data.get('color')).trim(),transmission:String(data.get('transmission')).trim(),drivetrain:String(data.get('drivetrain')).trim(),fuel:String(data.get('fuel')).trim(),stock:String(data.get('stock')).trim()||null,vin:String(data.get('vin')).trim().toUpperCase()||null,image:imageUrls[0]||imageField||null,image_urls:imageUrls,description:String(data.get('description')).trim(),featured:form.elements.featured.checked,sold:form.elements.sold.checked};
      const {error}=await client.from('vehicles').upsert(vehicle,{onConflict:'id'});
      if(error){
        if(/\bvin\b|vin.*column|column.*vin/i.test(error.message))throw new Error('VIN support is incomplete. In Supabase SQL Editor, run supabase/vin-migration.sql, then retry.');
        if(/image_urls|column/i.test(error.message))throw new Error('Photo gallery setup is incomplete. In Supabase SQL Editor, run supabase/photo-gallery-migration.sql, then retry.');
        throw error;
      }
      if(editor.open)editor.close();
      form.reset();updatePhotoCount();notice('Vehicle saved successfully.');
      await loadVehicles();
    } catch(error) { notice(`Could not save vehicle: ${error.message} Your entered vehicle details have been kept; correct the issue and try again.`,true); }
    finally { submit.textContent='Save vehicle';updatePhotoCount(); }
  }
  async function handleAction(event) {
    const button=event.target.closest('button[data-action]');if(!button)return;
    const vehicle=vehicles.find(v=>String(v.id)===button.dataset.id);if(!vehicle)return;
    try {
      if(button.dataset.action==='edit'){showEditor(vehicle);return;}
      if(button.dataset.action==='delete'){
        if(!confirm(`Delete ${vehicle.year} ${vehicle.make} ${vehicle.model}?`))return;
        const {error}=await client.from('vehicles').delete().eq('id',vehicle.id);if(error)throw error;
      } else {const {error}=await client.from('vehicles').update({sold:!vehicle.sold}).eq('id',vehicle.id);if(error)throw error;}
      await loadVehicles();
    } catch(error) { notice(`Action failed: ${error.message}`,true); }
  }
  function exportData(){
    const rows=vehicles.map(v=>({...v,link:new URL(`vehicle.html?id=${encodeURIComponent(v.id)}`,location.href).href}));
    const blob=new Blob([JSON.stringify(rows,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tdg-inventory.json';a.click();URL.revokeObjectURL(url);
  }
  function exportCsv(){
    const headers=['id','link','title','description','image_link','additional_image_link','availability','condition','price','brand','model','vin','color','vehicle_type','mileage','transmission','drivetrain','fuel','stock','year','trim','featured','sold'];
    const rows=vehicles.map(v=>{
      const imageUrls=Array.isArray(v.image_urls)?v.image_urls:(v.image?[v.image]:[]);
      const values={
        id:v.id,
        link:new URL(`vehicle.html?id=${encodeURIComponent(v.id)}`,location.href).href,
        title:[v.year,v.make,v.model,v.trim].filter(Boolean).join(' '),
        description:v.description||`Used ${[v.year,v.make,v.model,v.trim].filter(Boolean).join(' ')} at Texas Dealer Group.`,
        image_link:v.image||imageUrls[0]||'',
        additional_image_link:imageUrls.slice(1).join('|'),
        availability:v.sold?'out of stock':'in stock',
        condition:'used',
        price:`${Number(v.price||0)} USD`,
        brand:v.make||'',
        model:v.model||'',
        vin:v.vin||'',
        color:v.color||'',
        vehicle_type:v.type||'',
        mileage:`${Number(v.mileage||0)} mi`,
        transmission:v.transmission||'',
        drivetrain:v.drivetrain||'',
        fuel:v.fuel||'',
        stock:v.stock||'',
        year:v.year,
        trim:v.trim||'',
        featured:Boolean(v.featured),
        sold:Boolean(v.sold)
      };
      return headers.map(h=>csvValue(values[h]));
    });
    const csv='\uFEFF'+[headers.join(','),...rows.map(row=>row.join(','))].join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='tdg-merchant-center-inventory.csv';a.click();URL.revokeObjectURL(url);
  }
  function csvValue(value){
    const text=String(value??'');
    return /[",\r\n]/.test(text)?`"${text.replace(/"/g,'""')}"`:text;
  }
  async function importData(event) {
    const file=event.target.files?.[0];if(!file)return;
    try {
      const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed))throw new Error('The JSON file must contain an array of vehicles.');
      const rows=parsed.map(v=>({id:String(v.id||makeId()),year:Number(v.year),make:String(v.make||''),model:String(v.model||''),trim:String(v.trim||''),price:Number(v.price||0),mileage:Number(v.mileage||0),type:String(v.type||'Other'),color:String(v.color||''),transmission:String(v.transmission||''),drivetrain:String(v.drivetrain||''),fuel:String(v.fuel||''),stock:v.stock?String(v.stock):null,vin:v.vin?String(v.vin).trim().toUpperCase():null,image:v.image||null,image_urls:Array.isArray(v.image_urls)?v.image_urls:(v.image?[v.image]:[]),description:String(v.description||''),featured:Boolean(v.featured),sold:Boolean(v.sold)}));
      if(rows.some(v=>!v.make||!v.model||!v.year))throw new Error('Every vehicle needs a year, make, and model.');
      const {error}=await client.from('vehicles').upsert(rows,{onConflict:'id'});if(error)throw error;
      notice(`Imported ${rows.length} vehicle(s).`);await loadVehicles();
    } catch(error) { notice(`Import failed: ${error.message}`,true); }
    finally { event.target.value=''; }
  }
  document.addEventListener('DOMContentLoaded',ready);
})();
