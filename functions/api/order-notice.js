// DRAFT ONLY (Phase 1 preview) — Cloudflare Pages Function port of api/order-notice.js.
// NOT deployed, NOT tested against Telegram. Secrets come from env only, never frontend.
// Env needed (owner sets in Cloudflare dashboard): TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
const seen = new Map(); // best-effort duplicate guard per isolate; use KV/D1 later if needed
function json(obj, status){ return new Response(JSON.stringify(obj), {status: status||200, headers:{'content-type':'application/json'}}); }
export async function onRequestPost(context){
  const {request, env} = context;
  if(!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json({ok:false,error:'not_configured'},503);
  let body;
  try{ body = await request.json(); }catch(e){ return json({ok:false,error:'bad_json'},400); }
  const orderId = String(body.orderId||'').trim().slice(0,40);
  const service = String(body.service||'').trim().slice(0,120);
  const total = Number(body.total);
  if(!/^SMD-[A-Za-z0-9-]{4,}$/.test(orderId) || !service || !Number.isFinite(total) || total<0 || total>100000)
    return json({ok:false,error:'validation_failed'},422);
  const now = Date.now();
  if(seen.has(orderId) && now - seen.get(orderId) < 10*60*1000) return json({ok:true,duplicate:true});
  seen.set(orderId, now);
  // Rate limiting: add Cloudflare WAF rate-limit rule on /api/order-notice (free plan) + Turnstile later.
  const text = 'নতুন অর্ডার\nID: '+orderId+'\nসার্ভিস: '+service+'\nমোট: '+total+'৳\n(পেমেন্ট মালিক যাচাই করলে তবেই confirmed)';
  const res = await fetch('https://api.telegram.org/bot'+env.TELEGRAM_BOT_TOKEN+'/sendMessage',{
    method:'POST', headers:{'content-type':'application/json'},
    body: JSON.stringify({chat_id: env.TELEGRAM_CHAT_ID, text})
  });
  if(!res.ok) return json({ok:false,error:'telegram_failed'},502);
  return json({ok:true});
}
export async function onRequest(){ return json({ok:false,error:'method_not_allowed'},405); }
