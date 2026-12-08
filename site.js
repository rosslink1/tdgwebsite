(() => {
  'use strict';
  const STORAGE_KEY = 'tdg-inventory-v1';
  const placeholder = 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1000&q=80';
  const seed = [
    {id:'sample-f150',year:2022,make:'Ford',model:'F-150',trim:'XLT SuperCrew',price:36995,mileage:38420,type:'Truck',color:'Oxford White',transmission:'Automatic',drivetrain:'4WD',fuel:'Gasoline',stock:'TDG-2201',image:'https://images.unsplash.com/photo-1551830820-330a71b99659?auto=format&fit=crop&w=1000&q=80',description:'A capable full-size truck with a comfortable cabin and versatile everyday utility. Contact us for details and availability.',featured:true,sold:false},
    {id:'sample-camry',year:2021,make:'Toyota',model:'Camry',trim:'SE',price:22995,mileage:42115,type:'Sedan',color:'Midnight Black',transmission:'Automatic',drivetrain:'FWD',fuel:'Gasoline',stock:'TDG-2108',image:'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?auto=format&fit=crop&w=1000&q=80',description:'A well-rounded sedan with a comfortable ride and a clean, modern design. Reach out to learn more or arrange a visit.',featured:true,sold:false},
    {id:'sample-explorer',year:2020,make:'Ford',model:'Explorer',trim:'Limited',price:24995,mileage:58700,type:'SUV',color:'Silver',transmission:'Automatic',drivetrain:'AWD',fuel:'Gasoline',stock:'TDG-2014',image:'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1000&q=80',description:'A spacious SUV ready for family trips and daily errands. Please contact our team to confirm availability and vehicle details.',featured:false,sold:false},
    {id:'sample-silverado',year:2019,make:'Chevrolet',model:'Silverado 1500',trim:'LT Crew Cab',price:27995,mileage:72810,type:'Truck',color:'Summit White',transmission:'Automatic',drivetrain:'4WD',fuel:'Gasoline',stock:'TDG-1919',image:'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&w=1000&q=80',description:'A hardworking pickup with useful capability and a roomy crew cab. Contact us for current condition, features, and availability.',featured:false,sold:false},
    {id:'sample-rav4',year:2022,make:'Toyota',model:'RAV4',trim:'XLE',price:28495,mileage:31600,type:'SUV',color:'Blueprint',transmission:'Automatic',drivetrain:'AWD',fuel:'Gasoline',stock:'TDG-2217',image:'https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1000&q=80',description:'A versatile compact SUV suited to commutes and weekend plans. Get in touch to ask about this vehicle.',featured:true,sold:false},
    {id:'sample-accord',year:2018,make:'Honda',model:'Accord',trim:'Sport',price:17995,mileage:69420,type:'Sedan',color:'Modern Steel',transmission:'Automatic',drivetrain:'FWD',fuel:'Gasoline',stock:'TDG-1822',image:'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=1000&q=80',description:'A comfortable, practical sedan with a sporty look. Contact our team for a walkaround and details.',featured:false,sold:false}
  ];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const readInventory = () => { try { const data = JSON.parse(localStorage.getItem(STORAGE_KEY)); return Array.isArray(data) ? data : seed; } catch { return seed; } };
  let inventory = readInventory();
  const grid = document.querySelector('#vehicle-grid');
  const count = document.querySelector('#results-count');
  const empty = document.querySelector('#empty-state');
  const dialog = document.querySelector('#vehicle-dialog');
  const dialogContent = document.querySelector('#vehicle-dialog-content');
  const money = n => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(Number(n)||0);
  const card = v => `<article class="vehicle-card" tabindex="0" role="button" data-id="${esc(v.id)}" aria-label="View details for ${esc(v.year)} ${esc(v.make)} ${esc(v.model)}"><div class="vehicle-image-wrap"><img class="vehicle-image" src="${esc(v.image||placeholder)}" alt="${esc(`${v.year} ${v.make} ${v.model}`)}" loading="lazy" onerror="this.src='${placeholder}'">${v.sold?'<span class="vehicle-tag sold-tag">Sold</span>':v.featured?'<span class="vehicle-tag">Featured</span>':''}</div><div class="vehicle-body"><div class="vehicle-title-row"><div><h3 class="vehicle-title">${esc(v.year)} ${esc(v.make)} ${esc(v.model)}</h3><p class="vehicle-subtitle">${esc(v.trim||v.type||'Pre-owned')}</p></div><strong class="vehicle-price">${money(v.price)}</strong></div><div class="vehicle-specs"><span>◷ ${Number(v.mileage||0).toLocaleString()} mi</span><span>◆ ${esc(v.type||'Vehicle')}</span><span>⚙ ${esc(v.transmission||'Automatic')}</span></div><div class="vehicle-card-foot"><span class="vehicle-stock">${v.stock?`Stock # ${esc(v.stock)}`:'Ask for details'}</span><span class="vehicle-link">View details →</span></div></div></article>`;
  function render(){
    inventory=readInventory();
    const keyword=(document.querySelector('#search-keyword')?.value||'').trim().toLowerCase();
    const type=document.querySelector('#search-type')?.value||'';
    const max=Number(document.querySelector('#search-price')?.value||0);
    const sort=document.querySelector('#sort-order')?.value||'featured';
    let list=inventory.filter(v=>!v.sold&&(!keyword||`${v.year} ${v.make} ${v.model} ${v.trim||''} ${v.stock||''}`.toLowerCase().includes(keyword))&&(!type||v.type===type)&&(!max||Number(v.price)<=max));
    if(sort==='price-low') list.sort((a,b)=>a.price-b.price); else if(sort==='price-high') list.sort((a,b)=>b.price-a.price); else if(sort==='year-new') list.sort((a,b)=>b.year-a.year); else list.sort((a,b)=>Number(b.featured)-Number(a.featured)||b.year-a.year);
    grid.innerHTML=list.map(card).join(''); count.textContent=`${list.length} vehicle${list.length===1?'':'s'} available`;
    empty.hidden=list.length!==0; grid.hidden=list.length===0;
  }
  function showDetails(id){
    const v=readInventory().find(item=>item.id===id); if(!v)return;
    const facts=[['Mileage',`${Number(v.mileage||0).toLocaleString()} mi`],['Body style',v.type||'—'],['Exterior',v.color||'—'],['Transmission',v.transmission||'—'],['Drivetrain',v.drivetrain||'—'],['Fuel',v.fuel||'—'],['Stock #',v.stock||'—']];
    dialogContent.innerHTML=`<img class="dialog-image" src="${esc(v.image||placeholder)}" alt="${esc(`${v.year} ${v.make} ${v.model}`)}" onerror="this.src='${placeholder}'"><div class="dialog-content"><p class="eyebrow">${v.sold?'NO LONGER AVAILABLE':'AVAILABLE VEHICLE'}</p><h2>${esc(v.year)} ${esc(v.make)} ${esc(v.model)} ${esc(v.trim||'')}</h2><strong class="vehicle-price">${money(v.price)}</strong><div class="dialog-facts">${facts.map(([label,value])=>`<div><small>${esc(label)}</small><strong>${esc(value)}</strong></div>`).join('')}</div><p class="dialog-description">${esc(v.description||'Contact our team for additional details about this vehicle.')}</p><a class="button button-dark" href="tel:+12145550148">Call about this vehicle <span aria-hidden="true">→</span></a></div>`;
    dialog.showModal();
  }
  document.querySelector('#search-form').addEventListener('submit',e=>{e.preventDefault();render();document.querySelector('#inventory').scrollIntoView({behavior:'smooth'});});
  document.querySelector('#sort-order').addEventListener('change',render);
  document.querySelector('#clear-search').addEventListener('click',()=>{document.querySelector('#search-keyword').value='';document.querySelector('#search-type').value='';document.querySelector('#search-price').value='';render();});
  grid.addEventListener('click',e=>{const target=e.target.closest('.vehicle-card');if(target)showDetails(target.dataset.id);});
  grid.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.vehicle-card')){e.preventDefault();showDetails(e.target.dataset.id);}});
  dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  document.querySelector('#contact-form').addEventListener('submit',e=>{e.preventDefault();const data=new FormData(e.currentTarget);const subject=encodeURIComponent(`Website inquiry from ${data.get('name')}`);const body=encodeURIComponent(`Name: ${data.get('name')}\nEmail: ${data.get('email')}\n\n${data.get('message')}`);document.querySelector('#contact-notice').textContent='Opening your email app to send this message.';window.location.href=`mailto:info@texasdealergroup.com?subject=${subject}&body=${body}`;});
  const menu=document.querySelector('.menu-toggle'); menu.addEventListener('click',()=>{const nav=document.querySelector('.main-nav');const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
  document.querySelectorAll('.main-nav a').forEach(a=>a.addEventListener('click',()=>{document.querySelector('.main-nav').classList.remove('open');menu.setAttribute('aria-expanded','false');}));
  document.querySelector('#current-year').textContent=new Date().getFullYear();
  window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY)render();});
  render();
})();
