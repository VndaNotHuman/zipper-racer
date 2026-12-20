/* =====================================================
   ZIPPER RACER - game.js
   Daftar bagian (bilang aja "ubah bagian X" ke Claude):
    1. Konstanta & data (warna, velg, upgrade, gigi)
    2. Save / localStorage
    3. Stat mobil & kurva torsi
    4. Suara (Web Audio)
    5. Gambar pixel: mobil, kota malam, jalan
    6. Partikel (api knalpot, asap ban, nitro)
    7. Fisika & logika shift (pemain + AI)
    8. UI helper (uang, toast, tombol)
    9. Scene MENU
   10. Scene GARAGE
   11. Scene DYNO
   12. Scene RACE
   13. Scene HASIL
   14. Navigasi layar, input, loop utama
   ===================================================== */
(function () {
'use strict';

/* =====================================================
   1. KONSTANTA & DATA
   ===================================================== */
const VH = 180;                 // tinggi resolusi internal canvas (pixel)
const RACE_LEN = 402;           // panjang drag (meter)
const IDLE = 1000, MAX_RPM = 8000, CUT_RPM = 7950, LAUNCH_RPM = 4500;
const WHEEL_R = 0.31, FINAL = 4.9, GRAV = 9.81;
const GEARS = [3.0, 2.0, 1.45, 1.12, 0.9, 0.75];            // rasio gigi 1-6
const SHIFT = { earlyMax: 5200, perfectMin: 6600, perfectMax: 7800 }; // zona shift (RPM)
const PXM = 5;                  // pixel layar per meter (saat race)
const CAR_S = 2, CAR_W = 44, CAR_H = 15;   // skala & ukuran sprite mobil
const PLAYER_X = 60;            // posisi mobil pemain di layar race
const AI_GROUND = 142, PLAYER_GROUND = 172; // garis tanah lajur AI & pemain
const MAX_LVL = 5;
const WIN_REWARD = 1000, PERFECT_BONUS = 100, LOSE_REWARD = 300;

const COLORS = [
  { n: 'Merah',   c: '#e63946' }, { n: 'Biru',   c: '#2b6fff' },
  { n: 'Kuning',  c: '#ffd43b' }, { n: 'Hijau',  c: '#2ecc71' },
  { n: 'Oranye',  c: '#ff7f11' }, { n: 'Ungu',   c: '#8e44ad' },
  { n: 'Putih',   c: '#eeeeee' }, { n: 'Hitam',  c: '#2a2a2a' }
];
const RIMS = [
  { n: 'Silver', c: '#c9d1d9', spokes: 5 }, { n: 'Emas',  c: '#f5c542', spokes: 6 },
  { n: 'Merah',  c: '#ff4d4d', spokes: 5 }, { n: 'Biru',  c: '#4da3ff', spokes: 6 },
  { n: 'Putih',  c: '#ffffff', spokes: 4 }, { n: 'Hijau', c: '#5cf07a', spokes: 8 }
];
const UPGRADES = [
  { id: 'engine',  name: 'ENGINE',  base: 1500, desc: '+HP & torsi' },
  { id: 'turbo',   name: 'TURBO',   base: 2000, desc: '+HP & torsi gede' },
  { id: 'tire',    name: 'TIRE',    base: 1000, desc: 'grip, ga gampang selip' },
  { id: 'gearbox', name: 'GEARBOX', base: 1200, desc: 'shift lebih cepet' },
  { id: 'nitro',   name: 'NITRO',   base: 1500, desc: 'nitro lebih kuat & awet' }
];
const upgradePrice = (u, lvl) => Math.round(u.base * (1 + lvl * 0.7) / 50) * 50;

/* ---------- utilitas kecil ---------- */
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function shade(hex, amt) {                       // gelapin / terangin warna hex
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

/* =====================================================
   2. SAVE / LOCALSTORAGE
   ===================================================== */
const SAVE_KEY = 'zipperRacerSave_v1';
function defaultSave() {
  return { money: 5000, color: 0, rim: 0, mute: false,
           up: { engine: 0, turbo: 0, tire: 0, gearbox: 0, nitro: 0 } };
}
function loadSave() {
  const s = defaultSave();
  try {
    const d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!d) return s;
    if (Number.isFinite(d.money)) s.money = Math.max(0, Math.floor(d.money));
    s.color = clamp(d.color | 0, 0, COLORS.length - 1);
    s.rim = clamp(d.rim | 0, 0, RIMS.length - 1);
    s.mute = !!d.mute;
    for (const k in s.up) if (d.up) s.up[k] = clamp(d.up[k] | 0, 0, MAX_LVL);
  } catch (e) { /* abaikan, pakai default */ }
  return s;
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
let save = loadSave();

/* =====================================================
   3. STAT MOBIL & KURVA TORSI
   ===================================================== */
function torqueCurve(rpm) {                       // bentuk kurva torsi (0..1)
  if (rpm < 1000) return 0.5;
  if (rpm < 4500) return 0.55 + 0.45 * ((rpm - 1000) / 3500);
  return 1 - 0.28 * ((rpm - 4500) / 3500);
}
const hpAt = (torqueNm, rpm) => torqueNm * rpm / 7127;
function computeStats(up) {
  const torque = 150 + up.engine * 20 + up.turbo * 25;     // torsi puncak (Nm)
  let hp = 0;
  for (let r = 1000; r <= MAX_RPM; r += 50) hp = Math.max(hp, hpAt(torque * torqueCurve(r), r));
  return {
    torque: torque, hp: hp,
    weight: 1100 + up.engine * 10 + up.turbo * 8 + up.nitro * 5,   // kg
    mu: 1.1 + up.tire * 0.08,                                      // grip ban
    eff: 0.85 + up.gearbox * 0.01,                                 // efisiensi transmisi
    shiftTime: 0.30 - up.gearbox * 0.03,                           // lama pindah gigi (detik)
    nitroPow: 0.18 + up.nitro * 0.05,                              // tambahan tenaga nitro
    nitroDur: 2.5 + up.nitro * 0.5                                 // lama nitro (detik)
  };
}

/* =====================================================
   4. SUARA (Web Audio)
   ===================================================== */
const Sound = {
  ctx: null, master: null, eng: null, nit: null, noiseBuf: null,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      this.master = this.ctx.createGain();
      this.master.gain.value = save.mute ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  setMute(m) { if (this.master) this.master.gain.value = m ? 0 : 0.7; },
  // --- suara mesin (naik mengikuti RPM) ---
  engineStart() {
    if (!this.ctx || this.eng) return;
    const c = this.ctx;
    const o1 = c.createOscillator(); o1.type = 'sawtooth';
    const o2 = c.createOscillator(); o2.type = 'square';
    const g2 = c.createGain(); g2.gain.value = 0.35;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2;
    const g = c.createGain(); g.gain.value = 0;
    o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(this.master);
    o1.start(); o2.start();
    this.eng = { o1: o1, o2: o2, f: f, g: g };
  },
  engineSet(rpm, thr) {
    const e = this.eng; if (!e) return;
    const t = this.ctx.currentTime, base = 30 + rpm * 0.032;
    e.o1.frequency.setTargetAtTime(base, t, 0.03);
    e.o2.frequency.setTargetAtTime(base * 2.01, t, 0.03);
    e.f.frequency.setTargetAtTime(250 + rpm * 0.28 + thr * 500, t, 0.05);
    e.g.gain.setTargetAtTime(0.05 + 0.09 * thr + rpm / 8000 * 0.03, t, 0.05);
  },
  engineStop() {
    const e = this.eng; if (!e) return; this.eng = null;
    e.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    setTimeout(function () { try { e.o1.stop(); e.o2.stop(); } catch (_) {} }, 300);
  },
  // --- efek singkat ---
  tone(freq, dur, type, vol, slide) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol || 0.1, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq) {
    if (!this.ctx) return;
    const c = this.ctx, t = c.currentTime;
    const s = c.createBufferSource(); s.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1500;
    const g = c.createGain();
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.02);
  },
  shiftSfx(kind) {
    if (kind === 'perfect') { this.tone(1400, 0.12, 'square', 0.1, 2400); this.noise(0.12, 0.2, 2500); }
    else if (kind === 'ok') { this.noise(0.1, 0.15, 1800); }
    else { this.tone(140, 0.28, 'sawtooth', 0.15, 60); this.noise(0.15, 0.15, 800); }
  },
  nitroStart() {
    if (!this.ctx || this.nit) return;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 1800;
    const g = c.createGain(); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.18, c.currentTime, 0.05);
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
    this.nit = { s: s, g: g };
  },
  nitroStop() {
    if (!this.nit) return;
    const n = this.nit; this.nit = null;
    n.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    setTimeout(function () { try { n.s.stop(); } catch (_) {} }, 300);
  }
};

/* =====================================================
   5. GAMBAR PIXEL: MOBIL, KOTA MALAM, JALAN
   ===================================================== */
function fillDisc(g, cx, cy, r, maxY) {          // lingkaran pixel
  for (let dy = -r; dy <= r; dy++) {
    if (maxY !== undefined && cy + dy > maxY) break;
    const half = Math.floor(Math.sqrt(r * r - dy * dy + 0.5));
    g.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}
function drawWheel(g, cx, cy, rimColor, spokes, ang) {
  g.fillStyle = '#0b0b0b'; fillDisc(g, cx, cy, 5);   // ban
  g.fillStyle = '#2b2b2b'; fillDisc(g, cx, cy, 4);
  g.fillStyle = '#14141c'; fillDisc(g, cx, cy, 3);   // dasar velg
  g.fillStyle = rimColor;                            // jari-jari velg (muter)
  for (let i = 0; i < spokes; i++) {
    const a = ang + i * Math.PI * 2 / spokes;
    for (let k = 1; k <= 3; k++) g.fillRect(cx + Math.round(Math.cos(a) * k), cy + Math.round(Math.sin(a) * k), 1, 1);
  }
  g.fillStyle = '#dddddd'; g.fillRect(cx, cy, 1, 1);
}
// Gambar mobil side-view menghadap kanan. x = sisi kiri, ground = garis tanah, s = skala (integer)
function drawCar(g, x, ground, s, color, rim, ang) {
  const ox = Math.round(x), oy = Math.round(ground - CAR_H * s);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(ox + 2 * s, ground - 1, 40 * s, Math.max(2, s));  // bayangan
  g.save(); g.translate(ox, oy); g.scale(s, s);
  const dark = shade(color, -55), mid = shade(color, -25), light = shade(color, 55);
  const R = function (a, b, c, d, col) { g.fillStyle = col; g.fillRect(a, b, c, d); };
  R(0, 3, 8, 1, dark); R(1, 4, 1, 3, '#111');                       // spoiler
  R(12, 1, 20, 6, '#111'); R(10, 4, 2, 3, '#111'); R(32, 3, 2, 4, '#111'); R(34, 5, 2, 2, '#111'); // kabin
  R(13, 1, 17, 1, color);                                            // atap
  R(14, 2, 7, 4, '#8fd3ff'); R(22, 2, 9, 4, '#8fd3ff');              // kaca
  R(15, 2, 2, 1, '#ffffff'); R(23, 2, 3, 1, '#ffffff');
  R(0, 6, 44, 6, '#111');                                            // badan bawah (outline)
  R(1, 7, 42, 4, color); R(2, 7, 40, 1, light); R(1, 10, 42, 1, mid);// badan
  R(33, 6, 10, 1, color); R(1, 6, 9, 1, color);                      // kap mesin & bagasi
  R(21, 7, 1, 3, dark); R(17, 8, 2, 1, light);                       // garis pintu & gagang
  R(42, 7, 2, 2, '#fff7a8'); R(0, 7, 2, 2, '#ff2a2a'); R(43, 9, 1, 2, '#333'); // lampu
  R(-2, 10, 3, 1, '#8a8a8a');                                        // knalpot
  g.fillStyle = '#050505'; fillDisc(g, 9, 9, 6, 14); fillDisc(g, 35, 9, 6, 14);  // lekuk roda
  drawWheel(g, 9, 9, rim.c, rim.spokes, ang);
  drawWheel(g, 35, 9, rim.c, rim.spokes, ang);
  g.restore();
}

// layer gedung (digambar sekali ke canvas tersembunyi biar enteng)
function makeCityLayer(P, groundY, seed, hMin, hMax, base, density) {
  const c = document.createElement('canvas'); c.width = P; c.height = groundY;
  const g = c.getContext('2d'), rnd = mulberry32(seed);
  let x = 0;
  while (x < P) {
    let w = 24 + Math.floor(rnd() * 34);
    if (x + w > P - 14) w = P - x;
    const h = hMin + Math.floor(rnd() * (hMax - hMin)), top = groundY - h;
    g.fillStyle = base; g.fillRect(x, top, w, h);
    g.fillStyle = shade(base, 14); g.fillRect(x, top, 2, h);
    if (rnd() < 0.3) { g.fillStyle = base; g.fillRect(x + (w >> 1), top - 6, 1, 6); g.fillStyle = '#ff3b3b'; g.fillRect(x + (w >> 1), top - 7, 1, 1); }
    for (let wy = top + 4; wy < groundY - 4; wy += 6)
      for (let wx = x + 3; wx < x + w - 4; wx += 5)
        if (rnd() < density) { g.fillStyle = rnd() < 0.8 ? '#ffe28a' : '#8fe3ff'; g.fillRect(wx, wy, 2, 3); }
    x += w;
  }
  return c;
}
const CITY_FAR  = makeCityLayer(640, 112, 11, 28, 62, '#15153a', 0.25);
const CITY_NEAR = makeCityLayer(640, 112, 23, 36, 78, '#0e0e26', 0.40);
const STARS = (function () {
  const r = mulberry32(7), a = [];
  for (let i = 0; i < 40; i++) a.push({ x: r(), y: Math.floor(r() * 70), p: Math.floor(r() * 5) });
  return a;
})();
function drawLayer(g, layer, off, W) {
  const P = layer.width;
  for (let x = -Math.floor(off % P); x < W; x += P) g.drawImage(layer, x, 0);
}
function drawCity(g, W, scroll, t) {              // langit malam + bintang + bulan + gedung
  g.imageSmoothingEnabled = false;
  const bands = ['#070716', '#0b0b25', '#121238', '#1b1650', '#2a1b5c', '#40236a', '#5e2b72'];
  for (let i = 0; i < bands.length; i++) { g.fillStyle = bands[i]; g.fillRect(0, i * 16, W, 16); }
  g.fillStyle = '#ffffff';
  for (const s of STARS) { if (((t * 2 + s.p) | 0) % 5 === 0) continue; g.fillRect(Math.floor(s.x * W), s.y, 1, 1); }
  const mx = Math.floor(W * 0.82);
  g.fillStyle = '#f4f0d0'; fillDisc(g, mx, 24, 8);
  g.fillStyle = '#d8d3a8'; g.fillRect(mx - 3, 22, 2, 2); g.fillRect(mx + 2, 27, 2, 2);
  drawLayer(g, CITY_FAR, scroll * 0.08, W);
  drawLayer(g, CITY_NEAR, scroll * 0.22, W);
}
function drawPoles(g, W, sc) {                    // tiang lampu jalan
  for (let x = 40 - (sc % 180); x < W + 20; x += 180) {
    const px = Math.round(x);
    g.globalAlpha = 0.07; g.fillStyle = '#ffe28a'; g.fillRect(px - 16, 118, 34, 58); g.globalAlpha = 1;
    g.fillStyle = '#555'; g.fillRect(px, 82, 2, 30);
    g.fillStyle = '#777'; g.fillRect(px - 5, 80, 8, 2);
    g.fillStyle = '#fff6b0'; g.fillRect(px - 5, 82, 6, 1);
  }
}
function drawRoad(g, W, sc) {                     // jalan 2 lajur (atas = AI, bawah = pemain)
  g.fillStyle = '#262640'; g.fillRect(0, 112, W, 6);
  g.fillStyle = '#3a3a5c'; g.fillRect(0, 112, W, 1);
  g.fillStyle = '#2f2f3d'; g.fillRect(0, 118, W, 28);
  g.fillStyle = '#272733'; g.fillRect(0, 146, W, 30);
  g.fillStyle = '#16161f'; g.fillRect(0, 176, W, 4);
  g.fillStyle = '#ffd43b'; g.fillRect(0, 118, W, 1);
  g.fillStyle = '#d9d9d9';
  for (let x = -(sc % 32); x < W; x += 32) g.fillRect(Math.round(x), 145, 18, 2);   // garis putus-putus
}
function drawStartLine(g, x) {
  if (x < -10 || x > g.canvas.width + 10) return;
  g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), 118, 2, 58);
}
function drawFinishLine(g, x) {
  if (x < -20 || x > g.canvas.width + 20) return;
  x = Math.round(x);
  for (let y = 118, i = 0; y < 176; y += 4, i++)
    for (let k = 0; k < 2; k++) { g.fillStyle = ((i + k) % 2) ? '#111' : '#fff'; g.fillRect(x + k * 3, y, 3, 4); }
  g.fillStyle = '#ffffff'; g.font = 'bold 8px monospace'; g.textAlign = 'center';
  g.fillText('402m', x + 3, 110);
}

/* =====================================================
   6. PARTIKEL (api knalpot, asap ban, nitro)
   ===================================================== */
let parts = [];
const FLAME = ['#ffffff', '#fff3a0', '#ffb02e', '#ff5a1f', '#7a2a10'];
const NITRO_FL = ['#ffffff', '#bfe9ff', '#4db8ff', '#2a6bff', '#16318a'];
const SMOKE = ['#9a9aa8', '#7a7a88', '#5a5a66', '#3a3a44'];
function emit(x, y, vx, vy, life, size, colors) {
  if (parts.length > 300) return;
  parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, size: size, colors: colors });
}
function flame(x, y, big) {                       // api knalpot pixel
  emit(x, y + rand(-1, 1), -rand(90, 170) * (big ? 1.4 : 1), rand(-12, 12), rand(0.12, 0.28) * (big ? 1.4 : 1), big ? 4 : 3, FLAME);
}
function nitroFlame(x, y) { emit(x, y + rand(-2, 2), -rand(160, 260), rand(-18, 18), rand(0.15, 0.32), 4, NITRO_FL); }
function smoke(x, y) { emit(x, y, -rand(20, 60), -rand(8, 26), rand(0.4, 0.8), 3, SMOKE); }
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
function drawParts(g) {
  for (const p of parts) {
    const k = 1 - p.life / p.max;
    g.fillStyle = p.colors[Math.min(p.colors.length - 1, Math.floor(k * p.colors.length))];
    g.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
  }
}

/* =====================================================
   7. FISIKA & LOGIKA SHIFT (dipakai pemain dan AI)
   ===================================================== */
function newRunner(stats) {
  return { stats: stats, v: 0, dist: 0, rpm: IDLE, gear: 1, shiftTimer: 0, boostTimer: 0, penaltyTimer: 0,
           nitro: 1, nitroOn: false, top: 0, wheelAng: 0, finished: false, finishT: null,
           perfects: 0, slipping: false, warned: false };
}
function classifyShift(rpm) {
  if (rpm >= SHIFT.perfectMin && rpm <= SHIFT.perfectMax) return 'perfect';
  if (rpm > SHIFT.perfectMax) return 'late';       // telat
  if (rpm < SHIFT.earlyMax) return 'early';        // kecepetan
  return 'ok';
}
function doShift(r) {                              // naik gigi. return jenis shift atau null
  if (r.gear >= 6 || r.shiftTimer > 0) return null;
  const kind = classifyShift(r.rpm);
  let st = r.stats.shiftTime;
  if (kind === 'perfect') {
    st *= 0.7; r.boostTimer = 1.0; r.nitro = Math.min(1, r.nitro + 0.06); r.perfects++;
  } else if (kind === 'early' || kind === 'late') {
    st += (kind === 'early' ? 0.18 : 0.22); r.v *= 0.97; r.penaltyTimer = 0.8;   // RPM drop & melambat
  }
  r.gear++; r.shiftTimer = st; r.warned = false;
  return kind;
}
function stepRunner(r, gas, nitroHeld, dt) {
  const s = r.stats;
  if (r.finished) { gas = false; nitroHeld = false; }
  const ratio = GEARS[r.gear - 1] * FINAL;
  const rpmLock = r.v / WHEEL_R * ratio * 9.5493;  // RPM kalau kopling nyambung
  let force = 0;
  r.slipping = false;

  // nitro
  if (nitroHeld && r.nitro > 0) { r.nitroOn = true; r.nitro = Math.max(0, r.nitro - dt / s.nitroDur); }
  else r.nitroOn = false;

  if (r.shiftTimer > 0) {                          // lagi pindah gigi: ga ada tenaga, RPM turun
    r.shiftTimer -= dt;
    r.rpm += (Math.max(IDLE, rpmLock) - r.rpm) * Math.min(1, dt * 10);
  } else {
    const launching = gas && r.gear === 1 && rpmLock < LAUNCH_RPM;   // start: kopling slip
    if (launching) { r.rpm = Math.min(LAUNCH_RPM, r.rpm + 9000 * dt); r.slipping = r.v < 8; }
    else r.rpm += (Math.max(IDLE, rpmLock) - r.rpm) * Math.min(1, dt * 25);
    if (gas && r.rpm < CUT_RPM) {                  // dorong mobil
      let mult = 1;
      if (r.nitroOn) mult += s.nitroPow;
      if (r.boostTimer > 0) mult += 0.12;          // boost dari perfect shift
      if (r.penaltyTimer > 0) mult *= 0.82;        // penalti shift jelek
      force = s.torque * torqueCurve(r.rpm) * ratio * s.eff / WHEEL_R * mult;
      const trac = s.mu * s.weight * GRAV * 0.65;  // batas grip ban
      if (force > trac
