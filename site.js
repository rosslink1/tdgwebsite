(() => {
  'use strict';
  const STORAGE_KEY = 'tdg-inventory-v1';
  const fallbackImage = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80';
  const CONTACT_EMAIL = 'richard@texasdealergroup.com';
  const PHONE_DISPLAY = '(281) 541-1881';
  const PHONE_LINK = '+12815411881';
  const ADDRESS_HTML = 'Texas Dealer Group Inc.<br>2405 Koster Rd Bldg B<br>Alvin, TX 77511';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
  const readInventory = () => { try { const data=JSON.parse(localStorage.getItem(STORAGE_KEY)); return Array.isArray(data)?data:[]; } catch { return []; } };
  let inventory = readInventory();
  const grid=document.querySelector('#vehicle-grid'), count=document.querySelector('#results-count'), empty=document.querySelector('#empty-state'), dialog=document.querySelector('#vehicle-dialog'), dialogContent=document.querySelector('#vehicle-dialog-content');
  const card = v => `<article class="vehicle-card" tabindex="0" role="button" data-id="${esc(v.id)}" aria-label="View details for ${esc(v.year)} ${esc(v.make)} ${esc(v.model)}"><div class="vehicle-photo"><img src="${esc(v.image||fallbackImage)}" alt="${esc(`${v.year} ${v.make} ${v.model}`)}" loading="lazy" onerror="this.src='${fallbackImage}'">${v.featured?'<span class="featured-tag">Featured</span>':''}</div><div class="vehicle-info"><p class="vehicle-year">${esc(v.year)} · ${esc(v.type||'Vehicle')}</p><h3>${esc(v.make)} ${esc(v.model)}</h3><p class="vehicle-trim">${esc(v.trim||'')}</p><div class="vehicle-meta"><span>${Number(v.mileage||0).toLocaleString()} mi</span><span>${esc(v.transmission||'')}</span></div><div class="vehicle-card-bottom"><strong>${money(v.price)}</strong><span>View details →</span></div></div></article>`;
  function render(){
    if(!grid)return;
    inventory=readInventory();
    const keyword=(document.querySelector('#search-keyword')?.value||'').trim().toLowerCase(), type=document.querySelector('#search-type')?.value||'', max=Number(document.querySelector('#search-price')?.value||0), sort=document.querySelector('#sort-order')?.value||'featured';
    let list=inventory.filter(v=>!v.sold&&(!keyword||`${v.year} ${v.make} ${v.model} ${v.trim||''} ${v.stock||''}`.toLowerCase().includes(keyword))&&(!type||v.type===type)&&(!max||Number(v.price)<=max));
    if(sort==='price-low')list.sort((a,b)=>a.price-b.price);else if(sort==='price-high')list.sort((a,b)=>b.price-a.price);else if(sort==='year-new')list.sort((a,b)=>b.year-a.year);else list.sort((a,b)=>Number(b.featured)-Number(a.featured));
    grid.innerHTML=list.map(card).join(''); if(count)count.textContent=`${list.length} vehicle${list.length===1?'':'s'} available`; if(empty)empty.hidden=list.length!==0; grid.hidden=list.length===0;
  }
  function showDetails(id){const v=readInventory().find(item=>item.id===id);if(!v||!dialog)return;const facts=[['Mileage',`${Number(v.mileage||0).toLocaleString()} mi`],['Body style',v.type||'—'],['Exterior',v.color||'—'],['Transmission',v.transmission||'—'],['Drivetrain',v.drivetrain||'—'],['Fuel',v.fuel||'—'],['Stock number',v.stock||'—']];dialogContent.innerHTML=`<img class="dialog-image" src="${esc(v.image||fallbackImage)}" alt="${esc(`${v.year} ${v.make} ${v.model})}"><div class="dialog-content"><p class="eyebrow">${esc(v.year)} ${esc(v.trim||'')}</p><h2>${esc(v.make)} ${esc(v.model)}</h2><strong class="dialog-price">${money(v.price)}</strong><div class="vehicle-facts">${facts.map(([k,val])=>`<div><small>${esc(k)}</small><span>${esc(val)}</span></div>`).join('')}</div><p>${esc(v.description||'Contact us for more information about this vehicle.')}</p><a class="button button-dark" href="#contact" onclick="document.querySelector('#vehicle-dialog').close()">Ask us about this vehicle</a></div>`;dialog.showModal();}
  function setContactDetails(){
    const phone=document.querySelector('[data-phone]');
    if(phone){phone.href=`tel:${PHONE_LINK}`;phone.textContent=PHONE_DISPLAY;}
    const address=document.querySelector('[data-address]');
    if(address)address.innerHTML=ADDRESS_HTML;
    const details=document.querySelector('.contact-details');
    if(details&&!details.querySelector('[data-contact-email]')){
      const item=document.createElement('div'); item.innerHTML=`<span class="detail-icon" aria-hidden="true">✉</span><div><small>EMAIL</small><a data-contact-email href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a></div>`; details.append(item);
    }
    const footer=document.querySelector('.site-footer .footer-main');
    if(footer&&!footer.querySelector('[data-footer-contact]')){
      const contact=document.createElement('p'); contact.dataset.footerContact=''; contact.innerHTML=`<a href="tel:${PHONE_LINK}">${PHONE_DISPLAY}</a><br><a href="mailto:${CONTACT_EMAIL}">${CONTACT_EMAIL}</a>`; footer.append(contact);
    }
  }
  document.querySelector('#search-form')?.addEventListener('submit',e=>{e.preventDefault();render();document.querySelector('#inventory')?.scrollIntoView({behavior:'smooth'});});
  document.querySelector('#sort-order')?.addEventListener('change',render);
  document.querySelector('#clear-search')?.addEventListener('click',()=>{document.querySelector('#search-keyword').value='';document.querySelector('#search-type').value='';document.querySelector('#search-price').value='';render();});
  grid?.addEventListener('click',e=>{const target=e.target.closest('.vehicle-card');if(target)showDetails(target.dataset.id);});
  grid?.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.vehicle-card')){e.preventDefault();showDetails(e.target.dataset.id);}});
  dialog?.querySelector('.dialog-close')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.querySelector('#contact-form')?.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);const subject=encodeURIComponent(`Texas Dealer Group inquiry from ${data.get('name')}`);const body=encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`);const notice=document.querySelector('#contact-notice');if(notice)notice.textContent=`Your email app will open with your message addressed to ${CONTACT_EMAIL}.`;window.location.href=`mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;});
  const menu=document.querySelector('.menu-toggle');menu?.addEventListener('click',()=>{const nav=document.querySelector('.main-nav'),open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.main-nav')?.classList.remove('open');menu?.setAttribute('aria-expanded','false');}));
  const year=document.querySelector('#current-year');if(year)year.textContent=new Date().getFullYear();
  window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY)render();});
  setContactDetails(); render();
  // Load the shared Supabase inventory on the public homepage. Loading scripts in sequence
  // ensures the client and project settings exist before the cloud sync starts.
  function loadScript(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error(`Could not load ${src}`));document.head.append(script);});}
  if(window.TDG_SUPABASE_URL&&window.TDG_SUPABASE_ANON_KEY){
    if(window.supabase){loadScript('cloud-inventory.js').catch(error=>console.warn(error));}
    else loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2').then(()=>loadScript('supabase-config.js')).then(()=>loadScript('cloud-inventory.js')).catch(error=>console.warn('TDG shared inventory unavailable:',error));
  } else {
    loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2').then(()=>loadScript('supabase-config.js')).then(()=>{if(window.TDG_SUPABASE_URL&&window.TDG_SUPABASE_ANON_KEY)return loadScript('cloud-inventory.js');}).catch(error=>console.warn('TDG shared inventory unavailable:',error));
  }
})();
