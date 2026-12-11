(() => {
  'use strict';
  const KEY='tdg-inventory-v1';
  const FALLBACK_IMAGE='https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80';
  const root=document.querySelector('#vehicle-detail');
  const params=new URLSearchParams(location.search);
  const vehicleId=params.get('id')||params.get('vehicle')||params.get('vin')||params.get('stock');
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);

  function cachedVehicle(){
    try{
      const rows=JSON.parse(localStorage.getItem(KEY)||'[]');
      return rows.find(v=>String(v.id)===String(vehicleId)||(params.has('vin')&&String(v.vin||'').toUpperCase()===String(vehicleId).toUpperCase()) || (params.has('stock')&&String(v.stock||'')===String(vehicleId)));
    }catch{return null;}
  }

  function setMeta(vehicle){
    const title=`${vehicle.year||''} ${vehicle.make||''} ${vehicle.model||''}`.trim();
    document.title=`${title} | Texas Dealer Group`;
    document.querySelector('meta[name="description"]').content=`${title} for $${Number(vehicle.price||0).toLocaleString()} at Texas Dealer Group in Alvin, Texas.${vehicle.vin?' VIN: '+vehicle.vin:''}`;
    const canonical=document.querySelector('link[rel="canonical"]');
    const url=new URL(`vehicle.html?id=${encodeURIComponent(vehicle.id)}`,location.href).href;
    canonical.href=url;
    let ld=document.querySelector('#vehicle-jsonld');
    if(!ld){ld=document.createElement('script');ld.id='vehicle-jsonld';ld.type='application/ld+json';document.head.append(ld);}
    ld.textContent=JSON.stringify({
      '@context':'https://schema.org','@type':'Vehicle',name:title,
      brand:vehicle.make||undefined,model:vehicle.model||undefined,vehicleModelDate:vehicle.year||undefined,
      mileageFromOdometer:{'@type':'QuantitativeValue',value:Number(vehicle.mileage||0),unitCode:'SMI'},
      vehicleIdentificationNumber:vehicle.vin||undefined,
      offers:{'@type':'Offer',price:Number(vehicle.price||0),priceCurrency:'USD',availability:vehicle.sold?'https://schema.org/OutOfStock':'https://schema.org/InStock',url},
      image:Array.isArray(vehicle.image_urls)&&vehicle.image_urls.length?vehicle.image_urls:(vehicle.image?[vehicle.image]:undefined)
    });
  }

  function renderNotFound(){
    root.innerHTML='<div class="empty-state"><h2>Vehicle unavailable</h2><p>This vehicle may have sold or the link is no longer active.</p><a class="button button-dark" href="index.html#inventory">Browse available vehicles</a></div>';
  }

  function render(vehicle){
    if(!vehicle){renderNotFound();return;}
    setMeta(vehicle);
    const urls=Array.isArray(vehicle.image_urls)&&vehicle.image_urls.length?vehicle.image_urls:(vehicle.image?[vehicle.image]:[]);
    const photos=urls.length?urls:[FALLBACK_IMAGE];
    const gallery=photos.map((url,index)=>`<a class="tdg-gallery-photo" href="${esc(url)}" target="_blank" rel="noopener" aria-label="Open vehicle photo ${index+1} in a new tab"><img class="dialog-image" src="${esc(url)}" alt="${esc(`${vehicle.year||''} ${vehicle.make||''} ${vehicle.model||''}, photo ${index+1}`)}"></a>`).join('');
    const facts=[
      ['Mileage',`${Number(vehicle.mileage||0).toLocaleString()} mi`],
      ['Body style',vehicle.type||'—'],['Exterior',vehicle.color||'—'],
      ['Transmission',vehicle.transmission||'—'],['Drivetrain',vehicle.drivetrain||'—'],
      ['Fuel',vehicle.fuel||'—'],['Stock number',vehicle.stock||'—'],['VIN',vehicle.vin||'—']
    ];
    root.innerHTML=`<article class="vehicle-page-card"><div class="tdg-photo-gallery">${gallery}</div><div class="dialog-content"><p class="eyebrow">${esc(vehicle.year||'')} ${esc(vehicle.trim||'')}</p><h1>${esc(vehicle.make||'')} ${esc(vehicle.model||'')}</h1><strong class="vehicle-price">${money(vehicle.price)}</strong><div class="dialog-facts">${facts.map(([k,v])=>`<div><small>${esc(k)}</small><strong>${esc(v)}</strong></div>`).join('')}</div><p class="dialog-description">${esc(vehicle.description||'Contact us for more information about this vehicle.')}</p><a class="button button-dark" href="index.html#contact">Ask us about this vehicle</a></div></article>`;
  }

  async function load(){
    const cached=cachedVehicle();
    if(cached)render(cached);
    if(!vehicleId){renderNotFound();return;}
    if(!window.supabase||!window.TDG_SUPABASE_URL||!window.TDG_SUPABASE_ANON_KEY)return;
    try{
      const client=window.supabase.createClient(window.TDG_SUPABASE_URL,window.TDG_SUPABASE_ANON_KEY);
      let query=client.from('vehicles').select('*');
      if(params.has('vin'))query=query.eq('vin',vehicleId);
      else if(params.has('stock'))query=query.eq('stock',vehicleId);
      else query=query.eq('id',vehicleId);
      const {data,error}=await query.maybeSingle();
      if(error)throw error;
      if(data){render(data);}
      else if(!cached)renderNotFound();
    }catch(error){
      console.warn('Vehicle detail could not be loaded:',error.message);
      if(!cached)renderNotFound();
    }
  }

  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);
  else load();
})();
