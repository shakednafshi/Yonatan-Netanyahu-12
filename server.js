// שרת פשוט ללא תלויות חיצוניות. דורש Node 18 ומעלה.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '1234';
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, 'data.json');
const PUBLIC = path.join(__dirname, 'public');

const DEFAULTS = {
  buildingName: 'יונתן נתניהו 12',
  city: 'אשקלון',
  showWeather: true,
  showNews: true,
  rotateSeconds: 20,
  cleanTable: {
    enabled: true, title: 'שירותי ניקיון וגינון - impact', phone: '050-6556653',
    rows: [
      { name: 'לובי קומתי', days: [0, 2, 4] },
      { name: 'חדר מדרגות צד א', days: [1] },
      { name: 'חדר מדרגות צד ב', days: [3] },
      { name: 'לובי בניין', days: [0, 1, 2, 3, 4, 5] },
      { name: 'מעליות', days: [0, 1, 2, 3, 4, 5] },
    ],
  },
  contactName: 'ועד הבית',
  contactPhone: '',
  music: { enabled: true, volume: 40 },
  slides: [
    { id: 't1', type: 'tip', theme: 'fire', icon: '🧯', title: '', text: 'בדקו אחת לחצי שנה שגלאי העשן בבית תקין ושהסוללה שלו פועלת.', active: true },
    { id: 't6', type: 'tip', theme: 'clean', icon: '🧹', title: '', text: 'שומרים על לובי נקי: זורקים פסולת לפח, ומדווחים לוועד על לכלוך חריג.', active: true },
    { id: 't5', type: 'tip', theme: 'electric', icon: '⚡', title: '', text: 'לחצו אחת לחודש על כפתור הבדיקה (TEST) במפסק המגן (הפחת) בלוח החשמל. אם החשמל לא נותק, הזמינו חשמלאי.', active: true },
    { id: 'f1', type: 'fact', theme: 'sea', icon: '🐙', title: '', text: 'לתמנון יש שלושה לבבות.', active: true },
    { id: 't2', type: 'tip', theme: 'water', icon: '💧', title: '', text: 'סגרו את הברז בזמן צחצוח שיניים. זה חוסך הרבה מים לאורך השנה.', active: true },
    { id: 'f2', type: 'fact', theme: 'sea', icon: '🌊', title: '', text: 'ים המלח הוא הנקודה הנמוכה ביותר ביבשה על פני כדור הארץ.', active: true },
    { id: 't3', type: 'tip', theme: 'recycle', icon: '♻️', title: '', text: 'הפרידו אריזות, נייר וזכוכית לפחי המחזור המתאימים בבניין.', active: true },
    { id: 'f3', type: 'fact', theme: 'nature', icon: '🐝', title: '', text: 'לדבורה יש חמש עיניים.', active: true },
    { id: 't4', type: 'tip', theme: 'health', icon: '🚶', title: '', text: 'הליכה של חצי שעה ביום טובה ללב ולמצב הרוח.', active: true },
    { id: 'f4', type: 'fact', theme: 'space', icon: '🌙', title: '', text: 'הירח מתרחק מכדור הארץ בכ־3.8 סנטימטרים בכל שנה.', active: true },
  ],
  urgent: { text: '', active: false },
  announcements: [{ id: '1', text: 'ברוכים הבאים! כאן יופיעו הודעות הוועד.', active: true }],
  cleaning: { days: [0, 1, 2, 3, 4], time: '08:00', note: '' },
  updated: Date.now(),
};

function load() {
  try { return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) }; }
  catch { return { ...DEFAULTS }; }
}
function save(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
}

// ---------- מזג אוויר (Open-Meteo, חינמי וללא מפתח) ----------
const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  try { const v = await fn(); cache.set(key, { t: Date.now(), v }); return v; }
  catch (e) { console.error(key, e.message); return hit ? hit.v : null; }
}
const getJSON = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'lobby-tv/1.0' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
async function getWeather(city) {
  return cached('w:' + city, 15 * 60 * 1000, async () => {
    const g = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=he`);
    if (!g.results || !g.results.length) throw new Error('city not found');
    const { latitude, longitude, name } = g.results[0];
    const f = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
      `&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=3`);
    return {
      city: name,
      now: { temp: Math.round(f.current.temperature_2m), code: f.current.weather_code, wind: Math.round(f.current.wind_speed_10m) },
      days: f.daily.time.map((t, i) => ({ date: t, max: Math.round(f.daily.temperature_2m_max[i]), min: Math.round(f.daily.temperature_2m_min[i]), code: f.daily.weather_code[i] })),
    };
  });
}

// ---------- חדשות Ynet (RSS) ----------
async function getNews() {
  return cached('news', 10 * 60 * 1000, async () => {
    const r = await fetch('https://www.ynet.co.il/Integration/StoryRss2.xml', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lobby-tv/1.0)' }, signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const xml = await r.text();
    const titles = [];
    for (const m of xml.matchAll(/<item>[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/g)) {
      const t = m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&#39;/g, "'").trim();
      if (t) titles.push(t);
    }
    return titles.slice(0, 12);
  });
}

// ---------- שרת ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((ok, no) => {
  let s = ''; req.on('data', (c) => { s += c; if (s.length > 1e6) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } });
});
const authed = (req) => req.headers['x-admin-password'] === ADMIN_PASSWORD;

function clean(b, old) {
  const s = (v, n) => String(v ?? '').slice(0, n);
  return {
    ...old,
    buildingName: s(b.buildingName, 60),
    city: s(b.city, 60),
    showWeather: !!b.showWeather,
    showNews: !!b.showNews,
    rotateSeconds: Math.min(60, Math.max(4, Number(b.rotateSeconds) || 12)),
    announcements: (Array.isArray(b.announcements) ? b.announcements : []).slice(0, 50).map((a, i) => ({ id: s(a.id || i, 40), text: s(a.text, 400), active: !!a.active, until: /^\d{4}-\d{2}-\d{2}$/.test(a.until || '') ? a.until : '' })).filter((a) => a.text.trim()),
    urgent: { text: s(b.urgent?.text, 200), active: !!b.urgent?.active && !!String(b.urgent?.text || '').trim() },
    cleanTable: {
      enabled: !!b.cleanTable?.enabled, title: s(b.cleanTable?.title, 60), phone: s(b.cleanTable?.phone, 30),
      rows: (Array.isArray(b.cleanTable?.rows) ? b.cleanTable.rows : []).slice(0, 20).map((r) => ({ name: s(r.name, 40), days: (Array.isArray(r.days) ? r.days : []).map(Number).filter((n) => n >= 0 && n <= 6) })).filter((r) => r.name.trim()),
    },
    contactName: s(b.contactName, 40),
    contactPhone: s(b.contactPhone, 30),
    music: { enabled: !!b.music?.enabled, volume: Number.isFinite(Number(b.music?.volume)) ? Math.min(100, Math.max(0, Number(b.music.volume))) : 40 },
    slides: (Array.isArray(b.slides) ? b.slides : []).slice(0, 100).map((x, i) => ({ id: s(x.id || i, 40), type: ['tip', 'fact', 'custom'].includes(x.type) ? x.type : 'custom', title: s(x.title, 60), icon: s(x.icon, 8), theme: ['electric','water','clean','recycle','fire','health','nature','space','sea'].includes(x.theme) ? x.theme : '', text: s(x.text, 500), active: !!x.active })).filter((x) => x.text.trim()),
    cleaning: {
      days: (Array.isArray(b.cleaning?.days) ? b.cleaning.days : []).map(Number).filter((n) => n >= 0 && n <= 6),
      time: s(b.cleaning?.time, 10),
      note: s(b.cleaning?.note, 120),
    },
    updated: Date.now(),
  };
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/state') {
      const d = load();
      const [weather, news] = await Promise.all([d.showWeather ? getWeather(d.city) : null, d.showNews ? getNews() : null]);
      return send(res, 200, { ...d, weather, news });
    }
    if (url.pathname === '/api/music') {
      let files = [];
      try { files = fs.readdirSync(path.join(PUBLIC, 'music')).filter((f) => /\.(mp3|ogg|m4a|wav)$/i.test(f)); } catch {}
      return send(res, 200, files.map((f) => '/music/' + encodeURIComponent(f)));
    }
    if (url.pathname === '/api/admin/data') {
      if (!authed(req)) return send(res, 401, { error: 'unauthorized' });
      if (req.method === 'GET') return send(res, 200, load());
      if (req.method === 'POST') { const d = clean(await readBody(req), load()); save(d); return send(res, 200, d); }
    }
    let p = url.pathname === '/' || url.pathname === '/tv' ? '/tv.html' : url.pathname === '/admin' ? '/admin.html' : url.pathname;
    const file = path.normalize(path.join(PUBLIC, decodeURIComponent(p)));
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Not found', 'text/plain');
    const buf = fs.readFileSync(file); const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
    if (m && type.startsWith('audio/')) {
      const start = m[1] ? +m[1] : 0, end = m[2] ? Math.min(+m[2], buf.length - 1) : buf.length - 1;
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${buf.length}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return res.end(buf.subarray(start, end + 1));
    }
    send(res, 200, buf, type);
  } catch (e) { console.error(e); send(res, 500, { error: 'server error' }); }
}).listen(PORT, () => {
  console.log(`Lobby TV running on port ${PORT}`);
  if (ADMIN_PASSWORD === '1234') console.warn('אזהרה: סיסמת ברירת מחדל! הגדר ADMIN_PASSWORD.');
});
