// SM DIGITAL canonical service catalog (Phase 3.2, local preview — NOT production).
// SINGLE SOURCE OF TRUTH: homepage, marketplace, order, dashboard and tracking
// read service IDs, names, prices (BDT), category and orderable status from here.
// Approved prices unchanged. Legacy packages stay a separate group.
window.SM_SERVICES = [
  {id:'hashtag',      name:'হ্যাশট্যাগ/SEO',        price:20,  category:'content', orderable:true,  free:false},
  {id:'caption',      name:'ক্যাপশন/বায়ো',         price:20,  category:'content', orderable:true,  free:false},
  {id:'logo',         name:'লোগো/কভার',            price:30,  category:'design',  orderable:true,  free:false},
  {id:'thumbnail',    name:'YouTube থাম্বনেইল',      price:30,  category:'video',   orderable:true,  free:false},
  {id:'cv',           name:'CV তৈরি',               price:50,  category:'career',  orderable:true,  free:false},
  {id:'reel',         name:'রিল/পোস্ট',             price:50,  category:'video',   orderable:true,  free:false},
  {id:'mahfil',       name:'মাহফিল পোস্টার',         price:99,  category:'print',   orderable:true,  free:false},
  {id:'banner',       name:'সাইনবোর্ড/ব্যানার',       price:80,  category:'print',   orderable:true,  free:false},
  {id:'presentation', name:'প্রেজেন্টেশন',           price:60,  category:'career',  orderable:true,  free:false},
  {id:'blogger',      name:'Blogger সেটআপ',          price:100, category:'web',     orderable:true,  free:false},
  {id:'photocard',    name:'মাহফিল ফটোকার্ড',        price:0,   category:'print',   orderable:false, free:true, href:'/mahfil.html'},
  {id:'free-tools',   name:'ফ্রি টুলস',              price:0,   category:'web',     orderable:false, free:true, href:'/tools.html'}
];
// Legacy packages: kept separate, prices unchanged, owner decision pending.
window.SM_LEGACY_PACKAGES = [
  {id:'photo-edit', name:'পণ্যের ছবি প্রিমিয়াম এডিট', price:30,  category:'design', orderable:true, legacy:true},
  {id:'ai-ad',      name:'AI অ্যাড ভিডিও',            price:80,  category:'video',  orderable:true, legacy:true},
  {id:'monthly',    name:'মাসিক সোশ্যাল প্যাকেজ',      price:499, category:'content',orderable:true, legacy:true, suffix:'/মাস'},
  {id:'starter',    name:'Starter প্যাকেজ',           price:50,  category:'content',orderable:true, legacy:true},
  {id:'growth',     name:'Growth প্যাকেজ',            price:150, category:'content',orderable:true, legacy:true},
  {id:'business',   name:'Business প্যাকেজ',          price:599, category:'content',orderable:true, legacy:true}
];
// Old preselect aliases (homepage links) -> stable IDs.
window.SM_SERVICE_ALIASES = {video:'reel', photo:'photo-edit', ai:'ai-ad'};
window.smResolveServiceId = function(id){
  if(!id || typeof id !== 'string') return null;
  id = id.trim().toLowerCase();
  return window.SM_SERVICE_ALIASES[id] || id;
};
window.smServiceById = function(id){
  var rid = window.smResolveServiceId(id);
  if(!rid) return null;
  var all = window.SM_SERVICES.concat(window.SM_LEGACY_PACKAGES);
  for(var i=0;i<all.length;i++) if(all[i].id === rid) return all[i];
  return null;
};
window.smServiceByName = function(name){
  if(!name) return null;
  var all = window.SM_SERVICES.concat(window.SM_LEGACY_PACKAGES);
  for(var i=0;i<all.length;i++) if(all[i].name === name) return all[i];
  return null;
};
window.smBnNum = function(n){ return Number(n||0).toLocaleString('bn-BD'); };
window.smPriceLabel = function(s){ return !s ? '—' : (s.free ? 'ফ্রি' : window.smBnNum(s.price) + '৳' + (s.suffix || '')); };
window.smHalfAdvance = function(s){ return !s || s.free ? 0 : Math.ceil(s.price/2); };
// Build the order/dashboard <select> from the canonical catalog.
// Free / non-orderable services never enter the order select.
window.smBuildServiceOptions = function(sel){
  if(!sel) return false;
  sel.innerHTML = '';
  var ph = document.createElement('option');
  ph.value = ''; ph.textContent = '— বাছুন —';
  sel.appendChild(ph);
  function group(label, items){
    var g = document.createElement('optgroup'); g.label = label;
    items.forEach(function(s){
      var o = document.createElement('option');
      o.value = s.id;
      o.dataset.price = s.price;
      o.dataset.name = s.name;
      o.textContent = s.name + ' — ' + window.smPriceLabel(s);
      g.appendChild(o);
    });
    sel.appendChild(g);
  }
  group('সার্ভিস (১২টির মধ্যে অর্ডারযোগ্য ১০টি)', window.SM_SERVICES.filter(function(s){ return s.orderable; }));
  group('Legacy Packages (মালিকের সিদ্ধান্ত বাকি)', window.SM_LEGACY_PACKAGES.filter(function(s){ return s.orderable; }));
  return true;
};
// Preselect by stable ID/alias. Invalid or non-orderable IDs fail gracefully.
window.smPreselectService = function(sel, rawId){
  var s = window.smServiceById(rawId);
  if(!sel || !s || !s.orderable) return false;
  sel.value = s.id;
  return sel.value === s.id;
};
