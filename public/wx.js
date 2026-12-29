// אנימציית מזג אוויר קולנועית (canvas), בלי ספריות. WX.mount(כרטיס) ואז WX.set(קוד, לילה)
(function () {
  const SKY = {
    clear:  { d: ['#1668d6', '#4aa3f2', '#a6d8ff'], n: ['#070d22', '#13214a', '#27386b'] },
    partly: { d: ['#2f72c8', '#6aa6dd', '#b3d3ee'], n: ['#0c1630', '#1b2a52', '#33446b'] },
    cloudy: { d: ['#586b82', '#8393a8', '#b0bccb'], n: ['#141a25', '#242e3d', '#3a4658'] },
    fog:    { d: ['#7d8a99', '#a3aebb', '#cdd5de'], n: ['#1e252f', '#323b47', '#4c5663'] },
    drizzle:{ d: ['#44566c', '#6a7d93', '#97a8bb'], n: ['#0f141d', '#1b2432', '#2c384a'] },
    rain:   { d: ['#2f3d50', '#4d6077', '#7389a0'], n: ['#0a0e15', '#151d29', '#243040'] },
    storm:  { d: ['#161d29', '#2b3748', '#4b5b70'], n: ['#06090e', '#0f1520', '#1d2837'] },
    snow:   { d: ['#6e86a3', '#a1b5cb', '#d3deea'], n: ['#1c2636', '#35465c', '#566a82'] },
  };
  const R = (a, b) => a + Math.random() * (b - a);
  let host, cv, cx, W = 0, H = 0, dpr = 1, scene = 'clear', night = false, raf = 0, timer = 0, last = 0, t = 0;
  let drops = [], flakes = [], clouds = [], stars = [], bolt = null, flash = 0, nextBolt = 4, fogBands = [];
  const sprites = {};

  function sprite(tint) { // ענן רך מכמה עיגולי גרדיאנט
    if (sprites[tint]) return sprites[tint];
    const c = document.createElement('canvas'); c.width = 420; c.height = 170; const g = c.getContext('2d');
    const puffs = [[70, 112, 52], [135, 92, 62], [205, 82, 68], [278, 96, 60], [340, 116, 50], [200, 120, 70], [120, 128, 48], [290, 130, 52]];
    puffs.forEach(([x, y, r]) => {
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, tint + 'e0'); gr.addColorStop(.55, tint + '90'); gr.addColorStop(1, tint + '00');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    });
    return (sprites[tint] = c);
  }
  const cloudTint = () => scene === 'storm' ? (night ? '#2a313d' : '#4b5666') : scene === 'rain' || scene === 'drizzle' ? (night ? '#36404f' : '#7b8899')
    : scene === 'cloudy' ? (night ? '#4a5568' : '#d4dbe4') : scene === 'snow' ? (night ? '#5d6c82' : '#e4ebf3') : (night ? '#55627a' : '#ffffff');

  function build() {
    const area = W * H / (590 * 162);
    drops = []; flakes = []; clouds = []; stars = []; fogBands = [];
    const rainN = { drizzle: 22, rain: 60, storm: 100 }[scene] || 0;
    for (let i = 0; i < rainN * area; i++) { const z = Math.random(); // עומק: 0 רחוק, 1 קרוב
      drops.push({ x: R(-.2, 1.2) * W, y: R(0, H), z, len: (4 + z * z * 14) * dpr, sp: H * (.55 + z * .75), a: .08 + z * .32, w: (.5 + z * .9) * dpr }); }
    if (scene === 'snow') for (let i = 0; i < 70 * area; i++) { const z = Math.random();
      flakes.push({ x: R(0, W), y: R(0, H), z, r: (.8 + z * 3) * dpr, sp: (14 + z * 40) * dpr, ph: R(0, 6.3), a: .45 + z * .5 }); }
    const nc = { clear: 0, partly: 3, cloudy: 7, fog: 2, drizzle: 6, rain: 7, storm: 8, snow: 6 }[scene];
    for (let i = 0; i < nc; i++) clouds.push({ x: R(-.3, 1.2) * W, y: R(-.15, .35) * H, s: R(.55, 1.2) * H / 130, sp: R(5, 14) * dpr, a: scene === 'partly' ? R(.55, .85) : R(.6, .95) });
    if (night && (scene === 'clear' || scene === 'partly')) for (let i = 0; i < 46; i++) stars.push({ x: R(0, W), y: R(0, H * .75), r: R(.5, 1.5) * dpr, ph: R(0, 6.3), sp: R(.6, 1.8) });
    if (scene === 'fog') for (let i = 0; i < 5; i++) fogBands.push({ y: R(.05, .85) * H, h: R(.25, .45) * H, x: R(0, W), sp: R(6, 16) * dpr, a: R(.12, .22) });
  }

  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); W = cv.width; H = cv.height; build(); }
  }

  function drawSky() {
    const c = SKY[scene][night ? 'n' : 'd'], g = cx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  }
  function drawSun() {
    const sx = W * .8, sy = H * .3, br = 1 + Math.sin(t * .8) * .05, u = H;
    cx.globalCompositeOperation = 'lighter';
    let g = cx.createRadialGradient(sx, sy, 0, sx, sy, u * 1.7 * br);
    g.addColorStop(0, 'rgba(255,244,205,.75)'); g.addColorStop(.12, 'rgba(255,226,150,.38)'); g.addColorStop(.4, 'rgba(255,190,100,.12)'); g.addColorStop(1, 'rgba(255,170,80,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.save(); cx.translate(sx, sy); cx.rotate(t * .04); // קרני אור עדינות
    for (let i = 0; i < 9; i++) { cx.rotate(6.283 / 9); const rg = cx.createLinearGradient(0, 0, u * 2.2, 0); rg.addColorStop(0, 'rgba(255,240,200,.07)'); rg.addColorStop(1, 'rgba(255,240,200,0)');
      cx.fillStyle = rg; cx.beginPath(); cx.moveTo(0, -u * .03); cx.lineTo(u * 2.2, -u * .16); cx.lineTo(u * 2.2, u * .16); cx.lineTo(0, u * .03); cx.fill(); }
    cx.restore();
    g = cx.createRadialGradient(sx, sy, 0, sx, sy, u * .13); g.addColorStop(0, 'rgba(255,255,248,1)'); g.addColorStop(.7, 'rgba(255,248,220,.95)'); g.addColorStop(1, 'rgba(255,236,180,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(sx, sy, u * .13, 0, 7); cx.fill();
    const dx = W * .45 - sx, dy = H * .75 - sy; // סנוור עדשה
    [[.35, .07, .1], [.6, .04, .12], [.95, .1, .06], [1.3, .05, .08]].forEach(([k, r, a]) => { const fx = sx + dx * k, fy = sy + dy * k, fg = cx.createRadialGradient(fx, fy, 0, fx, fy, r * u * 1.6);
      fg.addColorStop(0, `rgba(255,236,190,${a})`); fg.addColorStop(1, 'rgba(255,236,190,0)'); cx.fillStyle = fg; cx.beginPath(); cx.arc(fx, fy, r * u * 1.6, 0, 7); cx.fill(); });
    cx.globalCompositeOperation = 'source-over';
  }
  function drawMoon() {
    const mx = W * .8, my = H * .3, r = H * .11; cx.globalCompositeOperation = 'lighter';
    let g = cx.createRadialGradient(mx, my, 0, mx, my, r * 5); g.addColorStop(0, 'rgba(190,210,255,.35)'); g.addColorStop(1, 'rgba(190,210,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#eef2ff'; cx.beginPath(); cx.arc(mx, my, r, 0, 7); cx.fill();
    cx.fillStyle = 'rgba(150,165,200,.28)'; [[-.3, -.1, .22], [.25, .2, .16], [.1, -.35, .12]].forEach(([a, b, s]) => { cx.beginPath(); cx.arc(mx + a * r, my + b * r, s * r, 0, 7); cx.fill(); });
  }
  function drawStars() { stars.forEach((s) => { const a = .35 + .65 * (.5 + .5 * Math.sin(t * s.sp + s.ph)); cx.fillStyle = `rgba(255,255,255,${a * .9})`; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 7); cx.fill(); }); }
  function drawClouds(dt) {
    const sp = sprite(cloudTint());
    clouds.forEach((c) => { c.x += c.sp * dt; const w = 420 * c.s; if (c.x > W + 20) c.x = -w; cx.globalAlpha = c.a; cx.drawImage(sp, c.x, c.y, w, 170 * c.s); });
    cx.globalAlpha = 1;
  }
  function drawRain(dt) {
    const wind = scene === 'storm' ? .32 : .2; cx.lineCap = 'round';
    drops.forEach((d) => {
      d.y += d.sp * dt; d.x -= d.sp * dt * wind; if (d.y > H + d.len) { d.y = -d.len; d.x = R(-.2, 1.2) * W; }
      cx.strokeStyle = `rgba(205,225,255,${d.a})`; cx.lineWidth = d.w; cx.beginPath(); cx.moveTo(d.x, d.y); cx.lineTo(d.x + d.len * wind, d.y - d.len); cx.stroke();
    });
  }
  function drawSnow(dt) {
    flakes.forEach((f) => { f.y += f.sp * dt; f.x += Math.sin(t * .8 + f.ph) * 12 * dt * dpr; if (f.y > H + 6) { f.y = -6; f.x = R(0, W); }
      const g = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); g.addColorStop(0, `rgba(255,255,255,${f.a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 7); cx.fill(); });
  }
  function drawFog(dt) {
    fogBands.forEach((b) => { b.x += b.sp * dt; if (b.x > W) b.x = -W; [b.x, b.x - W * 2].forEach((x) => { const g = cx.createLinearGradient(x, 0, x + W * 2, 0);
      g.addColorStop(0, 'rgba(235,240,246,0)'); g.addColorStop(.5, `rgba(235,240,246,${b.a})`); g.addColorStop(1, 'rgba(235,240,246,0)');
      cx.fillStyle = g; cx.fillRect(x, b.y, W * 2, b.h); }); });
  }
  function makeBolt() {
    const pts = [[R(.2, .8) * W, 0]]; let x = pts[0][0], y = 0;
    while (y < H * .95) { y += R(.08, .16) * H; x += R(-.07, .07) * W; pts.push([x, y]); }
    bolt = { pts, life: 1 }; flash = 1;
  }
  function drawBolt(dt) {
    if (flash > 0) { cx.fillStyle = `rgba(215,228,255,${flash * .42})`; cx.fillRect(0, 0, W, H); flash -= dt * 4.2; }
    if (!bolt) return; bolt.life -= dt * 3.2; if (bolt.life <= 0) { bolt = null; return; }
    cx.save(); cx.globalAlpha = Math.min(1, bolt.life * 1.5); cx.strokeStyle = '#f4f8ff'; cx.shadowColor = '#9cc2ff'; cx.shadowBlur = 14 * dpr; cx.lineWidth = 2 * dpr; cx.lineJoin = 'round';
    cx.beginPath(); bolt.pts.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y))); cx.stroke(); cx.restore();
  }

  function frame(ts) {
    // טיימר ולא requestAnimationFrame רצוף: כך הדפדפן לא עובד לשווא בפריימים שבהם אין מה לצייר
    clearTimeout(timer); timer = setTimeout(() => { raf = requestAnimationFrame(frame); }, 28); // ~30fps
    if (document.hidden) return;
    const dt = Math.min((ts - last) / 1000, .1); last = ts; t += dt; resize(); if (!W) return;
    drawSky();
    if (night && stars.length) drawStars();
    if (scene === 'clear' || scene === 'partly') (night ? drawMoon : drawSun)();
    if (scene === 'fog') drawFog(dt);
    drawClouds(dt);
    if (drops.length) drawRain(dt);
    if (flakes.length) drawSnow(dt);
    if (scene === 'storm') { nextBolt -= dt; if (nextBolt <= 0) { makeBolt(); nextBolt = R(5, 10); } drawBolt(dt); }
    const v = cx.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,.12)'); v.addColorStop(.45, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.34)');
    cx.fillStyle = v; cx.fillRect(0, 0, W, H); // כהות עדינה שמשפרת קריאות הטקסט
  }

  window.WX = {
    mount(el) { host = el; cv = document.createElement('canvas'); cv.className = 'wxcv'; cx = cv.getContext('2d'); host.prepend(cv); last = 0; clearTimeout(timer); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); },
    set(code, isNight) {
      const s = code === 0 ? 'clear' : code <= 2 ? 'partly' : code === 3 ? 'cloudy' : code <= 48 ? 'fog' : code <= 57 ? 'drizzle' : code <= 67 ? 'rain' : code <= 77 ? 'snow' : code <= 82 ? 'rain' : code <= 86 ? 'snow' : 'storm';
      if (s === scene && !!isNight === night && W) return; scene = s; night = !!isNight; if (W) build();
    },
    scenes: Object.keys(SKY),
  };
})();
