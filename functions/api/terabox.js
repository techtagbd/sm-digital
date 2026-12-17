// SM DIGITAL — TeraBox public link resolver (Cloudflare Pages Function)
// Login-free: only public share links. No user cookie/password is collected,
// stored, or forwarded. Large files are never proxied; the browser is sent
// straight to TeraBox's own download link when one is issued.

const ALLOWED_HOSTS = new Set([
  'terabox.com', 'www.terabox.com',
  '1024terabox.com', 'www.1024terabox.com',
  'terabox.app', 'www.terabox.app',
  'teraboxapp.com', 'www.teraboxapp.com',
  'teraboxshare.com', 'www.teraboxshare.com',
  'teraboxlink.com', 'www.teraboxlink.com',
  'terasharefile.com', 'www.terasharefile.com',
  'terafileshare.com', 'www.terafileshare.com',
  'terasharelink.com', 'www.terasharelink.com',
  'mirrobox.com', 'www.mirrobox.com',
  'nephobox.com', 'www.nephobox.com',
  'freeterabox.com', 'www.freeterabox.com',
]);

const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
const TIMEOUT_MS = 15000;
const MAX_HTML = 512 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function extractSurl(input) {
  let url;
  try { url = new URL(String(input || '').trim()); } catch { return null; }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;
  let code = url.searchParams.get('surl') || '';
  if (!code) {
    const m = url.pathname.match(/\/s\/([A-Za-z0-9_-]+)/);
    if (m) code = m[1];
  }
  // Share codes are often written with a leading "1" that is not part of the code.
  if (code.length > 22 && code.startsWith('1')) code = code.slice(1);
  if (!/^[A-Za-z0-9_-]{10,40}$/.test(code)) return null;
  return code;
}

async function fetchText(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...options, signal: ctrl.signal, redirect: 'follow' });
    const text = (await res.text()).slice(0, MAX_HTML);
    return { res, text };
  } finally { clearTimeout(timer); }
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

async function resolveShare(code) {
  const officialUrl = `https://www.terabox.app/wap/share/filelist?surl=${encodeURIComponent(code)}`;
  const wap = await fetchText(officialUrl, {
    headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' },
  });
  const titleMatch = wap.text.match(/<title>(.*?)<\/title>/i);
  let shareName = titleMatch ? decodeEntities(titleMatch[1]).replace(/\s*-\s*Share Files Online.*$/i, '').trim() : '';
  const ogImage = decodeEntities((wap.text.match(/property="og:image"\s+content="([^"]+)"/i) || [])[1] || '');
  const tokenMatch = wap.text.match(/%28%22(.*?)%22%29/);
  const jsToken = tokenMatch ? decodeURIComponent(tokenMatch[1]) : '';
  if (!jsToken) {
    return { ok: false, status: 'not_found', shareName, officialUrl,
      message: 'লিংকটি পাওয়া যায়নি, মেয়াদ শেষ হয়েছে, অথবা লিংকটি প্রাইভেট। লিংকটি ঠিক আছে কিনা দেখে আবার চেষ্টা করুন।' };
  }

  const infoParams = new URLSearchParams({
    app_id: '250528', shorturl: code, root: '1', channel: 'dubox',
    clienttype: '0', web: '1', jsToken,
    'dp-logid': String(Math.floor(Math.random() * 9e17) + 1e17),
  });
  const info = await fetchText(`https://www.terabox.com/api/shorturlinfo?${infoParams}`, {
    headers: {
      'user-agent': UA, 'accept': 'application/json',
      'referer': `https://www.terabox.com/sharing/link?surl=${code}`,
    },
  });
  let data;
  try { data = JSON.parse(info.text); } catch { data = null; }
  if (!data) {
    return { ok: false, status: 'upstream_error', shareName, officialUrl,
      message: 'TeraBox থেকে উত্তর পাওয়া যায়নি। একটু পরে আবার চেষ্টা করুন।' };
  }
  if (data.errno === 460030) {
    return { ok: false, status: 'verify_required', shareName, thumb: ogImage, officialUrl,
      message: 'TeraBox এই মুহূর্তে যাচাই (verification) চাইছে, তাই সরাসরি ডাউনলোড লিংক দেওয়া যাচ্ছে না। নিচের বাটনে অফিসিয়াল TeraBox পেজে খুলে ডাউনলোড করুন।' };
  }
  if (data.errno !== 0 || !Array.isArray(data.list)) {
    const locked = [105, -9, 460020].includes(data.errno);
    return { ok: false, status: locked ? 'locked' : 'not_found', shareName, officialUrl,
      message: locked
        ? 'এই লিংকটি পাসওয়ার্ড/কোড দিয়ে সুরক্ষিত অথবা প্রাইভেট। অফিসিয়াল TeraBox পেজে কোড দিয়ে খুলুন।'
        : 'লিংকটি পাওয়া যায়নি বা মেয়াদ শেষ হয়েছে। লিংকটি ঠিক আছে কিনা দেখুন।' };
  }

  const files = [];
  for (const item of data.list.slice(0, 50)) {
    const file = {
      name: item.server_filename || 'file',
      size: Number(item.size || 0),
      isDir: item.isdir === 1 || item.isdir === '1',
      thumb: (item.thumbs && (item.thumbs.url3 || item.thumbs.url2 || item.thumbs.url1)) || '',
      download: '',
    };
    if (!file.isDir && item.fs_id) {
      const dlParams = new URLSearchParams({
        uk: String(data.uk || ''), sign: String(data.sign || ''),
        shareid: String(data.shareid || ''), primaryid: String(data.shareid || ''),
        timestamp: String(data.timestamp || ''), jsToken,
        fid_list: `[${item.fs_id}]`, app_id: '250528', channel: 'dubox',
        product: 'share', clienttype: '0', 'dp-logid': '', nozip: '0', web: '1',
      });
      try {
        const dl = await fetchText(`https://www.terabox.com/share/download?${dlParams}`, {
          headers: {
            'user-agent': UA, 'accept': 'application/json',
            'referer': `https://www.terabox.com/sharing/link?surl=${code}`,
              },
        });
        const dlData = JSON.parse(dl.text);
        if (dlData.errno === 0 && dlData.dlink) file.download = dlData.dlink;
      } catch { /* keep file info; UI falls back to official page */ }
    }
    files.push(file);
  }
  return { ok: true, status: 'ok', shareName: shareName || (files[0] && files[0].name) || '', officialUrl, files };
}

export async function onRequestPost({ request }) {
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, message: 'ভুল অনুরোধ।' }, 400); }
  const code = extractSurl(body && body.url);
  if (!code) {
    return json({ ok: false, status: 'bad_link',
      message: 'সঠিক TeraBox লিংক দিন। যেমন: https://1024terabox.com/s/1AbCdEfGhIjKlMnOpQrStUv' }, 400);
  }
  try {
    return json(await resolveShare(code));
  } catch {
    return json({ ok: false, status: 'upstream_error',
      officialUrl: `https://www.terabox.app/wap/share/filelist?surl=${encodeURIComponent(code)}`,
      message: 'TeraBox-এ সংযোগ করা যায়নি। একটু পরে আবার চেষ্টা করুন, অথবা অফিসিয়াল পেজে খুলুন।' }, 502);
  }
}

export async function onRequestGet() {
  return json({ ok: false, message: 'POST অনুরোধ পাঠান।' }, 405);
}
