(() => {
  'use strict';
  const KEY='tdg-inventory-v1';
  if(!window.supabase||!window.TDG_SUPABASE_URL||!window.TDG_SUPABASE_ANON_KEY)return;
  const styles=document.createElement('link');styles.rel='stylesheet';styles.href='vehicle-photos.css?v=landscape-photos-50';document.head.append(styles);
  const client=window.supabase.createClient(window.TDG_SUPABASE_URL,window.TDG_SUPABASE_ANON_KEY);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
  function showGallery(vehicle){
    const dialog=document.querySelector('#vehicle-dialog'),content=document.querySelector('#vehicle-dialog-content');if(!dialog||!content)return;
    const photos=Array.isArray(vehicle.image_urls)&&vehicle.image_urls.length?vehicle.image_urls:(vehicle.image?[vehicle.image]:[]);
    const images=photos.map(url=>`<img class="dialog-image" loading="lazy" src="${esc(url)}" alt="${esc(`${vehicle.year} ${vehicle.make} ${vehicle.model}`)} photo">`).join('');
    const facts=[['Mileage',`${Number(vehicle.mileage||0).toLocaleString()} mi`],['Body style',vehicle.type||'—'],['Exterior',vehicle.color||'—'],['Transmission',vehicle.transmission||'—'],['Drivetrain',vehicle.drivetrain||'—'],['Fuel',vehicle.fuel||'—'],['Stock number',vehicle.stock||'—']];
    content.innerHTML=`<div class="tdg-photo-gallery">${images}</div><div class="dialog-content"><p class="eyebrow">${esc(vehicle.year)} ${esc(vehicle.trim||'')}</p><h2>${esc(vehicle.make)} ${esc(vehicle.model)}</h2><strong class="dialog-price">${money(vehicle.price)}</strong><div class="vehicle-facts">${facts.map(([k,v])=>`<div><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div><p>${esc(vehicle.description||'Contact us for more information about this vehicle.')}</p><a class="button button-dark" href="#contact" onclick="document.querySelector('#vehicle-dialog').close()">Ask us about this vehicle</a></div>`;
    dialog.showModal();
  }
  const grid=document.querySelector('#vehicle-grid');
  grid?.addEventListener('click',event=>{
    const card=event.target.closest('.vehicle-card');if(!card)return;
    let rows=[];try{rows=JSON.parse(localStorage.getItem(KEY)||'[]');}catch{}
    const vehicle=rows.find(v=>String(v.id)===card.dataset.id);if(!vehicle)return;
    event.preventDefault();event.stopImmediatePropagation();showGallery(vehicle);
  },true);
  async function sync(){
    const {data,error}=await client.from('vehicles').select('*').order('created_at',{ascending:false});
    if(error){console.warn('TDG shared inventory could not be loaded:',error.message);return;}
    try{
      const rows=(data||[]).map(v=>({...v,image_urls:Array.isArray(v.image_urls)?v.image_urls:(v.image?[v.image]:[]),image:v.image||(Array.isArray(v.image_urls)?v.image_urls[0]:null)}));
      localStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new StorageEvent('storage',{key:KEY}));
    }catch(error){console.warn('TDG inventory could not be refreshed:',error);}
  }
  sync();client.channel('public-vehicle-inventory').on('postgres_changes',{event:'*',schema:'public',table:'vehicles'},sync).subscribe();
})();
