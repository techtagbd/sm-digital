// SM DIGITAL Marketplace prototype SPA — DEMO only, localStorage, no network, no money.
(function(){
"use strict";
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={
  get(k,d){try{return JSON.parse(localStorage.getItem('sm-mp-'+k))??d}catch(e){return d}},
  set(k,v){localStorage.setItem('sm-mp-'+k,JSON.stringify(v))}
};
// Phase 3.5: data comes through marketplace/data-adapter.js (async).
// Own = source:'real-catalog' (assets/services.js), third-party = DEMO.
// Hash routing stays synchronous by rendering from this cache; the legacy
// builders below are only a fallback if the adapter script failed to load.
const adapter=window.SM_DATA_ADAPTER||null;
let cache={services:null,orders:null,providers:null};
async function refreshData(){if(!adapter)return;
  try{const [services,orders,providers]=await Promise.all([
    adapter.fetchServices({includePending:true,includeNonOrderable:true}),
    adapter.fetchOrders(),adapter.fetchProviders()]);
    cache={services,orders,providers};}catch(e){/* keep fallback data */}}
function refreshAndRender(){refreshData().then(render);}
function ownServices(){return (window.SM_SERVICES||[]).filter(s=>s.orderable).map(s=>({...s,...(window.SM_SERVICE_META[s.id]||{}),cat:s.category,provider:'sm-digital',own:true,source:'real-catalog',status:'approved'}));}
function providerServices(){const extra=store.get('listings',[]);const base=window.SM_PROVIDER_SERVICES.map(s=>({...s,own:false,source:'demo'}));
  const overrides=store.get('listingStatus',{});return base.concat(extra).map(s=>({...s,own:false,source:'demo',status:overrides[s.id]||s.status}));}
function allServices(){const list=cache.services||ownServices().concat(providerServices());
  return list.map(s=>({orderable:s.own?!!s.orderable:true,...s,source:s.source||(s.own?'real-catalog':'demo')}));}
function allProviders(){return cache.providers||window.SM_PROVIDERS;}
function providerName(id){if(id==='sm-digital')return 'SM DIGITAL (নিজস্ব)';const p=allProviders().find(x=>x.id===id);return p?p.name:id;}
function catName(id){const c=window.SM_CATEGORIES.find(x=>x.id===id);return c?c.bn+' · '+c.en:id;}
function card(s){return `<article class="card"><span class="tag">${esc(catName(s.cat))}</span>${s.source==='real-catalog'?'<span class="tag">নিজস্ব · Real catalog</span>':'<span class="tag">ডেমো প্রোভাইডার · DEMO</span>'}
<h3>${esc(s.name)}</h3><p class="muted">${esc(s.desc||'')}</p>
<p><span class="tag">নতুন</span> ⏱ ${esc(s.days||'—')} দিন · ${esc(providerName(s.provider))}</p>
<p class="price">${esc(s.price)}৳</p>
<p><a class="btn small" href="#/service/${esc(s.id)}">বিস্তারিত</a> <button class="btn small secondary" data-order="${esc(s.id)}">ডেমো অর্ডার</button></p></article>`;}
function demoOrders(){return cache.orders||store.get('orders',[]);}
async function createDemoOrder(serviceId){
  if(adapter){
    try{await adapter.createOrder(serviceId);}
    catch(e){alert('ডেমো অর্ডার হয়নি: '+e.message);refreshAndRender();return;}
    await refreshData();location.hash='#/tracking';render();return;
  }
  const s=allServices().find(x=>x.id===serviceId);if(!s||!s.orderable||s.status!=='approved')return;
  const orders=demoOrders();const id='DEMO-'+String(1000+orders.length+1);
  orders.unshift({id,serviceId:s.id,service:s.name,price:s.price,source:s.source,status:'pending',date:new Date().toISOString().slice(0,10),demo:true,payment:'none (demo)'});
  store.set('orders',orders);location.hash='#/tracking';render();
}
const views={};
views.home=function(){
  const own=allServices().filter(s=>s.own&&s.orderable).slice(0,6);
  return `<div class="hero"><span class="demo-badge">DEMO PROTOTYPE · ডেমো</span>
  <h1>SM DIGITAL Marketplace</h1><p>ডিজিটাল সার্ভিসের মার্কেটপ্লেস প্রোটোটাইপ — নিজস্ব সার্ভিস ও ডেমো প্রোভাইডার এক জায়গায়। কোনো আসল টাকা লেনদেন হয় না।</p>
  <form class="searchbar" id="hero-search"><label class="muted" for="q">সার্ভিস খুঁজুন</label>
  <input id="q" name="q" placeholder="যেমন: লোগো, CV, থাম্বনেইল" aria-label="সার্ভিস খুঁজুন">
  <button class="btn" type="submit">খুঁজুন Search</button></form></div>
  <section><h2>ক্যাটাগরি Categories</h2><div class="grid">${window.SM_CATEGORIES.map(c=>`<a class="card" href="#/market?cat=${c.id}" style="text-decoration:none;color:inherit"><h3>${c.icon} ${esc(c.bn)}</h3><p class="muted">${esc(c.en)}</p></a>`).join('')}</div></section>
  <section><h2>নিজস্ব সার্ভিস Own Services</h2><div class="grid">${own.map(card).join('')}</div>
  <p><a class="btn secondary" href="#/market">সব সার্ভিস দেখুন</a></p></section>
  <section class="notice"><strong>ডেমো নোট:</strong> এখানকার অর্ডার, প্রোভাইডার ও ড্যাশবোর্ড সবই প্রোটোটাইপ। আসল অর্ডার মূল <a href="../order.html">Order পেজে</a>।</section>`;
};
views.market=function(params){
  const q=(params.get('q')||'').toLowerCase(),cat=params.get('cat')||'',type=params.get('type')||'',sort=params.get('sort')||'';
  let list=allServices().filter(s=>s.status==='approved'&&s.orderable);
  if(q)list=list.filter(s=>(s.name+' '+(s.desc||'')).toLowerCase().includes(q));
  if(cat)list=list.filter(s=>s.cat===cat);
  if(type==='own')list=list.filter(s=>s.own); if(type==='third')list=list.filter(s=>!s.own);
  if(sort==='low')list.sort((a,b)=>a.price-b.price); if(sort==='high')list.sort((a,b)=>b.price-a.price);
    return `<h1>মার্কেটপ্লেস Marketplace</h1>
  <form class="filters" id="filter-form">
    <input name="q" value="${esc(params.get('q')||'')}" placeholder="খুঁজুন…" aria-label="খুঁজুন">
    <select name="cat" aria-label="ক্যাটাগরি"><option value="">সব ক্যাটাগরি</option>${window.SM_CATEGORIES.map(c=>`<option value="${c.id}" ${cat===c.id?'selected':''}>${esc(c.bn)}</option>`).join('')}</select>
    <select name="type" aria-label="ধরন"><option value="">সব ধরন</option><option value="own" ${type==='own'?'selected':''}>নিজস্ব</option><option value="third" ${type==='third'?'selected':''}>ডেমো প্রোভাইডার</option></select>
    <select name="sort" aria-label="সাজানো"><option value="">সাজানো: ডিফল্ট</option><option value="low" ${sort==='low'?'selected':''}>দাম কম→বেশি</option><option value="high" ${sort==='high'?'selected':''}>দাম বেশি→কম</option></select>
    <button class="btn small" type="submit">ফিল্টার</button></form>
  <p class="muted">${list.length}টি সার্ভিস পাওয়া গেছে</p>
  <div class="grid">${list.map(card).join('')||'<p>কোনো সার্ভিস মেলেনি।</p>'}</div>
  <section><h2>Legacy Packages (আলাদা গ্রুপ, দাম অপরিবর্তিত)</h2><div class="grid">
  ${window.SM_LEGACY.map(p=>`<article class="card"><span class="tag">Legacy</span><h3>${esc(p.name)}</h3><p class="price">${p.price}৳</p><p class="muted">মূল সাইটের প্যাকেজ, প্রোটোটাইপে অর্ডার নয়।</p></article>`).join('')}</div></section>`;
};
views.service=function(params,id){
  const s=allServices().find(x=>x.id===id);
  if(!s)return '<h1>সার্ভিস পাওয়া যায়নি</h1><p><a href="#/market">মার্কেটপ্লেসে ফিরুন</a></p>';
  return `<p><a href="#/market">← মার্কেটপ্লেস</a></p><article class="card">
  <span class="tag">${esc(catName(s.cat))}</span>${s.source==='real-catalog'?'<span class="tag">নিজস্ব · Real catalog</span>':'<span class="tag">ডেমো প্রোভাইডার · DEMO</span>'}<h1>${esc(s.name)}</h1>
  <p>${esc(s.desc||'')}</p><p><span class="tag">নতুন সার্ভিস</span> · ডেলিভারি ${esc(s.days||'—')} দিন</p>
  <p>প্রোভাইডার: ${s.provider==='sm-digital'?'SM DIGITAL (নিজস্ব)':`<a href="#/provider/${esc(s.provider)}">${esc(providerName(s.provider))}</a>`}</p>
  <p class="price">${s.free?'ফ্রি':esc(s.price)+'৳'}</p>
  <p class="notice">এটি ডেমো অর্ডার — কোনো টাকা কাটা হবে না, আসল কাজ শুরু হবে না।</p>
  ${!s.orderable?`<a class="btn" href="..${esc(s.href||'/tools.html')}">ফ্রি টুল খুলুন</a>`
    :s.status!=='approved'?'<p class="notice">এই ডেমো লিস্টিং অনুমোদনের অপেক্ষায় — ডেমো অর্ডার বন্ধ।</p>'
    :`<button class="btn" data-order="${esc(s.id)}">ডেমো অর্ডার করুন</button>`}
  ${s.own&&s.orderable?` <a class="btn secondary" href="../order.html?s=${esc(s.id)}">আসল অর্ডার পেজ</a>`:''}</article>`;
};
views.provider=function(params,id){
  const p=allProviders().find(x=>x.id===id);
  if(!p)return '<h1>প্রোভাইডার পাওয়া যায়নি</h1>';
  const list=allServices().filter(s=>s.provider===id&&s.status==='approved'&&s.orderable);
  return `<p><a href="#/market?type=third">← প্রোভাইডার সার্ভিস</a></p><article class="card">
  <span class="demo-badge">DEMO PROFILE</span><h1>${esc(p.name)}</h1>
  <p>${esc(p.bio)}</p><p>📍 ${esc(p.area)} · <span class="tag">নতুন প্রোভাইডার (ডেমো)</span> · যোগদান ${esc(p.joined)}</p>
  <p>অবস্থা: <span class="status ${esc(p.status)}">${esc(p.status)}</span></p></article>
  <section><h2>এই প্রোভাইডারের সার্ভিস</h2><div class="grid">${list.map(card).join('')||'<p>অনুমোদিত সার্ভিস নেই।</p>'}</div></section>`;
};
views.customer=function(){
  const orders=demoOrders();
  return `<h1>কাস্টমার ড্যাশবোর্ড Customer Dashboard <span class="demo-badge">DEMO</span></h1>
  <div class="stats"><div class="stat"><b>${orders.length}</b>ডেমো অর্ডার</div>
  <div class="stat"><b>${orders.filter(o=>o.status==='pending').length}</b>অপেক্ষমাণ</div>
  <div class="stat"><b>${orders.filter(o=>o.status==='done').length}</b>সম্পন্ন (ডেমো)</div></div>
  <section><h2>অর্ডারের ইতিহাস</h2>${ordersTable(orders)}</section>
  <p><a class="btn" href="#/market">নতুন সার্ভিস দেখুন</a> <a class="btn secondary" href="#/tracking">অর্ডার ট্র্যাকিং</a></p>`;
};
function ordersTable(orders){
  if(!orders.length)return '<p class="muted">এখনো ডেমো অর্ডার নেই। মার্কেটপ্লেস থেকে একটি ডেমো অর্ডার করুন।</p>';
  return `<div class="table-wrap"><table><thead><tr><th>আইডি</th><th>সার্ভিস</th><th>উৎস</th><th>দাম</th><th>তারিখ</th><th>অবস্থা</th></tr></thead><tbody>
  ${orders.map(o=>`<tr><td>${esc(o.id)}</td><td>${esc(o.service)}</td><td>${o.source==='real-catalog'?'নিজস্ব · Real catalog':'DEMO'}</td><td>${esc(o.price)}৳ (ডেমো)</td><td>${esc(o.date)}</td><td class="status ${esc(o.status)}">${esc(o.status)}</td></tr>`).join('')}</tbody></table></div>`;
}
views.tracking=function(){
  const orders=demoOrders();
  return `<h1>অর্ডার ট্র্যাকিং Order Tracking <span class="demo-badge">DEMO</span></h1>
  <form class="filters" id="track-form"><input name="id" placeholder="ডেমো অর্ডার আইডি, যেমন DEMO-1001" aria-label="অর্ডার আইডি" required>
  <button class="btn small" type="submit">খুঁজুন</button></form><div id="track-result"></div>
  <section><h2>সব ডেমো অর্ডার</h2>${ordersTable(orders)}</section>`;
};

// Phase 3.3: route guard. Demo session is explicit and labelled; in production
// claims must come from Clerk publicMetadata / Supabase profiles (server-set).
function demoSession(){return window.SM_AUTH?window.SM_AUTH.normalizeSession({sub:'demo-user',role:'admin',status:'active'}):null;}
function guardBanner(route){
  if(!window.SM_AUTH)return '';
  const g=window.SM_AUTH.guard(route,demoSession());
  return `<p class="note" role="status">🔐 Auth guard (DEMO session, admin): ${esc(g.decision)} — আসল সাইটে Clerk লগইন + server-side role ছাড়া এই পেজ খুলবে না।</p>`;
}

views.providerDash=function(){
  const mine=store.get('listings',[]);const reg=store.get('providerReg',null);
  return guardBanner('provider')+`<h1>প্রোভাইডার ড্যাশবোর্ড Provider Dashboard <span class="demo-badge">DEMO</span></h1>
  <section class="card"><h2>ডেমো রেজিস্ট্রেশন</h2>
  ${reg?`<p>নিবন্ধিত (ডেমো): <strong>${esc(reg.name)}</strong> · ${esc(reg.area)} · অবস্থা <span class="status pending">pending approval</span></p>`:
  `<form class="demo" id="provider-reg"><label>নাম / ব্যবসার নাম<input name="name" required placeholder="ডেমো নাম"></label>
  <label>এলাকা<input name="area" required placeholder="জেলা"></label>
  <label>দক্ষতা<select name="skill">${window.SM_CATEGORIES.map(c=>`<option value="${c.id}">${esc(c.bn)}</option>`).join('')}</select></label>
  <button class="btn" type="submit">ডেমো রেজিস্ট্রেশন জমা দিন</button></form>`}</section>
  <section class="card"><h2>নতুন ডেমো লিস্টিং</h2>
  <form class="demo" id="listing-form"><label>সার্ভিসের নাম<input name="name" required></label>
  <label>ক্যাটাগরি<select name="cat">${window.SM_CATEGORIES.map(c=>`<option value="${c.id}">${esc(c.bn)}</option>`).join('')}</select></label>
  <label>দাম (৳, ডেমো)<input name="price" type="number" min="1" required></label>
  <label>বিবরণ<textarea name="desc" rows="2"></textarea></label>
  <button class="btn" type="submit">ডেমো লিস্টিং তৈরি করুন</button></form></section>
  <section><h2>আমার ডেমো লিস্টিং (${mine.length})</h2><div class="grid">
  ${mine.map(s=>`<article class="card"><h3>${esc(s.name)}</h3><p class="price">${esc(s.price)}৳</p>
  <p>অবস্থা: <span class="status ${esc((store.get('listingStatus',{})[s.id]||s.status))}">${esc(store.get('listingStatus',{})[s.id]||s.status)}</span></p>
  <button class="btn small ghost" data-edit-listing="${esc(s.id)}">দাম +১০৳ (এডিট ডেমো)</button></article>`).join('')||'<p class="muted">এখনো লিস্টিং নেই।</p>'}</div></section>
  <section><h2>ডেমো অর্ডার অনুরোধ</h2>${ordersTable(demoOrders().slice(0,5))}</section>`;
};
views.admin=function(){
  const pending=allServices().filter(s=>!s.own&&s.status==='pending');
  const orders=demoOrders();
  return guardBanner('admin')+`<h1>অ্যাডমিন কন্ট্রোল সেন্টার Admin <span class="demo-badge">DEMO</span></h1>
  <div class="stats"><div class="stat"><b>${allServices().filter(s=>s.orderable).length}</b>মোট সার্ভিস</div>
  <div class="stat"><b>${allProviders().length}</b>ডেমো প্রোভাইডার</div>
  <div class="stat"><b>${orders.length}</b>ডেমো অর্ডার</div>
  <div class="stat"><b>${pending.length}</b>অনুমোদন বাকি</div></div>
  <section><h2>লিস্টিং অনুমোদন</h2>
  ${pending.map(s=>`<article class="card"><h3>${esc(s.name)}</h3><p>${esc(providerName(s.provider))} · ${esc(s.price)}৳</p>
  <button class="btn small" data-approve="${esc(s.id)}">Approve</button>
  <button class="btn small danger" data-reject="${esc(s.id)}">Reject</button></article>`).join('')||'<p class="muted">অনুমোদনের অপেক্ষায় কিছু নেই।</p>'}</section>
  <section><h2>প্রোভাইডার আবেদন (ডেমো)</h2><div class="table-wrap"><table><thead><tr><th>নাম</th><th>এলাকা</th><th>অবস্থা</th></tr></thead><tbody>
  ${allProviders().map(p=>`<tr><td><a href="#/provider/${esc(p.id)}">${esc(p.name)}</a> <span class="tag">DEMO</span></td><td>${esc(p.area)}</td><td class="status ${esc(p.status)}">${esc(p.status)}</td></tr>`).join('')}</tbody></table></div></section>
  <section><h2>ক্যাটাগরি ও সার্ভিস (ডেমো ব্যবস্থাপনা)</h2><p>${window.SM_CATEGORIES.map(c=>`<span class="tag">${c.icon} ${esc(c.bn)}</span>`).join(' ')}</p>
  <p class="muted">আসল ক্যাটাগরি বদল প্রোটোটাইপে বন্ধ — owner approval লাগবে।</p></section>
  <section><h2>ডেমো অর্ডার ও কাস্টমার</h2>${ordersTable(orders)}</section>`;
};
views.tools=function(){
  const free=cache.services?cache.services.filter(s=>s.own&&!s.orderable)
    :(window.SM_SERVICES||[]).filter(s=>!s.orderable);
  return `<h1>ফ্রি টুলস Free Tools</h1><div class="grid">
  ${free.map(s=>`<article class="card"><h3>${esc(s.name)}</h3><p class="price">ফ্রি</p>
  <p class="muted">অর্ডারযোগ্য সার্ভিস নয় — সরাসরি ব্যবহার করুন।</p>
  <a class="btn small" href="..${esc(s.href)}">খুলুন</a></article>`).join('')}
  <article class="card"><h3>সব ফ্রি টুলসের পেজ</h3><p class="muted">২৭টি বাইরের টুলের তালিকা মূল সাইটে।</p>
  <a class="btn small" href="../tools.html">Tools পেজ</a></article></div>`;
};
views.info=function(){
  return `<h1>FAQ · About · Contact</h1>
  <section><h2>সাধারণ প্রশ্ন FAQ</h2>${window.SM_FAQ.map(f=>`<article class="card"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></article>`).join('')}</section>
  <section class="card"><h2>আমাদের সম্পর্কে About</h2><p>SM DIGITAL — ডিজিটাল সার্ভিস মার্কেটপ্লেসের প্রোটোটাইপ। নিজস্ব সার্ভিস ২০৳ থেকে, অর্ধেক অগ্রিমে কাজ শুরু (মূল সাইটে)।</p></section>
  <section class="card"><h2>যোগাযোগ Contact</h2><p>আসল যোগাযোগ মূল সাইট থেকে: <a href="../index.html">SM DIGITAL হোম</a> · <a href="../order.html">অর্ডার</a></p>
  <p class="muted">প্রোটোটাইপে কোনো ব্যক্তিগত তথ্য সংগ্রহ হয় না।</p></section>`;
};
function parseRoute(){
  const h=location.hash.replace(/^#/,'')||'/';
  const [path,qs]=h.split('?');const parts=path.split('/').filter(Boolean);
  return {parts,params:new URLSearchParams(qs||'')};
}
function render(){
  const {parts,params}=parseRoute();let html='';
  if(parts.length===0)html=views.home();
  else if(parts[0]==='market')html=views.market(params);
  else if(parts[0]==='service')html=views.service(params,parts[1]);
  else if(parts[0]==='provider')html=views.provider(params,parts[1]);
  else if(parts[0]==='customer')html=views.customer();
  else if(parts[0]==='provider-dash')html=views.providerDash();
  else if(parts[0]==='admin')html=views.admin();
  else if(parts[0]==='tools')html=views.tools();
  else if(parts[0]==='tracking')html=views.tracking();
  else if(parts[0]==='info')html=views.info();
  else html='<h1>পেজ পাওয়া যায়নি</h1><p><a href="#/">হোমে ফিরুন</a></p>';
  $('#app').innerHTML=html;
  document.querySelectorAll('nav.main a').forEach(a=>{
    const r=a.getAttribute('href').replace('#/','').split('?')[0];
    a.classList.toggle('active',r===(parts[0]||''));});
  const dockMap={'':'home',market:'marketplace',service:'marketplace',provider:'marketplace',tracking:'tracking',customer:'account','provider-dash':'account',admin:'account',tools:'account',info:'account'};
  const activeDock=dockMap[parts[0]||'']||'home';
  document.querySelectorAll('[data-dock]').forEach(b=>{
    const on=b.dataset.dock===activeDock;
    b.classList.toggle('active',on);
    if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  closeAccountMenu();
  bind();
  window.scrollTo(0,0);
}
function bind(){
  document.querySelectorAll('[data-order]').forEach(b=>b.onclick=()=>createDemoOrder(b.dataset.order));
  const hs=$('#hero-search');if(hs)hs.onsubmit=e=>{e.preventDefault();location.hash='#/market?q='+encodeURIComponent(new FormData(hs).get('q')||'');};
  const ff=$('#filter-form');if(ff)ff.onsubmit=e=>{e.preventDefault();const f=new FormData(ff);
    location.hash='#/market?'+new URLSearchParams({q:f.get('q')||'',cat:f.get('cat')||'',type:f.get('type')||'',sort:f.get('sort')||''});};
  const tf=$('#track-form');if(tf)tf.onsubmit=async e=>{e.preventDefault();const id=String(new FormData(tf).get('id')).trim();
    const o=adapter?await adapter.trackOrder(id)
      :demoOrders().find(x=>x.id.toLowerCase()===id.toLowerCase());
    const el=$('#track-result');if(!el)return;
    el.innerHTML=o?`<article class="card"><h3>${esc(o.id)}</h3><p>${esc(o.service)} · ${o.source==='real-catalog'?'নিজস্ব · Real catalog':'DEMO'} · অবস্থা <span class="status ${esc(o.status)}">${esc(o.status)}</span> (ডেমো)</p></article>`:'<p class="muted">এই আইডির ডেমো অর্ডার পাওয়া যায়নি।</p>';};
  const pr=$('#provider-reg');if(pr)pr.onsubmit=e=>{e.preventDefault();const f=new FormData(pr);
    store.set('providerReg',{name:f.get('name'),area:f.get('area'),skill:f.get('skill')});render();};
  const lf=$('#listing-form');if(lf)lf.onsubmit=e=>{e.preventDefault();const f=new FormData(lf);
    const mine=store.get('listings',[]);mine.unshift({id:'demo-listing-'+Date.now(),provider:'demo-me',name:f.get('name'),
    cat:f.get('cat'),price:Number(f.get('price'))||0,days:2,desc:f.get('desc')||'ডেমো লিস্টিং',status:'pending',own:false});
    store.set('listings',mine);refreshAndRender();};
  document.querySelectorAll('[data-edit-listing]').forEach(b=>b.onclick=()=>{
    const mine=store.get('listings',[]);const s=mine.find(x=>x.id===b.dataset.editListing);
    if(s){s.price+=10;store.set('listings',mine);refreshAndRender();}});
  const setStatus=(id,st)=>{const o=store.get('listingStatus',{});o[id]=st;store.set('listingStatus',o);refreshAndRender();};
  document.querySelectorAll('[data-approve]').forEach(b=>b.onclick=()=>setStatus(b.dataset.approve,'approved'));
  document.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>setStatus(b.dataset.reject,'rejected'));
}
function closeAccountMenu(){const m=$('#accountMenu'),b=$('#accountBtn');
  if(m)m.classList.remove('open');
  if(b){b.setAttribute('aria-expanded','false');
    if(!b.hasAttribute('aria-current'))b.classList.remove('active');}}
document.querySelectorAll('[data-dock]').forEach(b=>b.addEventListener('click',()=>{
  if(b.dataset.dock==='account'){const m=$('#accountMenu');
    const open=m.classList.toggle('open');b.setAttribute('aria-expanded',String(open));b.classList.toggle('active',open);}
  else{closeAccountMenu();location.hash=b.dataset.href;}}));
document.querySelectorAll('#accountMenu a').forEach(a=>a.addEventListener('click',closeAccountMenu));
document.addEventListener('click',e=>{const m=$('#accountMenu');
  if(m&&m.classList.contains('open')&&!e.target.closest('#accountMenu')&&!e.target.closest('#accountBtn'))closeAccountMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAccountMenu();});
window.addEventListener('hashchange',render);
render();
refreshAndRender();
})();
