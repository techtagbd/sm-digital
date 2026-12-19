# Repository Inspection (Phase 1)
ভিত্তি: Phase 0 report + index.html plain-text পাঠ। বাকি ফাইলের line-level পুনঃপরীক্ষা BLOCKED (execution-risk security gate — repo copy/run নিষেধ, owner অনুমতি লাগবে)।

| File | Problem | Risk | Proposed fix | Test |
|---|---|---|---|---|
| index.html (stats) | '৩৭+' সার্ভিস দাবি, canonical 12-এর সঙ্গে অমিল | Medium (ভুল তথ্য) | ১২ লিখতে owner অনুমোদন | visual |
| index.html (cards) | 12 কার্ড ঠিক, দাম canonical | — | services.js থেকে render | price script |
| index.html (click FX) | প্রতিটা click-এ flower+sound+speech; বিরক্তি/accessibility | Medium | reduced-motion সম্মান, বন্ধের option | mobile manual |
| index.html (gojol) | 4 mp3 ~12.8MB, licence অনথিভুক্ত | Medium | licence নথি বা সরানো (owner সিদ্ধান্ত) | repo size |
| order.html | পুরনো দাম, 6 canonical সার্ভিস অনুপস্থিত, অতিরিক্ত পুরনো প্যাকেজ | Critical | services.js দিয়ে options+half-advance | order flow test |
| dashboard.html | একই পুরনো দাম, h1 নেই | High | একই উৎস, h1 যোগ | login test |
| premium.html | ফাঁকা body/title | Critical | preview/premium.html তৈরি | static+visual |
| tools.html | খালি title, lang=en, meta নেই | High | title/lang=bn/meta/canonical/OG | SEO check |
| track.html | h1 নেই | Low | h1 যোগ | visual |
| privacy.html, offline.html | meta description নেই | Low | meta যোগ | SEO check |
| mahfil.html, draw.html, stack.html, terabox.html | dark theme প্রয়োগ বাকি | Medium | theme-dark.css link, overlay সরানো | mobile visual |
| sitemap.xml | premium নেই | Medium | premium যোগ | sitemap check |
| robots.txt | Phase 0-তে ঠিক পাওয়া গেছে | — | অপরিবর্তিত | fetch |
| api/order-notice.js | Vercel-only, Cloudflare-এ অকার্যকর | High | preview/functions/api/order-notice.js খসড়া | NOT TESTED |
| functions/api/terabox.js | বিদ্যমান Cloudflare function (Phase 0) | — | অপরিবর্তিত | live test বাকি |
| manifest.webmanifest, sw.js | PWA আছে; dark theme-color হালনাগাদ বাকি | Low | theme_color #090D18 প্রস্তাব | install test বাকি |
| .github/workflows/site-check.yml | HTML/link/JSON check আছে; price/SEO check নেই | Medium | catalog consistency step যোগ প্রস্তাব | CI run |
| vercel.json | header শুধু Vercel-এ | High | preview/_headers খসড়া | header check বাকি |
| Clerk/Supabase code | RLS/config dashboard ছাড়া যাচাই হয়নি | High | read-only dashboard audit (owner সহ) | NOT VERIFIED |

Forms/API/auth live আচরণ: NOT TESTED এই ধাপে।
