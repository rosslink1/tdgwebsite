(() => {
  'use strict';
  const KEY='tdg-inventory-v1';
  if(!window.supabase||!window.TDG_SUPABASE_URL||!window.TDG_SUPABASE_ANON_KEY)return;
  // Version the stylesheet separately so published pages don't keep an old thumbnail layout.
  const styleHref='vehicle-photos.css?v=large-gallery-thumbnails-2';
  let styles=document.querySelector('link[data-tdg-vehicle-photos]');
  if(!styles){styles=document.createElement('link');styles.rel='stylesheet';styles.dataset.tdgVehiclePhotos='';document.head.append(styles);}
  styles.href=styleHref;
  const client=window.supabase.createClient(window.TDG_SUPABASE_URL,window.TDG_SUPABASE_ANON_KEY);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
  let lightbox,lightboxImage,lightboxCaption,lightboxCount,activePhotos=[],activeIndex=0;
  function ensureLightbox(){
    if(lightbox)return;
    lightbox=document.createElement('dialog');lightbox.className='tdg-lightbox';lightbox.setAttribute('aria-label','Vehicle photo viewer');
    lightbox.innerHTML='<button class="tdg-lightbox-close" type="button" aria-label="Close photo viewer">×</button><button class="tdg-lightbox-nav tdg-lightbox-prev" type="button" aria-label="Previous photo">‹</button><figure><img class="tdg-lightbox-image" alt=""><figcaption class="tdg-lightbox-caption"></figcaption></figure><button class="tdg-lightbox-nav tdg-lightbox-next" type="button" aria-label="Next photo">›</button><span class="tdg-lightbox-count" aria-live="polite"></span>';
    document.body.append(lightbox);lightboxImage=lightbox.querySelector('.tdg-lightbox-image');lightboxCaption=lightbox.querySelector('.tdg-lightbox-caption');lightboxCount=lightbox.querySelector('.tdg-lightbox-count');
    lightbox.querySelector('.tdg-lightbox-close').addEventListener('click',()=>lightbox.close());
    lightbox.querySelector('.tdg-lightbox-prev').addEventListener('click',()=>movePhoto(-1));lightbox.querySelector('.tdg-lightbox-next').addEventListener('click',()=>movePhoto(1));
    lightbox.addEventListener('click',event=>{if(event.target===lightbox)lightbox.close();});
    lightbox.addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();movePhoto(-1);}if(event.key==='ArrowRight'){event.preventDefault();movePhoto(1);}});
  }
  function setLightboxPhoto(){
    if(!activePhotos.length)return;
    const photo=activePhotos[activeIndex];lightboxImage.src=photo.url;lightboxImage.alt=photo.alt;lightboxCaption.textContent=photo.alt;lightboxCount.textContent=`${activeIndex+1} / ${activePhotos.length}`;
    lightbox.querySelector('.tdg-lightbox-prev').hidden=activePhotos.length<2;lightbox.querySelector('.tdg-lightbox-next').hidden=activePhotos.length<2;
  }
  function openPhotoViewer(index,photos){ensureLightbox();activePhotos=photos;activeIndex=index;setLightboxPhoto();if(!lightbox.open)lightbox.showModal();}
  function movePhoto(delta){if(activePhotos.length<2)return;activeIndex=(activeIndex+delta+activePhotos.length)%activePhotos.length;setLightboxPhoto();}
  function showGallery(vehicle){
    const dialog=document.querySelector('#vehicle-dialog'),content=document.querySelector('#vehicle-dialog-content');if(!dialog||!content)return;
    const urls=Array.isArray(vehicle.image_urls)&&vehicle.image_urls.length?vehicle.image_urls:(vehicle.image?[vehicle.image]:[]);
    const photos=urls.map((url,index)=>({url,alt:`${vehicle.year} ${vehicle.make} ${vehicle.model}, photo ${index+1}`}));
    const images=photos.map((photo,index)=>`<button class="tdg-gallery-photo" type="button" data-photo-index="${index}" aria-label="Open ${esc(photo.alt)} larger"><img class="dialog-image" loading="lazy" src="${esc(photo.url)}" alt="${esc(photo.alt)}"><span aria-hidden="true">Click to enlarge</span></button>`).join('');
    const facts=[['Mileage',`${Number(vehicle.mileage||0).toLocaleString()} mi`],['Body style',vehicle.type||'—'],['Exterior',vehicle.color||'—'],['Transmission',vehicle.transmission||'—'],['Drivetrain',vehicle.drivetrain||'—'],['Fuel',vehicle.fuel||'—'],['Stock number',vehicle.stock||'—']];
    content.innerHTML=`<div class="tdg-photo-gallery">${images}</div><div class="dialog-content"><p class="eyebrow">${esc(vehicle.year)} ${esc(vehicle.trim||'')}</p><h2>${esc(vehicle.make)} ${esc(vehicle.model)}</h2><strong class="dialog-price">${money(vehicle.price)}</strong><div class="vehicle-facts">${facts.map(([k,v])=>`<div><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div><p>${esc(vehicle.description||'Contact us for more information about this vehicle.')}</p><a class="button button-dark" href="#contact" onclick="document.querySelector('#vehicle-dialog').close()">Ask us about this vehicle</a></div>`;
    content.querySelector('.tdg-photo-gallery')?.addEventListener('click',event=>{const button=event.target.closest('[data-photo-index]');if(button)openPhotoViewer(Number(button.dataset.photoIndex),photos);});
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
    try{const rows=(data||[]).map(v=>({...v,image_urls:Array.isArray(v.image_urls)?v.image_urls:(v.image?[v.image]:[]),image:v.image||(Array.isArray(v.image_urls)?v.image_urls[0]:null)}));localStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new StorageEvent('storage',{key:KEY}));}
    catch(error){console.warn('TDG inventory could not be refreshed:',error);}
  }
  sync();client.channel('public-vehicle-inventory').on('postgres_changes',{event:'*',schema:'public',table:'vehicles'},sync).subscribe();
})();
