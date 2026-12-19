# Test Report
| Test | Status |
|---|---|
|Backup sha256 মিল (parent report)|PASS (নিজে পুনরায় ছোঁয়া হয়নি)|
|Catalog 12 সার্ভিস homepage থেকে বের করা|PASS|
|Price reconciliation টেবিল|PASS|
|Premium preview ফাইল তৈরি (title/meta/lang/canonical)|PASS (static check)|
|Dark theme CSS tokens|PASS (static check)|
|_headers draft|PASS (static check), live header NOT TESTED|
|Order-notice Telegram send|NOT TESTED (secret নেই)|
|12 পেজে theme প্রয়োগ|BLOCKED (security gate: repo copy/execute নিষেধ)|
|Local server HTTP 200 সব পেজ|BLOCKED (একই কারণ)|
|Mobile screenshot|NOT TESTED|
|Login/logout, dashboard, track live|NOT TESTED|
|Console errors|NOT TESTED|
|PWA/manifest/sw live|NOT TESTED|
