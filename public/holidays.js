// חגי ישראל: תאריכים לפי הלוח העברי (Intl, בלי תלויות ובלי אינטרנט), שקיעה לאשקלון, והפסקת מוזיקה בימי חג.
// משמש גם את מסך הטלוויזיה וגם את דף הניהול.
(function (g) {
  const DAY = 864e5, IN_MIN = 30, OUT_MIN = 42, START_HOUR = 6; // ברכת החג מוצגת מ-06:00 בבוקר של יום החג, // כמו בשבת: 30 דקות לפני השקיעה בערב החג, 42 דקות אחריה במוצאי החג
  let HEB = null; try { HEB = new Intl.DateTimeFormat('en-u-ca-hebrew', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }); } catch { /* דפדפן ישן בלי לוח עברי: החגים לא יופיעו, שבת ושקיעה ממשיכים לעבוד */ }
  const cache = new Map();
  function heb(u) {
    let r = cache.get(u); if (r) return r;
    const p = {}; try { for (const x of HEB.formatToParts(new Date(u + 12 * 36e5))) p[x.type] = x.value; } catch { /* אין תמיכה */ }
    r = { d: +p.day || 0, m: p.month || '', y: p.year || '' }; cache.set(u, r); return r;
  }
  const uOf = (dt) => Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()); // יום אזרחי מקומי -> חצות UTC של אותו תאריך
  const ymd = (u) => { const t = new Date(u); return [t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()]; };
  function sunsetMs(y, m, d, lat = 31.669, lon = 34.571) {
    const rad = Math.PI / 180, jd = Date.UTC(y, m, d, 12) / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
    const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360, M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = Math.sin(M * rad) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * rad) * 0.000289;
    const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * rad);
    const eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * rad);
    const dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad)), yy = Math.tan(eps * rad / 2) ** 2;
    const eq = 4 / rad * (yy * Math.sin(2 * L0 * rad) - 2 * e * Math.sin(M * rad) + 4 * e * yy * Math.sin(M * rad) * Math.cos(2 * L0 * rad) - .5 * yy * yy * Math.sin(4 * L0 * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
    const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(dec)) - Math.tan(lat * rad) * Math.tan(dec)) / rad;
    return Date.UTC(y, m, d) + (720 - 4 * lon - eq + 4 * ha) * 60000;
  }
  const sun = (u) => sunsetMs(...ymd(u));
  // שם ותמונה לכל חג
  const DEFS = [
    { key: 'rosh', name: 'ראש השנה', img: 'rosh-hashana' },
    { key: 'kippur', name: 'יום כיפור', img: 'yom-kippur' },
    { key: 'sukkot', name: 'סוכות', img: 'sukkot' },
    { key: 'hanukkah', name: 'חנוכה (8 תמונות, מתחלפות בשקיעה)', img: 'hanukkah-' },
    { key: 'purim', name: 'פורים', img: 'purim' },
    { key: 'pesach', name: 'פסח', img: 'pesach' },
    { key: 'atzmaut', name: 'יום העצמאות (מוצג מיציאת יום הזיכרון)', img: 'independence' },
    { key: 'shavuot', name: 'שבועות', img: 'shavuot' },
  ];
  // מה קורה ביום אזרחי אחד: אילו חגים מציגים בו ברכה, והאם זה יום חג שבו המוזיקה נעצרת
  function info(u) {
    const h = heb(u), keys = []; let yt = false;
    if (h.m === 'Tishri') {
      if (h.d <= 2) { keys.push('rosh'); yt = true; }
      if (h.d === 10) { keys.push('kippur'); yt = true; }
      if (h.d >= 15 && h.d <= 22) { keys.push('sukkot'); if (h.d === 15 || h.d === 22) yt = true; } // סוכות ושמיני עצרת. חול המועד בלי הפסקת מוזיקה
    } else if (h.m === 'Nisan' && h.d >= 15 && h.d <= 21) { keys.push('pesach'); if (h.d === 15 || h.d === 21) yt = true; }
    else if (h.m === 'Sivan' && h.d === 6) { keys.push('shavuot'); yt = true; }
    if (h.d === 14 && (h.m === 'Adar' || h.m === 'Adar II')) keys.push('purim'); // בפורים וביום העצמאות המוזיקה ממשיכה (חוץ משבת)
    if (h.m === 'Iyar' && h.d >= 2 && h.d <= 7) { // ה' באייר, עם ההקדמות/דחיות הרשמיות: שישי או שבת -> חמישי, שני -> שלישי
      const base = u + (5 - h.d) * DAY, w = new Date(base).getUTCDay();
      if ((w === 5 ? base - DAY : w === 6 ? base - 2 * DAY : w === 1 ? base + DAY : base) === u) keys.push('atzmaut');
    }
    let mem = false; // יום השואה והגבורה: כ"ז בניסן, עם הזזה: שישי -> חמישי, ראשון -> שני
    if (h.m === 'Nisan' && h.d >= 26 && h.d <= 28) { const base = u + (27 - h.d) * DAY, w = new Date(base).getUTCDay(); mem = (w === 5 ? base - DAY : w === 0 ? base + DAY : base) === u; }
    return { keys, yt, mem };
  }
  // ימי זיכרון (השואה והגבורה, וזיכרון לחללי צה"ל): בלי מוזיקה מהערב שלפני ועד צאת היום
  const memDay = (u) => info(u).mem || info(u + DAY).keys.includes('atzmaut');
  function groupsOf(from, to) { // { מפתח: [ {first,last} ] } לימים אזרחיים בטווח
    const days = {};
    for (let u = from; u <= to; u += DAY) for (const k of info(u).keys) (days[k] = days[k] || []).push(u);
    const out = {};
    for (const k in days) { out[k] = []; let cur = null; for (const u of days[k]) { if (cur && u === cur.last + DAY) cur.last = u; else { cur = { first: u, last: u }; out[k].push(cur); } } }
    return out;
  }
  function hanukkahNight(now) { // מספר הנר (1..8) לפי רגע נתון. מתחלף בשקיעה. 0 = לא חנוכה
    const t = uOf(now), eff = now.getTime() >= sun(t) ? t + DAY : t;
    for (let i = 0; i < 8; i++) { const h = heb(eff - i * DAY); if (h.m === 'Kislev' && h.d === 25) return i + 1; }
    return 0;
  }
  const cfgOf = (cfg, k) => ({ on: !(cfg && cfg.items && cfg.items[k]) || cfg.items[k].on !== false });
  // מזהי התמונות שצריך להציג עכשיו (למשל ['rosh-hashana'] או ['hanukkah-3'])
  function active(now, cfg) {
    const t = uOf(now), out = [], gr = groupsOf(t - 9 * DAY, t + 31 * DAY);
    for (const d of DEFS) {
      if (!cfgOf(cfg, d.key).on) continue;
      if (d.key === 'hanukkah') { const n = hanukkahNight(now); if (n) out.push('hanukkah-' + n); continue; }
      for (const g2 of gr[d.key] || []) {
        const [fy, fm, fd] = ymd(g2.first), start = d.key === 'atzmaut' ? sun(g2.first - DAY) + OUT_MIN * 6e4 : new Date(fy, fm, fd, START_HOUR).getTime();
        if (now.getTime() >= start && now.getTime() <= sun(g2.last) + OUT_MIN * 6e4) { out.push(d.img); break; }
      }
    }
    return out;
  }
  function isChag(now) { // מכניסת החג עד צאתו (ימי טוב בלבד)
    const t = uOf(now), ms = now.getTime();
    if ((memDay(t) && ms <= sun(t) + OUT_MIN * 6e4) || (memDay(t + DAY) && ms >= sun(t))) return true;
    return (info(t).yt && ms <= sun(t) + OUT_MIN * 6e4) || (info(t + DAY).yt && ms >= sun(t) - IN_MIN * 6e4);
  }
  function next(key, now) { // התאריך הקרוב של החג (או הנוכחי): { first, last } כחצות UTC, או null
    const t = uOf(now);
    if (key === 'hanukkah') { for (let u = t - 8 * DAY; u <= t + 400 * DAY; u += DAY) { const h = heb(u); if (h.m === 'Kislev' && h.d === 25 && u + 8 * DAY > t) return { first: u, last: u + 7 * DAY }; } return null; }
    const gr = groupsOf(t - 9 * DAY, t + 400 * DAY)[key] || []; return gr.find((x) => x.last >= t) || null;
  }
  const fmt = (u) => new Date(u).toLocaleDateString('he-IL', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
  const Hol = { DEFS, active, isChag, next, fmt, info, heb, uOf, sunsetMs, hanukkahNight, cfgOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hol; else g.Hol = Hol;
})(typeof window !== 'undefined' ? window : globalThis);
