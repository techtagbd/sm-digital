# Security Audit (read-only, code-level)
- _headers draft তৈরি (preview/_headers): CSP Report-Only (Clerk/Supabase/PostHog/Sentry/Fonts/jsdelivr allow), nosniff, SAMEORIGIN, Referrer/Permissions-Policy, HSTS. Production-এ যায়নি; compatibility: Report-Only বলে কিছু block হবে না, report দেখে পরে enforce।
- Secret: Phase 0 scan-এ service_role/sk_live/private key পাওয়া যায়নি। Public anon/publishable key স্বাভাবিক।
- Supabase RLS / Clerk config: dashboard access ছাড়া NOT VERIFIED। Code-এ Clerk+Supabase ব্যবহারের ইঙ্গিত Phase 0-তে পাওয়া গেছে।
- Order-notice draft: env-only secret, validation, duplicate guard, rate-limit পরিকল্পনা (WAF rule+Turnstile পরে)। Telegram send NOT TESTED।
- ঝুঁকি: inline JS-এর জন্য CSP-তে unsafe-inline লাগছে; ধীরে external JS-এ তুললে কঠোর CSP সম্ভব।
