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
  shabbatModel: 2,
  cleanTable: {
    shabbat: true, enabled: true, title: 'שירותי ניקיון וגינון - impact', phone: '050-6556653',
    rows: [
      { name: 'לובי קומתי', days: [0, 2, 4] },
      { name: 'חדר מדרגות צד א', days: [1] },
      { name: 'חדר מדרגות צד ב', days: [3] },
      { name: 'לובי בניין', days: [0, 1, 2, 3, 4, 5] },
      { name: 'מעליות', days: [0, 1, 2, 3, 4, 5] },
    ],
  },
  contactName: '',
  contactPhone: '',
  music: { enabled: true, volume: 40 },
  holidays: { mute: true, items: { rosh: { on: true, before: 3 }, kippur: { on: true, before: 3 }, sukkot: { on: true, before: 3 }, hanukkah: { on: true }, purim: { on: true, before: 3 }, pesach: { on: true, before: 5 }, atzmaut: { on: true }, shavuot: { on: true, before: 3 } } },
  slides: [
    { id: 't1', type: 'tip', theme: 'fire', icon: '🧯', title: '', text: 'בדקו אחת לחצי שנה שגלאי העשן בבית תקין ושהסוללה שלו פועלת.', active: true },
    { id: 't6', type: 'tip', theme: 'clean', icon: '🧹', title: '', text: 'שומרים על לובי נקי: זורקים פסולת לפח, ומדווחים לוועד על לכלוך חריג.', active: true },
    { id: 't5', type: 'tip', theme: 'electric', icon: '⚡', title: '', text: 'לחצו אחת לחודש על כפתור הבדיקה (TEST) במפסק המגן (הפחת) בלוח החשמל. אם החשמל לא נותק, הזמינו חשמלאי.', active: true },
    { id: 'f1', type: 'fact', theme: 'sea', icon: '🐙', title: '', text: 'לתמנון יש שלושה לבבות.', active: true },
    { id: 't2', type: 'tip', theme: 'water', icon: '💧', title: '', text: 'סגרו את הברז בזמן צחצוח שיניים. זה חוסך הרבה מים לאורך השנה.', active: true },
    { id: 'f2', type: 'fact', theme: 'sea', icon: '🌊', title: '', text: 'ים המלח הוא הנקודה הנמוכה ביותר ביבשה על פני כדור הארץ.', active: true },
    { id: 't3', type: 'tip', theme: 'recycle', icon: '♻️', title: '', text: 'הפרידו אריזות, נייר וזכוכית לפחי המחזור המתאימים בבניין.', active: true },
    { id: 'f3', type: 'fact', theme: 'honey', icon: '🐝', title: '', text: 'לדבורה יש חמש עיניים.', active: true },
    { id: 't4', type: 'tip', theme: 'health', icon: '🚶', title: '', text: 'הליכה של חצי שעה ביום טובה ללב ולמצב הרוח.', active: true },
    { id: 'f4', type: 'fact', theme: 'space', icon: '🌙', title: '', text: 'הירח מתרחק מכדור הארץ בכ־3.8 סנטימטרים בכל שנה.', active: true },
    { id: 'p1', type: 'tip', theme: 'tip', icon: '🐾', title: '', text: 'טיפול בבעלי חיים: אנא הקפידו על חיסון בעלי החיים, קשירה ואיסוף גללים להנאת הדיירים.', active: true },
    { id: 'sh1', type: 'tip', theme: 'tip', icon: '🕯️', title: '', text: 'שבת שלום לכם ולכל בני משפחתכם! שבת של אור, שמחה, שלום וברכה.', active: true, shabbat: true, days: [] },
  ],
  urgent: { text: '', active: false },
  announcements: [{ id: "1", text: "הבניין מצולם ומוקלט 24/7", active: true, until: '' }, { id: "n1798054910570", text: "אנא אקפידו לא להחנות במעברים ובאזורים המסומנים.", active: true, until: '' }, { id: "n1798086839897", text: "השטחים המשותפים מתוחזקים עבור כולנו – נשמח לשמור יחד על לובי, מעלית וחדר מדרגות נקיים ומסודרים.", active: true, until: '' }, { id: "n1798086907522", text: "נא לא לשחק משחקי כדור בלובי הבניין.", active: true, until: '' }, { id: "n1798086948413", text: "בהתאם להוראות בטיחות וכיבוי אש, נא לפנות ציוד מחדרי המדרגות.", active: true, until: '' }, { id: "n1798087039901", text: "אריזות וקרטונים גדולים – נא להוריד ישירות לפחים הייעודיים ולא להשאיר בחדר המדרגות או בלובי.", active: true, until: '' }, { id: "n1798097086195", text: "בימים גשומים מומלץ לנער מטריות בכניסה וללכת בזהירות על הרצפה הרטובה בלובי.", active: true, until: '' }, { id: "n1798098114465", text: "ברוכים הבאים ליונתן נתניהו 12. מאחלים לכולנו יום שקט, נעים ומלא בשכנות טובה.", active: true, until: '' }],
  cleaning: { enabled: true, days: [0, 1, 2, 3, 4], time: '07:00', note: '' },
  updated: Date.now(),
};

// ימי תצוגה: מערך של 0 (ראשון) עד 6 (שבת). ללא נתון = כל הימים
function dayList(d) { return Array.isArray(d) ? [...new Set(d.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))] : [0, 1, 2, 3, 4, 5, 6]; }

function load() {
  try {
    const d = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')) };
    if (d.shabbatModel !== 2 && Array.isArray(d.slides)) { d.slides = d.slides.map((x) => (x.shabbat ? { ...x, days: [] } : x)); d.shabbatModel = 2; } // מודל ישן: שקופית שבת הופיעה רק בשבת
    return d;
  }
  catch { return { ...DEFAULTS }; }
}
function save(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(d, null, 2));
}

// ---------- מזג אוויר (Open-Meteo, חינמי וללא מפתח) ----------
const cache = new Map(), inflight = new Map(), errors = {};
function refresh(key, ttlMs, fn) {
  if (inflight.has(key)) return inflight.get(key);
  const p = fn()
    .then((v) => { cache.set(key, { t: Date.now(), v }); errors[key] = null; return v; })
    .catch((e) => {
      errors[key] = e.message; console.error(key, e.message);
      const old = cache.get(key);
      cache.set(key, { t: Date.now() - ttlMs + 2 * 60 * 1000, v: old ? old.v : null }); // ניסיון חוזר בעוד 2 דקות
      return old ? old.v : null;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p); return p;
}
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.t < ttlMs) return hit.v;
  if (hit && hit.v != null) { refresh(key, ttlMs, fn); return hit.v; } // מחזירים מיד את הישן ומרעננים ברקע
  return refresh(key, ttlMs, fn);
}
const getJSON = async (url) => {
  const r = await fetch(url, { headers: { 'User-Agent': 'lobby-tv/1.0 github.com/lobby-tv-building-committee' }, signal: AbortSignal.timeout(7000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
};
// קואורדינטות מובנות לערים נפוצות, כדי לא להיות תלויים בחיפוש לפי שם
const CITIES = {
  אשקלון: [31.6688, 34.5743], תלאביב: [32.0853, 34.7818], ירושלים: [31.7683, 35.2137], חיפה: [32.794, 34.9896],
  בארשבע: [31.253, 34.7915], אשדוד: [31.8044, 34.6553], ראשוןלציון: [31.973, 34.7925],
  פתחתקווה: [32.084, 34.8878], נתניה: [32.3215, 34.8532], רחובות: [31.8928, 34.8113], חולון: [32.0114, 34.7748],
  בתים: [32.0172, 34.7479], רמתגן: [32.0684, 34.8248], הרצליה: [32.1663, 34.8436], כפרסבא: [32.178, 34.9076],
  רעננה: [32.1848, 34.8713], מודיעין: [31.8969, 35.0095], קריתגת: [31.61, 34.7642], נתיבות: [31.4175, 34.5897],
  שדרות: [31.525, 34.5964], אילת: [29.5577, 34.9519], טבריה: [32.7922, 35.5312], נצרת: [32.6996, 35.3035],
  עכו: [32.9281, 35.0818], נהריה: [33.0058, 35.0981], קריתשמונה: [33.2075, 35.5696], עפולה: [32.6078, 35.2897],
  כרמיאל: [32.9191, 35.2923], לוד: [31.9515, 34.8955], רמלה: [31.9279, 34.8625], הודהשרון: [32.1506, 34.8887],
  ראשהעין: [32.0956, 34.9566], יבנה: [31.8775, 34.7378], גדרה: [31.8136, 34.7798], דימונה: [31.0667, 35.0333], ערד: [31.2589, 35.2128],
};
const norm = (c) => String(c || '').replace(/[\s"'׳״\-־,.]/g, '').replace(/יפו$/, '');
async function omForecast(lat, lon) {
  const f = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto&forecast_days=3`);
  return {
    now: { temp: Math.round(f.current.temperature_2m), code: f.current.weather_code, wind: Math.round(f.current.wind_speed_10m) },
    days: f.daily.time.map((t, i) => ({ date: t, max: Math.round(f.daily.temperature_2m_max[i]), min: Math.round(f.daily.temperature_2m_min[i]), code: f.daily.weather_code[i] })),
  };
}
// שירות גיבוי: המכון המטאורולוגי הנורבגי (met.no)
function metCode(sym) {
  const s = String(sym || '').replace(/_(day|night|polartwilight)$/, '');
  if (s.includes('thunder')) return 95;
  if (s.includes('sleet')) return 67;
  if (s.includes('snow')) return 71;
  if (s.startsWith('heavyrain')) return 65;
  if (s.includes('rain')) return 61;
  if (s === 'fog') return 45;
  const m = { clearsky: 0, fair: 1, partlycloudy: 2, cloudy: 3 };
  return m[s] !== undefined ? m[s] : 3;
}
async function metForecast(lat, lon) {
  const f = await getJSON(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`);
  const ts = f.properties.timeseries;
  const dFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' });
  const hFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', hour12: false });
  const byDay = new Map();
  for (const e of ts) {
    const t = new Date(e.time); const day = dFmt.format(t); const hour = parseInt(hFmt.format(t), 10) % 24;
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day).push({ hour, temp: e.data.instant.details.air_temperature, sym: (e.data.next_1_hours || e.data.next_6_hours || {}).summary });
  }
  const days = [...byDay.keys()].sort().slice(0, 3).map((day) => {
    const a = byDay.get(day); const temps = a.map((x) => x.temp);
    const pick = a.filter((x) => x.sym).sort((x, y) => Math.abs(x.hour - 12) - Math.abs(y.hour - 12))[0];
    return { date: day, max: Math.round(Math.max(...temps)), min: Math.round(Math.min(...temps)), code: metCode(pick && pick.sym && pick.sym.symbol_code) };
  });
  const cur = ts[0].data;
  return {
    now: { temp: Math.round(cur.instant.details.air_temperature), code: metCode(((cur.next_1_hours || cur.next_6_hours || {}).summary || {}).symbol_code), wind: Math.round((cur.instant.details.wind_speed || 0) * 3.6) },
    days,
  };
}
async function getWeather(city) {
  return cached('w:' + city, 15 * 60 * 1000, async () => {
    let lat, lon, name = city;
    const known = CITIES[norm(city)];
    if (known) [lat, lon] = known;
    else {
      const g = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=he&countryCode=IL`);
      if (!g.results || !g.results.length) throw new Error('city not found: ' + city);
      ({ latitude: lat, longitude: lon, name } = g.results[0]);
    }
    let data;
    try { data = await omForecast(lat, lon); }
    catch (e1) {
      try { data = await metForecast(lat, lon); }
      catch (e2) { throw new Error('open-meteo: ' + e1.message + ' | met.no: ' + e2.message); }
    }
    return { city: name, ...data };
  });
}

// ---------- חדשות Ynet (RSS) ----------
async function getNews() {
  return cached('news', 10 * 60 * 1000, async () => {
    const r = await fetch('https://www.ynet.co.il/Integration/StoryRss2.xml', {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lobby-tv/1.0)' }, signal: AbortSignal.timeout(7000),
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
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4', '.wav': 'audio/wav' };
const send = (res, code, body, type = 'application/json; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
const readBody = (req) => new Promise((ok, no) => {
  let s = ''; req.on('data', (c) => { s += c; if (s.length > 1e6) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } });
});
const authed = (req) => req.headers['x-admin-password'] === ADMIN_PASSWORD;

// חגי ישראל: לכל חג מתג הצגה, ולחלק מהם "כמה ימים לפני החג להתחיל להציג" (0 עד 30)
function cleanHolidays(h, old) {
  const base = DEFAULTS.holidays, src = h && typeof h === 'object' ? h : (old || base), items = {};
  for (const k of Object.keys(base.items)) {
    const it = (src.items && src.items[k]) || {}, def = base.items[k];
    items[k] = { on: it.on !== false };
    if (def.before !== undefined) { const n = Math.round(Number(it.before)); items[k].before = Number.isFinite(n) && it.before !== '' && it.before !== null ? Math.min(30, Math.max(0, n)) : def.before; }
  }
  return { mute: src.mute !== false, items };
}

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
      enabled: !!b.cleanTable?.enabled, shabbat: b.cleanTable?.shabbat !== false, days: dayList(b.cleanTable?.days), title: s(b.cleanTable?.title, 60), phone: s(b.cleanTable?.phone, 30),
      rows: (Array.isArray(b.cleanTable?.rows) ? b.cleanTable.rows : []).slice(0, 20).map((r) => ({ name: s(r.name, 40), days: (Array.isArray(r.days) ? r.days : []).map(Number).filter((n) => n >= 0 && n <= 6) })).filter((r) => r.name.trim()),
    },
    contactName: s(b.contactName, 40),
    contactPhone: s(b.contactPhone, 30),
    music: { enabled: !!b.music?.enabled, volume: Number.isFinite(Number(b.music?.volume)) ? Math.min(100, Math.max(0, Number(b.music.volume))) : 40 },
    shabbatModel: 2,
    holidays: cleanHolidays(b.holidays, old.holidays),
    slides: (Array.isArray(b.slides) ? b.slides : []).slice(0, 100).map((x, i) => ({ id: s(x.id || i, 40), type: ['tip', 'fact', 'custom'].includes(x.type) ? x.type : 'custom', title: s(x.title, 60), icon: s(x.icon, 8), theme: ['electric','water','clean','recycle','fire','health','nature','honey','space','sea'].includes(x.theme) ? x.theme : '', text: s(x.text, 500), active: !!x.active, shabbat: !!x.shabbat, days: (b.shabbatModel !== 2 && x.shabbat) ? [] : dayList(x.days) })).filter((x) => x.text.trim()),
    cleaning: {
      enabled: b.cleaning?.enabled !== false,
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
    if (url.pathname === '/api/health') {
      return send(res, 200, { ok: true, time: new Date().toISOString(), errors });
    }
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
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': type.startsWith('image/jpeg') ? 'public, max-age=86400' : 'no-store' }); return res.end(buf);
  } catch (e) { console.error(e); send(res, 500, { error: 'server error' }); }
}).listen(PORT, () => {
  console.log(`Lobby TV running on port ${PORT}`);
  const warm = () => { const d = load(); if (d.showWeather) getWeather(d.city); if (d.showNews) getNews(); };
  warm(); setInterval(warm, 5 * 60 * 1000); // מחממים את המטמון כדי שהמסך יטען מהר
  if (ADMIN_PASSWORD === '1234') console.warn('אזהרה: סיסמת ברירת מחדל! הגדר ADMIN_PASSWORD.');
});
