// SM DIGITAL Marketplace prototype — DEMO data only. No real money, no real customers.
// Own services come from ../assets/services.js (window.SM_SERVICES) — single source of truth.
window.SM_CATEGORIES = [
  {id:'design', bn:'ডিজাইন', en:'Design', icon:'🎨'},
  {id:'content', bn:'কনটেন্ট', en:'Content', icon:'✍️'},
  {id:'video', bn:'ভিডিও ও রিল', en:'Video & Reels', icon:'🎬'},
  {id:'career', bn:'ক্যারিয়ার', en:'Career', icon:'💼'},
  {id:'web', bn:'ওয়েব', en:'Web', icon:'🌐'},
  {id:'print', bn:'প্রিন্ট ও ব্যানার', en:'Print & Banner', icon:'🖨️'}
];
window.SM_SERVICE_META = {
  hashtag:{cat:'content',desc:'ট্রেন্ডিং হ্যাশট্যাগ ও SEO কিওয়ার্ড সেট',days:1},
  caption:{cat:'content',desc:'পোস্টের ক্যাপশন ও প্রোফাইল বায়ো',days:1},
  logo:{cat:'design',desc:'লোগো ও কভার ডিজাইন, সোর্স ফাইলসহ',days:2},
  thumbnail:{cat:'video',desc:'ক্লিক-যোগ্য YouTube থাম্বনেইল',days:1},
  cv:{cat:'career',desc:'ATS-বান্ধব পেশাদার CV',days:2},
  reel:{cat:'video',desc:'রিল/পোস্ট ডিজাইন ও এডিট',days:2},
  mahfil:{cat:'print',desc:'মাহফিল পোস্টার প্রিমিয়াম ডিজাইন',days:2},
  banner:{cat:'print',desc:'সাইনবোর্ড ও ব্যানার ডিজাইন',days:3},
  presentation:{cat:'career',desc:'স্লাইড প্রেজেন্টেশন ডিজাইন',days:3},
  blogger:{cat:'web',desc:'Blogger সাইট সেটআপ ও থিম',days:3}
};
window.SM_LEGACY = (window.SM_LEGACY_PACKAGES||[]).filter(function(p){return p.id!=='photo-edit';});
// Third-party providers: DEMO profiles only, not real people/businesses.
window.SM_PROVIDERS = [
  {id:'demo-rahim',name:'ডেমো প্রোভাইডার — রহিম ডিজাইন',area:'ঢাকা (ডেমো)',joined:'2026',bio:'ডেমো প্রোফাইল: লোগো ও ব্র্যান্ডিং। এটি বাস্তব ব্যবসা নয়।',status:'approved'},
  {id:'demo-nusrat',name:'ডেমো প্রোভাইডার — নুসরাত কনটেন্ট',area:'চট্টগ্রাম (ডেমো)',joined:'2026',bio:'ডেমো প্রোফাইল: ক্যাপশন ও কনটেন্ট লেখা। এটি বাস্তব ব্যবসা নয়।',status:'approved'},
  {id:'demo-tanvir',name:'ডেমো প্রোভাইডার — তানভীর ভিডিও',area:'সিলেট (ডেমো)',joined:'2026',bio:'ডেমো প্রোফাইল: রিল এডিটিং। এটি বাস্তব ব্যবসা নয়।',status:'pending'}
];
window.SM_PROVIDER_SERVICES = [
  {id:'tp-logo',provider:'demo-rahim',name:'লোগো ডিজাইন (ডেমো প্রোভাইডার)',cat:'design',price:150,days:3,desc:'ডেমো লিস্টিং — আসল অর্ডার নয়।',status:'approved'},
  {id:'tp-caption',provider:'demo-nusrat',name:'ক্যাপশন প্যাক ১০টি (ডেমো)',cat:'content',price:120,days:2,desc:'ডেমো লিস্টিং — আসল অর্ডার নয়।',status:'approved'},
  {id:'tp-reel',provider:'demo-tanvir',name:'রিল এডিট (ডেমো)',cat:'video',price:200,days:2,desc:'ডেমো লিস্টিং — অনুমোদনের অপেক্ষায়।',status:'pending'}
];
window.SM_FAQ = [
  {q:'এটি কি আসল মার্কেটপ্লেস?',a:'না। এটি Phase 2 লোকাল প্রোটোটাইপ। সব অর্ডার ডেমো, কোনো টাকা লেনদেন হয় না।'},
  {q:'আসল অর্ডার কোথায় করব?',a:'SM DIGITAL-এর মূল Order পেজে। প্রোটোটাইপ থেকে আসল অর্ডার হয় না।'},
  {q:'প্রোভাইডার হিসেবে যোগ দিতে পারি?',a:'প্রোটোটাইপে ডেমো রেজিস্ট্রেশন দেখানো হয়েছে। আসল চালুর সিদ্ধান্ত মালিকের অনুমোদনের পর।'},
  {q:'পেমেন্ট কীভাবে?',a:'আসল সার্ভিসে অর্ধেক অগ্রিম bKash/Nagad (মূল সাইটে)। প্রোটোটাইপে পেমেন্ট নেই।'}
];
