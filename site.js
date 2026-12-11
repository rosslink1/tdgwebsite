(() => {
  'use strict';
  const STORAGE_KEY = 'tdg-inventory-v1';
  const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80';
  const EMAIL = 'richard@texasdealergroup.com';
  const PHONE_DISPLAY = '(281) 541-1881';
  const PHONE_TEL = '+12815411881';
  const ADDRESS = '2405 Koster Rd Bldg B';
  const CITY_STATE_ZIP = 'Alvin, TX 77511';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
  const seed = [
    {id:'sample-f150',year:2022,make:'Ford',model:'F-150',trim:'XLT SuperCrew',price:36995,mileage:38420,type:'Truck',color:'Oxford White',transmission:'Automatic',drivetrain:'4WD',fuel:'Gasoline',stock:'TDG-1024',image:'https://images.unsplash.com/photo-1592841200221-a6898f307baa?auto=format&fit=crop&w=1000&q=80',description:'Well-equipped full-size truck.' ,featured:true,sold:false},
    {id:'sample-camry',year:2021,make:'Toyota',model:'Camry',trim:'SE',price:22995,mileage:42115,type:'Sedan',color:'Midnight Black',transmission:'Automatic',drivetrain:'FWD',fuel:'Gasoline',stock:'TDG-1025',image:FALLBACK_IMAGE,description:'Comfortable and dependable sedan.',featured:true,sold:false},
    {id:'sample-explorer',year:2020,make:'Ford',model:'Explorer',trim:'Limited',price:24995,mileage:58700,type:'SUV',color:'Silver',transmission:'Automatic',drivetrain:'AWD',fuel:'Gasoline',stock:'TDG-1026',image:FALLBACK_IMAGE,description:'Spacious SUV for the road ahead.',featured:false,sold:false},
    {id:'sample-silverado',year:2019,make:'Chevrolet',model:'Silverado 1500',trim:'LT Crew Cab',price:27995,mileage:72810,type:'Truck',color:'Summit White',transmission:'Automatic',drivetrain:'4WD',fuel:'Gasoline',stock:'TDG-1027',image:FALLBACK_IMAGE,description:'Capable pickup with a crew cab.',featured:false,sold:false},
    {id:'sample-rav4',year:2022,make:'Toyota',model:'RAV4',trim:'XLE',price:28495,mileage:31600,type:'SUV',color:'Blueprint',transmission:'Automatic',drivetrain:'AWD',fuel:'Gasoline',stock:'TDG-1028',image:FALLBACK_IMAGE,description:'Versatile compact SUV.',featured:true,sold:false},
    {id:'sample-accord',year:2018,make:'Honda',model:'Accord',trim:'Sport',price:17995,mileage:69420,type:'Sedan',color:'Modern Steel',transmission:'Automatic',drivetrain:'FWD',fuel:'Gasoline',stock:'TDG-1029',image:FALLBACK_IMAGE,description:'Sporty midsize sedan.',featured:false,sold:false}
  ];
  const readInventory = () => { try { const data=JSON.parse(localStorage.getItem(STORAGE_KEY)); return Array.isArray(data)?data:seed; } catch { return seed; } };
  let inventory=readInventory();
  const grid=document.querySelector('#vehicle-grid'), count=document.querySelector('#results-count'), empty=document.querySelector('#empty-state'), dialog=document.querySelector('#vehicle-dialog'), dialogContent=document.querySelector('#vehicle-dialog-content');
  const vehicleUrl=v=>`vehicle.html?id=${encodeURIComponent(v.id)}`;
  const card=v=>`<article class="vehicle-card" tabindex="0" role="button" data-id="${esc(v.id)}" aria-label="View details for ${esc(v.year)} ${esc(v.make)} ${esc(v.model)}"><div class="vehicle-photo"><img src="${esc(v.image||FALLBACK_IMAGE)}" alt="${esc(`${v.year} ${v.make} ${v.model}`)}" loading="lazy" onerror="this.src='${FALLBACK_IMAGE}'">${v.featured?'<span class="featured-tag">Featured</span>':''}</div><div class="vehicle-info"><p class="vehicle-year">${esc(v.year)} · ${esc(v.type||'Vehicle')}</p><h3>${esc(v.make)} ${esc(v.model)}</h3><p class="vehicle-trim">${esc(v.trim||'')}</p><div class="vehicle-meta"><span>${Number(v.mileage||0).toLocaleString()} mi</span><span>${esc(v.transmission||'')}</span></div><div class="vehicle-card-bottom"><strong>${money(v.price)}</strong><a class="vehicle-detail-link" href="${esc(vehicleUrl(v))}" data-id="${esc(v.id)}">View details →</a></div></div></article>`;
  function render(){
    if(!grid)return;
    inventory=readInventory();
    const keyword=(document.querySelector('#search-keyword')?.value||'').trim().toLowerCase(), type=document.querySelector('#search-type')?.value||'', max=Number(document.querySelector('#search-price')?.value||0), sort=document.querySelector('#sort-order')?.value||'featured';
    let list=inventory.filter(v=>!v.sold&&(!keyword||`${v.year} ${v.make} ${v.model} ${v.trim||''} ${v.stock||''} ${v.vin||''}`.toLowerCase().includes(keyword))&&(!type||v.type===type)&&(!max||Number(v.price)<=max));
    if(sort==='price-low')list.sort((a,b)=>a.price-b.price);else if(sort==='price-high')list.sort((a,b)=>b.price-a.price);else if(sort==='year-new')list.sort((a,b)=>b.year-a.year);else list.sort((a,b)=>Number(b.featured)-Number(a.featured));
    grid.innerHTML=list.map(card).join(''); if(count)count.textContent=`${list.length} vehicle${list.length===1?'':'s'} available`; if(empty)empty.hidden=list.length!==0; grid.hidden=list.length===0;
  }
  function showDetails(id){
    const v=readInventory().find(item=>item.id===id); if(!v||!dialog)return;
    const facts=[['Mileage',`${Number(v.mileage||0).toLocaleString()} mi`],['Body style',v.type||'—'],['Exterior',v.color||'—'],['Transmission',v.transmission||'—'],['Drivetrain',v.drivetrain||'—'],['Fuel',v.fuel||'—'],['Stock number',v.stock||'—'],['VIN',v.vin||'—']];
    dialogContent.innerHTML=`<img class="dialog-image" src="${esc(v.image||FALLBACK_IMAGE)}" alt="${esc(`${v.year} ${v.make} ${v.model}`)}"><div class="dialog-content"><p class="eyebrow">${esc(v.year)} ${esc(v.trim||'')}</p><h2>${esc(v.make)} ${esc(v.model)}</h2><strong class="dialog-price">${money(v.price)}</strong><div class="vehicle-facts">${facts.map(([k,val])=>`<div><small>${esc(k)}</small><span>${esc(val)}</span></div>`).join('')}</div><p>${esc(v.description||'Contact us for more information about this vehicle.')}</p><a class="button button-dark" href="#contact" onclick="document.querySelector('#vehicle-dialog').close()">Ask us about this vehicle</a></div>`;
    dialog.showModal();
  }
  function setBusinessDetails(){
    document.title='Texas Dealer Group Inc. | Quality Used Cars in Texas';
    document.querySelectorAll('.brand-name').forEach(el=>{if(el.firstChild?.nodeType===Node.TEXT_NODE)el.firstChild.nodeValue='TEXAS DEALER GROUP INC.';});
    const phone=document.querySelector('[data-phone]');
    if(phone){phone.href=`tel:${PHONE_TEL}`;phone.textContent=PHONE_DISPLAY;}
    const address=document.querySelector('[data-address]');
    if(address)address.innerHTML=`Texas Dealer Group Inc.<br>${ADDRESS}<br>${CITY_STATE_ZIP}`;
    const contact=document.querySelector('#contact');
    let details=contact?.querySelector('.contact-details');
    if(contact&&!details){details=document.createElement('div');details.className='contact-details';contact.querySelector('.contact-layout > div')?.append(details);}
    if(details){
      if(!details.querySelector('[data-tdg-address]')){const item=document.createElement('div');item.innerHTML=`<span class="detail-icon" aria-hidden="true">⌖</span><div><small>VISIT US</small><p data-tdg-address>Texas Dealer Group Inc.<br>${ADDRESS}<br>${CITY_STATE_ZIP}</p></div>`;details.append(item);}
      if(!details.querySelector('[data-tdg-phone]')){const item=document.createElement('div');item.innerHTML=`<span class="detail-icon" aria-hidden="true">☎</span><div><small>CALL OUR TEAM</small><a data-tdg-phone href="tel:${PHONE_TEL}">${PHONE_DISPLAY}</a></div>`;details.append(item);}
      if(!details.querySelector('[data-tdg-email]')){const item=document.createElement('div');item.innerHTML=`<span class="detail-icon" aria-hidden="true">✉</span><div><small>EMAIL</small><a data-tdg-email href="mailto:${EMAIL}">${EMAIL}</a></div>`;details.append(item);}
    }
    const footer=document.querySelector('.site-footer .footer-main');
    if(footer&&!footer.querySelector('[data-tdg-footer-details]')){const details=document.createElement('p');details.dataset.tdgFooterDetails='';details.innerHTML=`Texas Dealer Group Inc.<br>${ADDRESS}<br>${CITY_STATE_ZIP}<br><a href="tel:${PHONE_TEL}">${PHONE_DISPLAY}</a><br><a href="mailto:${EMAIL}">${EMAIL}</a>`;footer.append(details);}
  }
  document.querySelector('#search-form')?.addEventListener('submit',e=>{e.preventDefault();render();document.querySelector('#inventory')?.scrollIntoView({behavior:'smooth'});});
  document.querySelector('#sort-order')?.addEventListener('change',render);
  document.querySelector('#clear-search')?.addEventListener('click',()=>{document.querySelector('#search-keyword').value='';document.querySelector('#search-type').value='';document.querySelector('#search-price').value='';render();});
  grid?.addEventListener('click',e=>{
    if(e.target.closest('.vehicle-detail-link'))return;
    const target=e.target.closest('.vehicle-card');if(target)showDetails(target.dataset.id);
  });
  grid?.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.vehicle-card')){e.preventDefault();showDetails(e.target.dataset.id);}});
  dialog?.querySelector('.dialog-close')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.querySelector('#contact-form')?.addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);const subject=encodeURIComponent(`Texas Dealer Group inquiry from ${data.get('name')}`);const body=encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`);const notice=document.querySelector('#contact-notice');if(notice)notice.textContent=`Your email app will open with your message addressed to ${EMAIL}.`;window.location.href=`mailto:${EMAIL}?subject=${subject}&body=${body}`;});
  const menu=document.querySelector('.menu-toggle');menu?.addEventListener('click',()=>{const nav=document.querySelector('.main-nav'),open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.main-nav')?.classList.remove('open');menu?.setAttribute('aria-expanded','false');}));
  const year=document.querySelector('#current-year');if(year)year.textContent=new Date().getFullYear();
  window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY){render();openRequestedVehicle();}});
  setBusinessDetails();render();
  function openRequestedVehicle(){
    const id=new URLSearchParams(location.search).get('vehicle')||new URLSearchParams(location.search).get('id');
    if(id){const timeout=setTimeout(()=>{showDetails(id);clearTimeout(timeout);},50);}
  }
  openRequestedVehicle();
  function loadScript(src){return new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=src;script.onload=resolve;script.onerror=()=>reject(new Error(`Could not load ${src}`));document.head.append(script);});}
  // Load Supabase configuration and shared inventory after the homepage initializes.
  loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2')
    .then(()=>loadScript('supabase-config.js'))
    .then(()=>{if(window.TDG_SUPABASE_URL&&window.TDG_SUPABASE_ANON_KEY)return loadScript('cloud-inventory.js');})
    .catch(error=>console.warn('TDG shared inventory unavailable:',error));
})();
