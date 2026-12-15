// SM DIGITAL — new-order notice endpoint.
// Supabase Database Webhook (orders INSERT) POSTs here. Database Webhooks are
// unsigned, so the webhook must send our own secret in the x-webhook-secret
// header; it is compared (constant-time) with ORDER_WEBHOOK_SECRET in env.
// On a valid new order we notify the owner on Telegram using
// TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID from env. No secret lives in code.
const crypto = require('crypto');

function secretOk(given, expected) {
  if (!given || !expected) return false;
  const a = Buffer.from(String(given));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function clean(v, max) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'method_not_allowed' });
  }
  const secret = process.env.ORDER_WEBHOOK_SECRET;
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!secret || !token || !chatId) {
    return res.status(503).json({ ok: false, error: 'not_configured' });
  }
  if (!secretOk(req.headers['x-webhook-secret'], secret)) {
    return res.status(401).json({ ok: false, error: 'unauthorized' });
  }
  const body = req.body || {};
  if (body.type !== 'INSERT' || body.table !== 'orders' || !body.record) {
    return res.status(200).json({ ok: true, ignored: true });
  }
  const r = body.record;
  const items = Array.isArray(r.items)
    ? r.items.map((i) => clean(i && i.service, 80) + ' x' + clean(i && i.qty, 4)).join(', ')
    : '';
  const text = [
    '🛒 SM DIGITAL — নতুন অর্ডার',
    'অর্ডার নম্বর: ' + clean(r.id, 40),
    items ? 'সার্ভিস: ' + items : '',
    'মোট: ' + clean(r.total, 20) + '৳ | অগ্রিম: ' + clean(r.advance, 20) + '৳',
    'পেমেন্ট: ' + clean(r.method, 40),
    'যোগাযোগ: ' + clean(r.contact_number, 120),
    clean(r.note, 500),
    'ট্র্যাক: https://smdigital.dpdns.org/track.html?order=' + encodeURIComponent(clean(r.id, 40)),
  ].filter(Boolean).join('\n');

  try {
    const tg = await fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
    });
    if (!tg.ok) return res.status(502).json({ ok: false, error: 'telegram_failed' });
  } catch (e) {
    return res.status(502).json({ ok: false, error: 'telegram_failed' });
  }
  return res.status(200).json({ ok: true });
};
