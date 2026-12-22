(function () {
'use strict';
const VH = 180;
let RACE_LEN = 1000;
let RACE_LABEL = '1 KM';
const DISTANCES = [
  { label: '1/4 MILE', len: 402 },
  { label: '1/2 MILE', len: 805 },
  { label: '1 KM', len: 1000 }
];
const IDLE = 1000, MAX_RPM = 8000, CUT_RPM = 999999, LAUNCH_RPM = 5200;
const WHEEL_R = 0.31, DEFAULT_FINAL = 3.9, GRAV = 9.81;
const DEFAULT_GEARS = [3.2, 2.1, 1.5, 1.15, 0.9, 0.7];
const GEAR_PRESETS = {
  quarter: { gears: [3.65, 2.55, 1.92, 1.48, 1.18, 0.95], final: 4.55 },
  mile:    { gears: [2.75, 1.82, 1.32, 0.98, 0.74, 0.56], final: 3.35 }
};
const SHIFT = { earlyMax: 5200, perfectMin: 6600, perfectMax: 7800 };
const PXM = 30;
const CAR_S = 2, CAR_W = 44, CAR_H = 15;
const PLAYER_X = 60;
const AI_GROUND = 132, PLAYER_GROUND = 162;
const MAX_LVL = 5;
const WIN_REWARD = 1000, PERFECT_BONUS = 100, LOSE_REWARD = 300;

// Phantom GT (index 3) dipertahankan persis seperti sebelumnya; mobil lain diseimbangkan agar punya peran
const CARS = [
  { id: 'kaze',  name: 'Kaze Coupe',  type: 'JDM',       tqMul: 1.06, wtAdd:  -30, muAdd:  0.06 },
  { id: 'zippy', name: 'Zippy Hatch', type: 'Hatchback', tqMul: 0.93, wtAdd: -230, muAdd:  0.22 },
  { id: 'vandal',name: 'Vandal V8',   type: 'Muscle',    tqMul: 1.31, wtAdd:  175, muAdd: -0.12 },
  { id: 'viper', name: 'Phantom GT',  type: 'Supercar',  tqMul: 1.18, wtAdd:  -40, muAdd:  0.22 },
  { id: 'titan', name: 'Titan Truck', type: 'Pickup',    tqMul: 1.38, wtAdd:  295, muAdd: -0.02 },
  { id: 'ronin', name: 'Ronin Drift', type: 'Sportback', tqMul: 1.12, wtAdd:  -55, muAdd:  0.12 }
];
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
const THEMES = [
  {
    id: 'night',
    sky: ['#060714', '#0b0e28', '#141740', '#221c58', '#362266', '#532973', '#73317a'],
    far: '#14173c', near: '#0c0f26', winA: '#ffe58f', winB: '#8fe3ff',
    poleLight: '#fff6b0', roadTop: '#242742', roadMid: '#2b2d3b', roadBot: '#212330',
    stars: true, moon: '#f4f0d0', tint: null
  },
  {
    id: 'sunset',
    sky: ['#1b1136', '#3d1b4a', '#742553', '#b33849', '#e35c33', '#ff9233', '#ffd166'],
    far: '#4a2346', near: '#2b162d', winA: '#ffd166', winB: '#ff9e7d',
    poleLight: '#ffd180', roadTop: '#36253b', roadMid: '#372b3a', roadBot: '#2a212e',
    stars: false, moon: '#ffbe55', tint: 'rgba(255,120,40,0.08)'
  },
  {
    id: 'day',
    sky: ['#235fa4', '#387ec2', '#529cd8', '#74b8e8', '#9ad0f2', '#c3e5f8', '#e5f4fc'],
    far: '#5b83ab', near: '#3d6085', winA: '#d9f2ff', winB: '#ffffff',
    poleLight: '#fffbe0', roadTop: '#3b4354', roadMid: '#3a3f4a', roadBot: '#2d323c',
    stars: false, moon: null, tint: null
  }
];
const upgradePrice = (u, lvl) => Math.round(u.base * (1 + lvl * 0.7) / 50) * 50;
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
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255), g = clamp(((n >> 8) & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}
function emptyUp() {
  return { engine: 0, turbo: 0, tire: 0, gearbox: 0, nitro: 0 };
}
function sanitizeGears(arr) {
  const out = [];
  for (let i = 0; i < 6; i++) {
    const v = Array.isArray(arr) ? Number(arr[i]) : NaN;
    out.push(Number.isFinite(v) ? clamp(Math.round(v * 100) / 100, 0.5, 4.0) : DEFAULT_GEARS[i]);
  }
  return out;
}
function sanitizeFinal(v) {
  const n = Number(v);
  return Number.isFinite(n) ? clamp(Math.round(n * 100) / 100, 2.0, 5.5) : DEFAULT_FINAL;
}
const SAVE_KEY = 'zipperRacerSave_v2';
const LEGACY_KEYS = ['zipperRacerSave_v1'];
function defaultSave() {
  const carsUp = {};
  CARS.forEach(function (c) { carsUp[c.id] = emptyUp(); });
  return {
    money: 999999,
    car: 0,
    color: 0,
    rim: 0,
    mute: false,
    aiLevel: 1,
    carsUp: carsUp,
    gears: DEFAULT_GEARS.slice(),
    finalDrive: DEFAULT_FINAL
  };
}
function isLegacyMaxed(upObj) {
  if (!upObj || typeof upObj !== 'object') return false;
  return UPGRADES.every(function (u) { return (upObj[u.id] | 0) >= MAX_LVL; });
}
function loadSave() {
  const s = defaultSave();
  try {
    let raw = localStorage.getItem(SAVE_KEY);
    let fromLegacy = false;
    if (!raw) {
      for (const lk of LEGACY_KEYS) {
        const lr = localStorage.getItem(lk);
        if (lr) { raw = lr; fromLegacy = true; break; }
      }
    }
    const d = JSON.parse(raw || 'null');
    if (!d) return s;
    s.money = 999999;
    s.car = clamp(d.car | 0, 0, CARS.length - 1);
    s.color = clamp(d.color | 0, 0, COLORS.length - 1);
    s.rim = clamp(d.rim | 0, 0, RIMS.length - 1);
    s.mute = !!d.mute;
    s.aiLevel = clamp(d.aiLevel | 0 || 1, 1, 20);
    s.gears = sanitizeGears(d.gears);
    s.finalDrive = sanitizeFinal(d.finalDrive);

    if (fromLegacy) {
      // Reset upgrade lama yang sudah max, tapi pertahankan car, color, rim, mute
      CARS.forEach(function (c) { s.carsUp[c.id] = emptyUp(); });
    } else if (d.carsUp && typeof d.carsUp === 'object') {
      CARS.forEach(function (c) {
        const u = d.carsUp[c.id];
        if (!u) {
          s.carsUp[c.id] = emptyUp();
        } else {
          UPGRADES.forEach(function (up) {
            s.carsUp[c.id][up.id] = clamp(u[up.id] | 0, 0, MAX_LVL);
          });
        }
      });
    }
  } catch (e) { }
  return s;
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
let save = loadSave();
function getCarUp(carIdx) {
  const idx = clamp(carIdx === undefined ? save.car : carIdx, 0, CARS.length - 1);
  const id = CARS[idx].id;
  if (!save.carsUp[id]) save.carsUp[id] = emptyUp();
  return save.carsUp[id];
}
function torqueCurve(rpm) {
  if (rpm < 1000) return 0.75;
  if (rpm < 4500) return 0.75 + 0.25 * ((rpm - 1000) / 3500);
  return Math.max(0.35, 1 - 0.18 * ((rpm - 4500) / 3500));
}
const hpAt = (torqueNm, rpm) => torqueNm * rpm / 7127;
function computeStats(up, carIdx) {
  const idx = clamp(carIdx === undefined ? save.car : carIdx, 0, CARS.length - 1);
  const car = CARS[idx];
  const u = up || emptyUp();
  const baseTorque = 620 + u.engine * 45 + u.turbo * 55;
  const torque = baseTorque * car.tqMul;
  let hp = 0;
  for (let r = 1000; r <= MAX_RPM; r += 50) hp = Math.max(hp, hpAt(torque * torqueCurve(r), r));
  return {
    car: car,
    torque: torque, hp: hp,
    weight: 920 + car.wtAdd + u.engine * 8 + u.turbo * 6 + u.nitro * 5,
    mu: Math.max(1.5, 2.3 + car.muAdd + u.tire * 0.1),
    eff: 0.88 + u.gearbox * 0.01,
    shiftTime: 0.16 - u.gearbox * 0.02,
    nitroPow: 0.18 + u.nitro * 0.05,
    nitroDur: 2.5 + u.nitro * 0.5
  };
}
function estGearSpeedKmh(gearIdx) {
  const ratio = (save.gears[gearIdx] || DEFAULT_GEARS[gearIdx]) * (save.finalDrive || DEFAULT_FINAL);
  return Math.round((MAX_RPM / 9.5493 / ratio) * WHEEL_R * 3.6);
}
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
function fillDisc(g, cx, cy, r, maxY) {
  for (let dy = -r; dy <= r; dy++) {
    if (maxY !== undefined && cy + dy > maxY) break;
    const half = Math.floor(Math.sqrt(r * r - dy * dy + 0.5));
    g.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
  }
}
function drawWheel(g, cx, cy, rimColor, spokes, ang) {
  g.fillStyle = '#07070a'; fillDisc(g, cx, cy, 5);
  g.fillStyle = '#25252e'; fillDisc(g, cx, cy, 4);
  g.fillStyle = '#111118'; fillDisc(g, cx, cy, 3);
  g.fillStyle = rimColor;
  for (let i = 0; i < spokes; i++) {
    const a = ang + i * Math.PI * 2 / spokes;
    for (let k = 1; k <= 3; k++) g.fillRect(cx + Math.round(Math.cos(a) * k), cy + Math.round(Math.sin(a) * k), 1, 1);
  }
  g.fillStyle = '#e8ecf2'; fillDisc(g, cx, cy, 1);
}
function drawCar(g, x, ground, s, color, rim, ang, modelIdx, braking) {
  const m = clamp(modelIdx === undefined ? save.car : modelIdx, 0, CARS.length - 1);
  const ox = Math.round(x), oy = Math.round(ground - CAR_H * s);
  // Bayangan 32-bit berlapis + pantulan aspal
  g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(ox + 2 * s, ground - 1, 41 * s, Math.max(2, s));
  g.globalAlpha = 0.14; g.fillStyle = color; g.fillRect(ox + 4 * s, ground, 36 * s, 2); g.globalAlpha = 1;

  g.save(); g.translate(ox, oy); g.scale(s, s);
  const dark = shade(color, -68), mid = shade(color, -24), light = shade(color, 64), hi = shade(color, 105);
  const R = function (a, b, c, d, col) { g.fillStyle = col; g.fillRect(a, b, c, d); };
  const tailCol = braking ? '#ff7b7b' : '#ff2a2a';
  let wRear = 9, wFront = 35, wy = 9;

  if (m === 0) {
    // 0: Kaze Coupe (JDM 32-bit)
    R(0, 2, 8, 1, light); R(0, 3, 8, 1, dark); R(1, 4, 1, 3, '#111');
    R(12, 1, 20, 6, '#111'); R(10, 4, 2, 3, '#111'); R(32, 3, 2, 4, '#111'); R(34, 5, 2, 2, '#111');
    R(13, 1, 17, 1, hi);
    R(14, 2, 7, 4, '#5fa8e8'); R(22, 2, 9, 4, '#4d96d9');
    R(14, 2, 2, 3, '#bce8ff'); R(22, 2, 2, 3, '#a4dcff'); R(15, 2, 2, 1, '#ffffff'); R(23, 2, 3, 1, '#ffffff');
    R(0, 6, 44, 6, '#111');
    R(1, 7, 42, 4, color); R(2, 7, 40, 1, hi); R(1, 8, 42, 1, light); R(1, 10, 42, 1, dark);
    R(33, 6, 10, 1, light); R(1, 6, 9, 1, light);
    R(21, 7, 1, 3, dark); R(17, 8, 3, 1, '#d8e0e8'); R(28, 8, 2, 1, '#d8e0e8');
    R(42, 7, 2, 2, '#fff7a8'); R(43, 7, 1, 1, '#ffffff');
    R(0, 7, 2, 2, tailCol); if (braking) R(0, 6, 3, 4, 'rgba(255,60,60,0.55)');
    R(43, 9, 1, 2, '#333'); R(-2, 10, 3, 1, '#9aa4b0');
  } else if (m === 1) {
    // 1: Zippy Hatch (32-bit)
    R(5, 1, 21, 6, '#111'); R(4, 3, 2, 4, '#111'); R(26, 2, 4, 5, '#111');
    R(6, 1, 19, 1, hi);
    R(7, 2, 8, 4, '#66b4f0'); R(16, 2, 9, 4, '#529fd9');
    R(7, 2, 2, 3, '#c8ecff'); R(16, 2, 2, 3, '#b2e1ff'); R(8, 2, 2, 1, '#ffffff'); R(17, 2, 3, 1, '#ffffff');
    R(3, 6, 37, 6, '#111');
    R(4, 7, 35, 4, color); R(5, 7, 33, 1, hi); R(4, 8, 35, 1, light); R(4, 10, 35, 1, dark);
    R(29, 6, 10, 1, light);
    R(15, 7, 1, 3, dark); R(12, 8, 2, 1, '#d8e0e8'); R(24, 8, 2, 1, '#d8e0e8');
    R(38, 7, 2, 2, '#fff7a8'); R(3, 7, 2, 2, tailCol); if (braking) R(2, 6, 3, 4, 'rgba(255,60,60,0.55)');
    R(1, 10, 3, 1, '#9aa4b0');
    wRear = 11; wFront = 31;
  } else if (m === 2) {
    // 2: Vandal V8 (Muscle 32-bit + blower & chrome)
    R(28, 3, 6, 3, '#cfd6de'); R(29, 2, 4, 1, '#262b33'); R(30, 3, 2, 2, '#8b95a2'); R(34, 4, 1, 1, '#ff3b3b');
    R(9, 1, 17, 6, '#111'); R(7, 4, 2, 3, '#111'); R(26, 3, 2, 4, '#111');
    R(10, 1, 15, 1, hi);
    R(11, 2, 6, 4, '#5fa8e8'); R(18, 2, 7, 4, '#4b92d4');
    R(11, 2, 2, 3, '#bfeaff'); R(12, 2, 2, 1, '#ffffff');
    R(0, 6, 44, 6, '#111');
    R(1, 7, 42, 4, color); R(1, 7, 42, 1, hi); R(1, 8, 42, 1, light); R(1, 10, 42, 1, dark);
    R(2, 8, 39, 1, mid); R(21, 7, 1, 3, dark); R(17, 8, 2, 1, '#e0e6ed');
    R(42, 7, 2, 2, '#fff7a8'); R(0, 7, 2, 2, tailCol); if (braking) R(0, 6, 3, 4, 'rgba(255,60,60,0.55)');
    R(43, 9, 1, 2, '#dce3ec'); R(-2, 10, 3, 1, '#dce3ec');
    wRear = 10; wFront = 34;
  } else if (m === 3) {
    // 3: Phantom GT (Supercar 32-bit, mempertahankan siluet & stat)
    R(0, 2, 6, 1, hi); R(1, 3, 1, 5, '#111'); R(4, 3, 1, 5, '#111');
    R(11, 3, 17, 5, '#111'); R(9, 5, 3, 3, '#111'); R(28, 5, 4, 3, '#111');
    R(12, 3, 14, 1, hi);
    R(13, 4, 12, 3, '#68b9f2'); R(14, 4, 3, 2, '#d2f0ff'); R(16, 4, 3, 1, '#ffffff');
    R(0, 7, 45, 5, '#111');
    R(1, 8, 42, 3, color); R(2, 8, 40, 1, hi); R(1, 10, 42, 1, dark);
    R(40, 9, 4, 2, light); R(43, 9, 2, 1, '#fff7a8');
    R(0, 8, 2, 2, tailCol); if (braking) R(0, 7, 3, 4, 'rgba(255,60,60,0.55)');
    R(20, 8, 2, 2, '#111'); R(-2, 10, 3, 1, '#9aa4b0');
    wRear = 9; wFront = 35; wy = 10;
  } else if (m === 4) {
    // 4: Titan Truck (Pickup 32-bit)
    R(18, 0, 13, 6, '#111'); R(19, 0, 11, 1, hi);
    R(20, 1, 9, 4, '#60ace8'); R(20, 1, 2, 3, '#c8ecff'); R(21, 1, 3, 1, '#ffffff');
    R(1, 5, 17, 1, light); R(1, 6, 17, 1, dark);
    R(0, 6, 44, 6, '#111');
    R(1, 6, 42, 5, color); R(2, 6, 40, 1, hi); R(1, 8, 42, 1, light); R(1, 10, 42, 1, dark);
    R(18, 6, 1, 4, dark); R(28, 6, 1, 4, dark); R(24, 7, 2, 1, '#e0e6ed');
    R(42, 7, 2, 2, '#fff7a8'); R(0, 7, 2, 2, tailCol); if (braking) R(0, 6, 3, 4, 'rgba(255,60,60,0.55)');
    R(43, 9, 1, 2, '#dce3ec'); R(-2, 10, 3, 1, '#9aa4b0');
    wRear = 9; wFront = 35;
  } else {
    // 5: Ronin Drift (Sportback 32-bit)
    R(0, 4, 5, 2, dark); R(1, 3, 3, 1, hi);
    R(9, 1, 20, 6, '#111'); R(7, 4, 2, 3, '#111'); R(29, 3, 3, 4, '#111');
    R(10, 1, 18, 1, hi);
    R(11, 2, 8, 4, '#62b0ed'); R(20, 2, 8, 4, '#4e99d6');
    R(11, 2, 2, 3, '#c8ecff'); R(12, 2, 2, 1, '#ffffff'); R(21, 2, 2, 1, '#ffffff');
    R(0, 6, 44, 6, '#111');
    R(1, 7, 42, 4, color); R(2, 7, 40, 1, hi); R(1, 8, 42, 1, light); R(1, 10, 42, 1, dark);
    R(1, 9, 42, 1, mid);
    R(42, 7, 2, 2, '#fff7a8'); R(0, 7, 2, 2, tailCol); if (braking) R(0, 6, 3, 4, 'rgba(255,60,60,0.55)');
    R(-2, 10, 3, 1, '#dce3ec');
    wRear = 9; wFront = 35;
  }

  g.fillStyle = '#050508'; fillDisc(g, wRear, wy, 6, 14); fillDisc(g, wFront, wy, 6, 14);
  drawWheel(g, wRear, wy, rim.c, rim.spokes, ang);
  drawWheel(g, wFront, wy, rim.c, rim.spokes, ang);
  g.restore();
}
function makeCityLayer(P, groundY, seed, hMin, hMax, base, winA, winB, density) {
  const c = document.createElement('canvas'); c.width = P; c.height = groundY;
  const g = c.getContext('2d'), rnd = mulberry32(seed);
  let x = 0;
  while (x < P) {
    let w = 24 + Math.floor(rnd() * 34);
    if (x + w > P - 14) w = P - x;
    const h = hMin + Math.floor(rnd() * (hMax - hMin)), top = groundY - h;
    g.fillStyle = base; g.fillRect(x, top, w, h);
    g.fillStyle = shade(base, 22); g.fillRect(x, top, 2, h);
    g.fillStyle = shade(base, -12); g.fillRect(x + w - 2, top, 2, h);
    if (rnd() < 0.32) { g.fillStyle = base; g.fillRect(x + (w >> 1), top - 6, 1, 6); g.fillStyle = '#ff3b3b'; g.fillRect(x + (w >> 1), top - 7, 1, 1); }
    for (let wy = top + 4; wy < groundY - 4; wy += 6)
      for (let wx = x + 3; wx < x + w - 4; wx += 5)
        if (rnd() < density) { g.fillStyle = rnd() < 0.78 ? winA : winB; g.fillRect(wx, wy, 2, 3); }
    x += w;
  }
  return c;
}
const CITY_LAYERS = THEMES.map(function (th, idx) {
  return {
    far:  makeCityLayer(640, 112, 11 + idx * 31, 28, 64, th.far,  th.winA, th.winB, 0.26),
    near: makeCityLayer(640, 112, 23 + idx * 37, 36, 80, th.near, th.winA, th.winB, 0.42)
  };
});
const STARS = (function () {
  const r = mulberry32(7), a = [];
  for (let i = 0; i < 46; i++) a.push({ x: r(), y: Math.floor(r() * 68), p: Math.floor(r() * 5) });
  return a;
})();
function drawLayer(g, layer, off, W) {
  const P = layer.width;
  for (let x = -Math.floor(off % P); x < W; x += P) g.drawImage(layer, x, 0);
}
function drawCity(g, W, scroll, t, themeIdx) {
  const ti = clamp(themeIdx === undefined ? 0 : themeIdx, 0, THEMES.length - 1);
  const th = THEMES[ti], ly = CITY_LAYERS[ti];
  g.imageSmoothingEnabled = false;
  const bands = th.sky;
  for (let i = 0; i < bands.length; i++) { g.fillStyle = bands[i]; g.fillRect(0, i * 16, W, 16); }
  if (th.stars) {
    g.fillStyle = '#ffffff';
    for (const s of STARS) { if (((t * 2 + s.p) | 0) % 5 === 0) continue; g.fillRect(Math.floor(s.x * W), s.y, 1, 1); }
  }
  if (th.moon) {
    const mx = Math.floor(W * 0.82);
    g.fillStyle = th.moon; fillDisc(g, mx, 24, 8);
    g.fillStyle = shade('#d8d3a8', -16); g.fillRect(mx - 3, 22, 2, 2); g.fillRect(mx + 2, 27, 2, 2);
  }
  drawLayer(g, ly.far, scroll * 0.22, W);
  drawLayer(g, ly.near, scroll * 0.55, W);
  if (th.tint) { g.fillStyle = th.tint; g.fillRect(0, 0, W, 112); }
}
function drawPoles(g, W, sc, themeIdx) {
  const th = THEMES[clamp(themeIdx === undefined ? 0 : themeIdx, 0, THEMES.length - 1)];
  for (let x = 40 - (sc % 180); x < W + 20; x += 180) {
    const px = Math.round(x);
    g.globalAlpha = th.id === 'day' ? 0.03 : 0.08;
    g.fillStyle = th.poleLight; g.fillRect(px - 16, 118, 34, 58); g.globalAlpha = 1;
    g.fillStyle = '#5a6070'; g.fillRect(px, 82, 2, 30);
    g.fillStyle = '#8890a4'; g.fillRect(px - 5, 80, 8, 2);
    g.fillStyle = th.poleLight; g.fillRect(px - 5, 82, 6, 1);
  }
}
function drawRoad(g, W, sc, themeIdx) {
  const th = THEMES[clamp(themeIdx === undefined ? 0 : themeIdx, 0, THEMES.length - 1)];
  // Pagar trek berlapis
  g.fillStyle = th.roadTop; g.fillRect(0, 112, W, 6);
  g.fillStyle = '#525b78'; g.fillRect(0, 112, W, 1);
  for (let x = -(sc % 12); x < W; x += 12) { g.fillStyle = '#151724'; g.fillRect(Math.round(x), 114, 1, 4); }
  // Aspal 2 jalur + bekas ban
  g.fillStyle = th.roadMid; g.fillRect(0, 118, W, 28);
  g.fillStyle = th.roadBot; g.fillRect(0, 146, W, 30);
  g.globalAlpha = 0.22; g.fillStyle = '#090a10';
  for (let x = -(sc % 48); x < W; x += 48) { g.fillRect(Math.round(x), 137, 26, 3); g.fillRect(Math.round(x), 167, 26, 3); }
  g.globalAlpha = 1;
  g.fillStyle = '#12131c'; g.fillRect(0, 176, W, 4);
  g.fillStyle = '#ffd43b'; g.fillRect(0, 118, W, 1);
  g.fillStyle = '#d9dee6';
  for (let x = -(sc % 96); x < W; x += 96) g.fillRect(Math.round(x), 145, 54, 2);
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
  g.fillText(RACE_LABEL, x + 3, 110);
}
let parts = [];
const FLAME = ['#ffffff', '#fff3a0', '#ffb02e', '#ff5a1f', '#7a2a10'];
const NITRO_FL = ['#ffffff', '#bfe9ff', '#4db8ff', '#2a6bff', '#16318a'];
const SMOKE = ['#b5b8c8', '#9296a8', '#707486', '#4a4e5c'];
function emit(x, y, vx, vy, life, size, colors) {
  if (parts.length > 320) return;
  parts.push({ x: x, y: y, vx: vx, vy: vy, life: life, max: life, size: size, colors: colors });
}
function flame(x, y, big) {
  emit(x, y + rand(-1, 1), -rand(90, 170) * (big ? 1.4 : 1), rand(-12, 12), rand(0.12, 0.28) * (big ? 1.4 : 1), big ? 4 : 3, FLAME);
}
function nitroFlame(x, y) { emit(x, y + rand(-2, 2), -rand(160, 260), rand(-18, 18), rand(0.15, 0.32), 4, NITRO_FL); }
function smoke(x, y) { emit(x, y, -rand(24, 68), -rand(10, 32), rand(0.45, 0.9), 4, SMOKE); }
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
function getHeatGrip(heat) {
  const h = clamp(heat || 0, 0, 1);
  if (h < 0.45) return 0.65;
  if (h <= 0.80) return 1.12;
return 0.92;
}
function newRunner(stats, gears, finalDrive) {
  return {
    stats: stats,
    gears: sanitizeGears(gears),
    finalDrive: sanitizeFinal(finalDrive),
    v: 0, dist: 0, rpm: IDLE, gear: 1, shiftTimer: 0, boostTimer: 0, penaltyTimer: 0,
    nitro: 1, nitroOn: false, top: 0, wheelAng: 0, finished: false, finishT: null,
    perfects: 0, slipping: false, warned: false, heat: 0.15, targetHeat: 0.6
  };
}
function classifyShift(rpm) {
  if (rpm >= SHIFT.perfectMin && rpm <= SHIFT.perfectMax) return 'perfect';
  if (rpm > SHIFT.perfectMax) return 'late';
  if (rpm < SHIFT.earlyMax) return 'early';
  return 'ok';
}
function doShift(r) {
  if (r.gear >= 6 || r.shiftTimer > 0) return null;
  const kind = classifyShift(r.rpm);
  let st = r.stats.shiftTime;
  if (kind === 'perfect') {
    st *= 0.7; r.boostTimer = 1.0; r.nitro = Math.min(1, r.nitro + 0.06); r.perfects++;
  } else if (kind === 'early' || kind === 'late') {
    st += (kind === 'early' ? 0.18 : 0.22); r.v *= 0.97; r.penaltyTimer = 0.8;
  }
  r.gear++; r.shiftTimer = st; r.warned = false;
  return kind;
}
function stepRunner(r, gas, nitroHeld, dt, opts) {
  const o = opts || {};
  const clutch = !!o.clutch;
  const brake = !!o.brake;
  const lockStart = !!o.lockStart;
  const s = r.stats;
  if (r.finished) { gas = false; nitroHeld = false; }
  const gearRatios = r.gears || DEFAULT_GEARS;
  const finalDrive = r.finalDrive || DEFAULT_FINAL;
  const ratio = gearRatios[r.gear - 1] * finalDrive;
  const rpmLock = r.v / WHEEL_R * ratio * 9.5493;
  let force = 0;
  r.slipping = false;
  if (nitroHeld && r.nitro > 0) { r.nitroOn = true; r.nitro = Math.max(0, r.nitro - dt / s.nitroDur); }
  else r.nitroOn = false;

  if (clutch) {
    // Kopling ditahan: mesin lepas dari roda, RPM bebas ikut gas, mobil meluncur / diam di garis
    const targetRpm = gas ? MAX_RPM : IDLE;
    const rate = gas ? 9500 : 6000;
    r.rpm = clamp(r.rpm + (targetRpm - r.rpm) * Math.min(1, (rate / MAX_RPM) * dt * 5), IDLE, MAX_RPM);
    force = 0;
  } else if (r.shiftTimer > 0) {
    r.shiftTimer -= dt;
    r.rpm += (Math.max(IDLE, rpmLock) - r.rpm) * Math.min(1, dt * 10);
  } else if (lockStart) {
    r.v = 0; r.dist = 0;
    r.rpm = gas ? Math.min(LAUNCH_RPM, r.rpm + 8500 * dt) : Math.max(IDLE, r.rpm - 5000 * dt);
  } else {
    const launching = gas && r.gear === 1 && rpmLock < LAUNCH_RPM;
    if (launching) { r.rpm = Math.min(LAUNCH_RPM, r.rpm + 9000 * dt); r.slipping = r.v < 8; }
    else r.rpm += (Math.max(IDLE, rpmLock) - r.rpm) * Math.min(1, dt * 25);
    if (gas && r.rpm < CUT_RPM) {
      let mult = getHeatGrip(r.heat);
      if (r.nitroOn) mult += s.nitroPow;
      if (r.boostTimer > 0) mult += 0.12;
      if (r.penaltyTimer > 0) mult *= 0.82;
      force = s.torque * torqueCurve(r.rpm) * ratio * s.eff / WHEEL_R * mult;
      const trac = s.mu * s.weight * GRAV * 0.65 * getHeatGrip(r.heat);
      if (force > trac) { force = trac; r.slipping = true; }
    } else if (!gas) {
      force = -120;
    }
  }
  if (brake) force -= s.weight * GRAV * 1.4;

  const drag = 0.12 * r.v * r.v + 0.012 * s.weight * GRAV;
  const mEff = s.weight * (1.04 + 0.0015 * ratio * ratio);
  const a = (force - (r.v > 0.01 ? drag : 0)) / mEff;
  r.v = lockStart ? 0 : Math.max(0, r.v + a * dt);
  if (r.finished) r.v = Math.max(0, r.v - (r.v * 0.5 + 2) * dt);
  if (!lockStart) r.dist += r.v * dt;
  r.wheelAng += (r.v / WHEEL_R) * dt * 1.2;
  if (r.rpm > 30000) r.rpm = 30000;
  r.top = Math.max(r.top, r.v * 3.6);
  if (r.boostTimer > 0) r.boostTimer -= dt;
  if (r.penaltyTimer > 0) r.penaltyTimer -= dt;
}
function markFinish(r, tRace, dt) {
  if (!r.finished && r.dist >= RACE_LEN) {
    const over = r.dist - RACE_LEN, step = Math.max(1e-6, r.v * dt);
    r.finishT = tRace - clamp(over / step, 0, 1) * dt;
    r.finished = true;
  }
}
function pickAiShift() {
  const x = Math.random();
  if (x < 0.40) return rand(6700, 7600);
  if (x < 0.62) return rand(7880, 7920);
  if (x < 0.77) return rand(4500, 5100);
  return rand(5400, 6500);
}
function makeAiStats(aiCarIdx) {
  const base = computeStats(emptyUp(), aiCarIdx);
  const L = clamp(save.aiLevel || 1, 1, 20);
const upMax = Math.min(MAX_LVL, 1 + L * 0.5);
const aiUp = {
  engine: Math.floor(rand(0, upMax + 1)),
  turbo: Math.floor(rand(0, upMax + 1)),
  tire: Math.floor(rand(0, upMax + 1)),
  gearbox: Math.floor(rand(0, upMax + 1)),
  nitro: Math.floor(rand(0, upMax + 1))
};
  const tuned = computeStats(aiUp, aiCarIdx);
  return {
    torque: (base.torque * 0.65 + tuned.torque * 0.35) * rand(0.94, 1.04),
    weight: tuned.weight * rand(0.99, 1.04),
    mu: tuned.mu,
    eff: tuned.eff,
    shiftTime: tuned.shiftTime + 0.025,
    nitroPow: tuned.nitroPow,
    nitroDur: tuned.nitroDur
  };
}
const dashEl = document.createElement('canvas');
dashEl.id = 'dashCanvas';
$('screen-race').appendChild(dashEl);
const dashStyle = document.createElement('style');
dashStyle.textContent = '#screen-race #tree,#screen-race #hud,#screen-race .ctrl-btn{display:none!important}' +
  '#dashCanvas{position:absolute;inset:0;width:100%;height:100%;z-index:4;touch-action:none;image-rendering:pixelated}';
document.head.appendChild(dashStyle);
const cv = { dash: dashEl, menu: $('menuCanvas'), garage: $('garageCanvas'), dyno: $('dynoCanvas'), race: $('raceCanvas'), result: $('resultCanvas') };
const ctx = {};
for (const k in cv) ctx[k] = cv[k].getContext('2d');
function resizeCanvases() {
  const asp = window.innerWidth / Math.max(1, window.innerHeight);
  for (const k in cv) { cv[k].height = VH; cv[k].width = Math.max(160, Math.round(VH * asp)); ctx[k].imageSmoothingEnabled = false; }
  if (Garage.layout) Garage.layout();
}
function updateMoney() { ['menuMoney', 'garageMoney', 'dynoMoney'].forEach(function (id) { $(id).textContent = save.money; }); }
function updateMuteBtn() { $('btnMute').textContent = 'SUARA: ' + (save.mute ? 'OFF' : 'ON'); }
let toastEl = null, toastTimer = 0;
function toast(msg) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.style.cssText = 'position:absolute;left:50%;bottom:12%;transform:translateX(-50%);z-index:50;background:#000;color:#ffd43b;border:3px solid #ffd43b;padding:6px 12px;font-size:14px;pointer-events:none;white-space:nowrap';
    $('app').appendChild(toastEl);
  }
  toastEl.textContent = msg; toastEl.style.display = 'block';
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.style.display = 'none'; }, 1400);
}
function showMsg(text, cls) {
  const el = $('raceMsg'); el.className = ''; void el.offsetWidth;
  el.textContent = text; el.className = cls + ' show';
}
const Menu = {
  t: 0,
  enter() { updateMuteBtn(); },
  update(dt) { this.t += dt; },
  draw() {
    const g = ctx.menu, W = cv.menu.width;
    drawCity(g, W, this.t * 40, this.t, 0);
    drawRoad(g, W, this.t * 160, 0);
    const x = ((this.t * 70) % (W + 140)) - 100;
    drawCar(g, x, PLAYER_GROUND, 2, COLORS[save.color].c, RIMS[save.rim], this.t * 12, save.car, false);
  }
};
const Garage = {
  t: 0, cxFrac: 0.5,
  layout() {
    const l = document.querySelector('.panel-left').getBoundingClientRect();
    const r = document.querySelector('.panel-right').getBoundingClientRect();
    if (l.width > 0 && r.width > 0) this.cxFrac = ((l.right + r.left) / 2) / window.innerWidth;
  },
  enter() { this.layout(); this.buildAll(); },
  buildAll() { this.buildCars(); this.buildSwatches(); this.buildUpgrades(); this.buildGearing(); this.refreshStats(); updateMoney(); },
  refreshStats() {
    const st = computeStats(getCarUp(save.car), save.car);
    $('statType').textContent = st.car.type;
    $('statHp').textContent = Math.round(st.hp) + ' HP';
    $('statTorque').textContent = Math.round(st.torque) + ' Nm';
    $('statWeight').textContent = Math.round(st.weight) + ' kg';
    $('statGrip').textContent = st.mu.toFixed(2);
  },
  buildCars() {
    const cl = $('carList');
    if (!cl) return;
    cl.innerHTML = '';
    CARS.forEach(function (car, i) {
      const b = document.createElement('button');
      b.className = 'car-btn' + (i === save.car ? ' selected' : '');
      b.innerHTML = car.name + '<small>' + car.type + '</small>';
      b.onclick = function () {
        save.car = i; writeSave();
        Sound.tone(760, 0.06, 'square', 0.08);
        Garage.buildCars(); Garage.buildUpgrades(); Garage.refreshStats();
      };
      cl.appendChild(b);
    });
  },
  buildSwatches() {
    const cl = $('colorList'), rl = $('rimList');
    cl.innerHTML = ''; rl.innerHTML = '';
    COLORS.forEach(function (c, i) {
      const b = document.createElement('button');
      b.className = 'swatch' + (i === save.color ? ' selected' : '');
      b.style.background = c.c; b.style.padding = '0'; b.setAttribute('aria-label', c.n);
      b.onclick = function () { save.color = i; writeSave(); Sound.tone(700, 0.05, 'square', 0.08); Garage.buildSwatches(); };
      cl.appendChild(b);
    });
    RIMS.forEach(function (r, i) {
      const b = document.createElement('button');
      b.className = 'swatch' + (i === save.rim ? ' selected' : '');
      b.style.background = r.c; b.style.padding = '0'; b.setAttribute('aria-label', r.n);
      b.onclick = function () { save.rim = i; writeSave(); Sound.tone(700, 0.05, 'square', 0.08); Garage.buildSwatches(); };
      rl.appendChild(b);
    });
  },
  buildUpgrades() {
    const list = $('upgradeList'); list.innerHTML = '';
    const up = getCarUp(save.car);
    UPGRADES.forEach(function (u) {
      const lvl = up[u.id] | 0, maxed = lvl >= MAX_LVL, price = upgradePrice(u, lvl);
      let pips = '';
      for (let i = 0; i < MAX_LVL; i++) pips += '<span class="pip' + (i < lvl ? ' on' : '') + '"></span>';
      const row = document.createElement('div'); row.className = 'upgrade-item';
      row.innerHTML = '<div class="up-info"><span>' + u.name + ' Lv' + lvl + '/' + MAX_LVL + '</span><div class="up-pips">' + pips + '</div><small>' + u.desc + '</small></div>';
      const btn = document.createElement('button');
      btn.className = 'px-btn up-btn' + (!maxed && save.money >= price ? ' green' : '');
      btn.textContent = maxed ? 'MAX' : '$' + price; btn.disabled = maxed;
      btn.onclick = function () { Garage.buy(u); };
      row.appendChild(btn); list.appendChild(row);
    });
  },
  buildGearing() {
    const wrap = $('gearTuneList');
    if (!wrap) return;
    wrap.innerHTML = '';
    const applyVal = function (idx, val, syncAll) {
      if (idx === -1) save.finalDrive = sanitizeFinal(val);
      else save.gears[idx] = sanitizeGears(save.gears.map(function (g, i) { return i === idx ? val : g; }))[idx];
      writeSave();
      if (syncAll) Garage.buildGearing();
    };
    for (let i = 0; i < 6; i++) {
      const row = document.createElement('div'); row.className = 'gear-row';
      const top = document.createElement('div'); top.className = 'gear-row-top';
      const lbl = document.createElement('span'); lbl.textContent = 'G' + (i + 1);
      const spd = document.createElement('em'); spd.textContent = '~' + estGearSpeedKmh(i) + ' km/h';
      const num = document.createElement('input');
      num.type = 'number'; num.step = '0.01'; num.min = '0.50'; num.max = '4.00';
      num.className = 'gear-num'; num.value = save.gears[i].toFixed(2);
      const sld = document.createElement('input');
      sld.type = 'range'; sld.step = '0.01'; sld.min = '0.50'; sld.max = '4.00';
      sld.className = 'gear-slider'; sld.value = save.gears[i].toFixed(2);
      sld.oninput = function () {
        const v = sanitizeGears([sld.value])[0];
        num.value = v.toFixed(2);
        save.gears[i] = v;
        spd.textContent = '~' + estGearSpeedKmh(i) + ' km/h';
        writeSave();
      };
      num.onchange = function () { applyVal(i, num.value, true); };
      top.appendChild(lbl); top.appendChild(spd); top.appendChild(num);
      row.appendChild(top); row.appendChild(sld);
      wrap.appendChild(row);
    }
    const fRow = document.createElement('div'); fRow.className = 'gear-row';
    const fTop = document.createElement('div'); fTop.className = 'gear-row-top';
    const fLbl = document.createElement('span'); fLbl.textContent = 'FINAL';
    const fSpd = document.createElement('em'); fSpd.textContent = 'G6 ~' + estGearSpeedKmh(5) + ' km/h';
    const fNum = document.createElement('input');
    fNum.type = 'number'; fNum.step = '0.01'; fNum.min = '2.00'; fNum.max = '5.50';
    fNum.className = 'gear-num'; fNum.value = save.finalDrive.toFixed(2);
    const fSld = document.createElement('input');
    fSld.type = 'range'; fSld.step = '0.01'; fSld.min = '2.00'; fSld.max = '5.50';
    fSld.className = 'gear-slider'; fSld.value = save.finalDrive.toFixed(2);
    fSld.oninput = function () {
      const v = sanitizeFinal(fSld.value);
      fNum.value = v.toFixed(2);
      save.finalDrive = v;
      writeSave();
      Garage.refreshGearSpeeds(fRow.parentNode);
    };
    fNum.onchange = function () { applyVal(-1, fNum.value, true); };
    fTop.appendChild(fLbl); fTop.appendChild(fSpd); fTop.appendChild(fNum);
    fRow.appendChild(fTop); fRow.appendChild(fSld);
    wrap.appendChild(fRow);
  },
  refreshGearSpeeds(wrap) {
    if (!wrap) return;
    const rows = wrap.querySelectorAll('.gear-row');
    for (let i = 0; i < 6 && i < rows.length; i++) {
      const em = rows[i].querySelector('em');
      if (em) em.textContent = '~' + estGearSpeedKmh(i) + ' km/h';
    }
    if (rows[6]) {
      const em = rows[6].querySelector('em');
      if (em) em.textContent = 'G6 ~' + estGearSpeedKmh(5) + ' km/h';
    }
  },
  buy(u) {
    const up = getCarUp(save.car);
    const lvl = up[u.id] | 0;
    if (lvl >= MAX_LVL) return;
    const price = upgradePrice(u, lvl);
    if (save.money < price) { Sound.tone(150, 0.25, 'sawtooth', 0.12, 90); toast('Uang kurang, bro!'); return; }
    save.money -= price; up[u.id] = lvl + 1; writeSave();
    Sound.tone(600, 0.08, 'square', 0.1, 1200); setTimeout(function () { Sound.tone(900, 0.12, 'square', 0.1, 1500); }, 90);
    toast(CARS[save.car].name + ': ' + u.name + ' Lv' + (lvl + 1) + '!');
    this.buildAll();
  },
  update(dt) { this.t += dt; },
  draw() {
    const g = ctx.garage, W = cv.garage.width, cx = Math.round(W * this.cxFrac), t = this.t;
    g.fillStyle = '#22223a'; g.fillRect(0, 0, W, 128);
    g.fillStyle = '#181829';
    for (let y = 0; y < 128; y += 8) { g.fillRect(0, y, W, 1); const off = ((y / 8) % 2) * 8; for (let x = -off; x < W; x += 16) g.fillRect(x, y, 1, 8); }
    g.fillStyle = '#2b2b3d'; g.fillRect(0, 128, W, 52);
    g.fillStyle = '#202030'; g.fillRect(0, 128, W, 2);
    for (let x = 0; x < W; x += 28) g.fillRect(x, 130, 1, 50);
    g.fillStyle = '#444'; g.fillRect(cx - 1, 0, 2, 16);
    g.fillStyle = '#888'; g.fillRect(cx - 10, 16, 20, 4);
    g.fillStyle = '#fff6b0'; g.fillRect(cx - 8, 20, 16, 2);
    g.globalAlpha = 0.07; g.fillStyle = '#fff6b0';
    g.fillRect(cx - 14, 22, 28, 30); g.fillRect(cx - 24, 52, 48, 40); g.fillRect(cx - 36, 92, 72, 36);
    g.globalAlpha = 1;
    g.textAlign = 'center'; g.font = 'bold 16px "Courier New", monospace';
    g.globalAlpha = Math.sin(t * 3) > -0.9 ? 1 : 0.5;
    g.fillStyle = '#7a1a6a'; g.fillText('ZIPPER GARAGE', cx + 1, 47);
    g.fillStyle = '#ff4fd8'; g.fillText('ZIPPER GARAGE', cx, 46);
    g.globalAlpha = 1;
    const s = W >= 380 ? 3 : 2;
    g.fillStyle = '#4a4a6a'; g.fillRect(cx - (CAR_W * s) / 2 - 12, 150, CAR_W * s + 24, 5);
    g.fillStyle = '#7a7aa0'; g.fillRect(cx - (CAR_W * s) / 2 - 12, 150, CAR_W * s + 24, 1);
    drawCar(g, cx - (CAR_W * s) / 2, 150, s, COLORS[save.color].c, RIMS[save.rim], t * 2, save.car, false);
  }
};
const Dyno = {
  state: 'idle', t: 0, rpm: IDLE, stats: null, maxHp: 0, maxTq: 0, curveTo: 1500, ang: 0, drum: 0, endT: 0,
  enter() {
    Sound.init(); this.stats = computeStats(getCarUp(save.car), save.car);
    this.state = 'idle'; this.rpm = IDLE; this.curveTo = 1500; parts = [];
    $('dynoMaxHp').textContent = '-'; $('dynoMaxTq').textContent = '-'; $('dynoRpm').textContent = IDLE;
    const b = $('btnDynoTest'); b.disabled = false; b.textContent = 'TES DYNO';
  },
  leave() { Sound.engineStop(); this.state = 'idle'; parts = []; },
  start() {
    if (this.state === 'run' || this.state === 'hold' || this.state === 'cool') return;
    Sound.init(); Sound.engineStart();
    this.stats = computeStats(getCarUp(save.car), save.car);
    this.state = 'run'; this.t = 0; this.curveTo = 1500; this.maxHp = 0; this.maxTq = 0;
    const b = $('btnDynoTest'); b.disabled = true; b.textContent = 'TES...';
  },
  update(dt) {
    const DUR = 6.5, st = this.stats;
    if (this.state === 'run') {
      this.t += dt; this.rpm = 1500 + (MAX_RPM - 1500) * Math.min(1, this.t / DUR);
      this.curveTo = this.rpm;
      const gIdx = clamp(Math.floor((this.t / DUR) * 6), 0, 5);
const tq = st.torque * torqueCurve(this.rpm);
      this.maxTq = Math.max(this.maxTq, tq); this.maxHp = Math.max(this.maxHp, hpAt(tq, this.rpm));
      $('dynoMaxHp').textContent = Math.round(this.maxHp) + ' HP';
      $('dynoMaxTq').textContent = Math.round(this.maxTq) + ' Nm';
      if (this.t >= DUR) { this.state = 'hold'; this.endT = 0; }
    } else if (this.state === 'hold') {
      this.endT += dt; this.rpm = MAX_RPM - Math.random() * 120;
      if (this.endT > 0.6) { this.state = 'cool'; this.endT = 0; }
    } else if (this.state === 'cool') {
      this.endT += dt; this.rpm += (IDLE - this.rpm) * Math.min(1, dt * 3);
      if (this.endT > 1.5) {
        this.state = 'done'; Sound.engineStop();
        const b = $('btnDynoTest'); b.disabled = false; b.textContent = 'TES LAGI';
      }
    } else if (this.state === 'idle') this.rpm = IDLE + Math.sin(performance.now() / 90) * 15;
    Sound.engineSet(this.rpm, (this.state === 'run' || this.state === 'hold') ? 1 : 0.1);
    $('dynoRpm').textContent = Math.round(this.rpm);
    const s = cv.dyno.width >= 380 ? 3 : 2, ex = 34 - 2 * s - 1, ey = 148 - 5 * s;
    if (this.state === 'run' || this.state === 'hold') {
      const rate = this.rpm > 4000 ? (this.rpm / 8000) * 70 : 0;
      if (Math.random() < rate * dt) flame(ex, ey, this.state === 'hold');
      if (this.state === 'hold' && Math.random() < 0.5) flame(ex, ey, true);
    } else if (this.state === 'cool' && Math.random() < dt * 12) flame(ex, ey, true);
    updateParts(dt);
    this.ang += (this.rpm / 60) * dt * 0.6; this.drum += (this.rpm / 60) * dt * 1.5;
  },
  draw() {
    const g = ctx.dyno, W = cv.dyno.width, st = this.stats || computeStats(getCarUp(save.car), save.car);
    const s = W >= 380 ? 3 : 2, left = 34, ground = 148;
    g.fillStyle = '#0a0a18'; g.fillRect(0, 0, W, VH);
    g.fillStyle = '#12122a';
    for (let x = 0; x < W; x += 20) g.fillRect(x, 0, 1, ground);
    for (let y = 0; y < ground; y += 20) g.fillRect(0, y, W, 1);
    g.fillStyle = '#1c1c2e'; g.fillRect(0, ground, W, VH - ground);
    const wx = left + 9 * s;
    g.fillStyle = '#555'; g.fillRect(wx - 16, ground, 32, 10);
    g.fillStyle = '#888'; g.fillRect(wx - 16, ground, 32, 1);
    g.fillStyle = '#333';
    for (let i = 0; i < 4; i++) g.fillRect(wx - 16 + ((i * 8 + Math.floor(this.drum * 8)) % 32), ground + 2, 2, 7);
    drawCar(g, left, ground, s, COLORS[save.color].c, RIMS[save.rim], this.ang, save.car, false);
    drawParts(g);
    const gx = Math.max(left + CAR_W * s + 12, Math.round(W * 0.5)), gw = W - gx - 8, gy = 34, gh = 104;
    g.fillStyle = '#05050f'; g.fillRect(gx - 2, gy - 2, gw + 4, gh + 4);
    g.fillStyle = '#3a3a7a'; g.fillRect(gx - 2, gy - 2, gw + 4, 1); g.fillRect(gx - 2, gy + gh + 1, gw + 4, 1);
    g.fillRect(gx - 2, gy - 2, 1, gh + 4); g.fillRect(gx + gw + 1, gy - 2, 1, gh + 4);
    g.fillStyle = '#15153a';
    for (let i = 1; i < 4; i++) g.fillRect(gx, gy + Math.round(gh * i / 4), gw, 1);
    const ymax = Math.max(st.hp, st.torque) * 1.12;
    const X = function (r) { return gx + Math.round((r - 1000) / 7000 * gw); };
    const Y = function (v) { return gy + gh - Math.round(v / ymax * gh); };
    g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillStyle = '#8888aa';
    [2, 4, 6, 8].forEach(function (k) { g.fillText(k + 'k', X(k * 1000), gy + gh + 11); });
    if (this.state !== 'idle') {
      for (let r = 1500; r <= this.curveTo; r += 75) {
        const tq = st.torque * torqueCurve(r);
        g.fillStyle = '#4dd0ff'; g.fillRect(X(r), Y(tq), 2, 2);
        g.fillStyle = '#ff9f1c'; g.fillRect(X(r), Y(hpAt(tq, r)), 2, 2);
      }
      if (this.state === 'run') { g.fillStyle = '#ffffff'; g.fillRect(X(this.curveTo), gy, 1, gh); }
    }
    g.textAlign = 'left'; g.fillStyle = '#ff9f1c'; g.fillText('HP', gx + 4, gy + 10);
    g.fillStyle = '#4dd0ff'; g.fillText('TORSI', gx + 24, gy + 10);
  }
};
const SCENE_SHIFT = 52;
const GAUGE_RPM_MAX = 10, GAUGE_SPD_MAX = 500;
const GA0 = Math.PI * 0.75, GSWEEP = Math.PI * 1.5;
const GEAR_COLS = ['#ff3b30', '#ff9f1c', '#ffd43b', '#3ddc5a', '#33c3ff', '#3b82ff'];
function dashLayout(W) {
  const cx = Math.round(W / 2);
  // Semua elemen dashboard digeser naik + margin aman dari tepi bawah (VH=180)
  return { cx: cx, cy: 142, r: 21, gl: cx - 32, gr: cx + 32,
    gas:    { x: W - 40, y: 118, w: 30, h: 48 },
    brake:  { x: 38, y: 140, w: 18, h: 26 },
    clutch: { x: 60, y: 140, w: 18, h: 26 },
    up:     { x: cx - 80, y: 120, w: 20, h: 14 },
    dn:     { x: cx + 60, y: 120, w: 20, h: 14 },
    nos:    { cx: 22, cy: 138, r: 9 } };
}
function gaugePt(a, rad, cx, cy) { return [Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad)]; }
function drawGauge(g, cx, cy, r, val, max, step, labelEvery, redFrom, title, sub, fs) {
  g.fillStyle = '#000'; fillDisc(g, cx, cy, r + 2);
  g.fillStyle = '#2a2a33'; fillDisc(g, cx, cy, r + 1);
  g.fillStyle = '#0c0c12'; fillDisc(g, cx, cy, r - 1);
  g.fillStyle = '#e02020';
  for (let a = GA0 + redFrom / max * GSWEEP; a <= GA0 + GSWEEP; a += 0.02)
    for (let k = 4; k <= 5; k++) { const q = gaugePt(a, r - k, cx, cy); g.fillRect(q[0], q[1], 1, 1); }
  const n = Math.round(max / step);
  g.font = 'bold ' + (fs || 5) + 'px monospace'; g.textAlign = 'center';
  for (let i = 0; i <= n; i++) {
    const a = GA0 + i / n * GSWEEP, major = i % labelEvery === 0;
    g.fillStyle = major ? '#ffffff' : '#8a8a99';
    for (let k = 2; k <= (major ? 4 : 3); k++) { const q = gaugePt(a, r - k, cx, cy); g.fillRect(q[0], q[1], 1, 1); }
    if (major) { const q = gaugePt(a, r - 9, cx, cy); g.fillText(String(Math.round(i * step)), q[0], q[1] + 2); }
  }
  g.font = 'bold 5px monospace'; g.fillStyle = '#9a9aaa'; g.fillText(title, cx, cy + 9);
  if (sub) { g.font = '4px monospace'; g.fillStyle = '#777788'; g.fillText(sub, cx, cy + 16); }
  const a = GA0 + clamp(val / max, 0, 1) * GSWEEP;
  g.fillStyle = '#ff3b30';
  for (let k = 0; k <= r - 4; k += 0.5) { const q = gaugePt(a, k, cx, cy); g.fillRect(q[0], q[1], 1, 1); }
  g.fillStyle = '#b0b0b8'; fillDisc(g, cx, cy, 2);
}
function pxPad(g, x, y, w, h, col, down) {
  const o = down ? 1 : 0;
  g.fillStyle = '#000'; g.fillRect(x - 1, y - 1 + o, w + 2, h + 2);
  g.fillStyle = col; g.fillRect(x, y + o, w, h);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x, y + o, w, 1); g.fillRect(x, y + o, 1, h);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + o + h - 1, w, 1); g.fillRect(x + w - 1, y + o, 1, h);
}
function pxChecker(g, x, y, w, h, c1, c2) {
  for (let yy = 0; yy < h; yy += 4) for (let xx = 0; xx < w; xx += 4) {
    g.fillStyle = (((xx >> 2) + (yy >> 2)) & 1) ? c1 : c2;
    g.fillRect(x + xx, y + yy, Math.min(4, w - xx), Math.min(4, h - yy));
  }
}
function pxPedal(g, r, down, label) {
  const o = down ? 1 : 0;
  pxPad(g, r.x, r.y, r.w, r.h, '#8e8e98', down);
  pxChecker(g, r.x + 3, r.y + 9 + o, r.w - 6, r.h - 13, '#3a3a42', '#c8c8d0');
  g.fillStyle = '#111'; g.font = 'bold 5px monospace'; g.textAlign = 'center';
  g.fillText(label, r.x + r.w / 2, r.y + 6 + o);
}
function pxPlusMinus(g, r, plus, down) {
  pxPad(g, r.x, r.y, r.w, r.h, '#2b2b33', down);
  const o = down ? 1 : 0, mx = r.x + (r.w >> 1), my = r.y + (r.h >> 1) + o;
  g.fillStyle = '#ffffff'; g.fillRect(mx - 4, my, 9, 2);
  if (plus) g.fillRect(mx, my - 4, 2, 10);
}
const Dash = {
  held: {}, ptr: {},
  hit(x, y) {
    const L = dashLayout(cv.dash.width);
    const inR = function (r, pad) { return x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad; };
    if (Math.hypot(x - L.nos.cx, y - L.nos.cy) <= L.nos.r + 6) return 'nos';
    if (inR(L.gas, 6)) return 'gas';
    if (inR(L.up, 6)) return 'up';
    if (inR(L.dn, 6)) return 'dn';
    if (inR(L.brake, 4)) return 'brake';
    if (inR(L.clutch, 4)) return 'clutch';
    return null;
  },
  press(k) {
    this.held[k] = (this.held[k] || 0) + 1;
    if (k === 'gas') Race.gasDown();
    else if (k === 'nos') Race.nitroDown();
    else if (k === 'up') Race.shift();
    else if (k === 'dn') Race.shiftDown();
    else if (k === 'brake') Race.inp.brake = true;
    else if (k === 'clutch') Race.inp.clutch = true;
  },
  release(k) {
    this.held[k] = Math.max(0, (this.held[k] || 0) - 1);
    if (this.held[k] > 0) return;
    if (k === 'gas') Race.gasUp();
    else if (k === 'nos') Race.nitroUp();
    else if (k === 'brake') Race.inp.brake = false;
    else if (k === 'clutch') Race.inp.clutch = false;
  },
  draw() {
    const g = ctx.dash, W = cv.dash.width, p = Race.p, ai = Race.ai;
    if (!p) return;
    const L = dashLayout(W), h = this.held, cx = L.cx;
    g.clearRect(0, 0, W, VH);
    g.fillStyle = '#2e8b3a'; g.fillRect(0, 126, W, 6);
    g.fillStyle = '#226b2c'; g.fillRect(0, 132, W, 4);
    g.fillStyle = '#08080c'; g.fillRect(0, 136, W, VH - 136);

    drawGauge(g, L.gl, L.cy, L.r, p.rpm / 1000, GAUGE_RPM_MAX, 1, 2, SHIFT.perfectMin / 1000, 'RPM', 'x1000');
    drawGauge(g, L.gr, L.cy, L.r, p.v * 3.6, GAUGE_SPD_MAX, 50, 2, GAUGE_SPD_MAX * 0.9, 'KMH', '', 4);

    const hot = p.rpm >= SHIFT.perfectMin;
    g.fillStyle = '#000'; fillDisc(g, cx, 132, 6);
    g.fillStyle = hot ? '#ff3030' : '#4a1212'; fillDisc(g, cx, 132, 5);
    if (hot) { g.fillStyle = '#ffc0c0'; g.fillRect(cx - 2, 130, 2, 2); }
    g.fillStyle = hot ? '#7fc0ff' : '#3b8bff';
    g.fillRect(cx - 8, 121, 1, 1); g.fillRect(cx - 9, 122, 3, 1); g.fillRect(cx - 10, 123, 5, 1);
    g.fillRect(cx + 10, 123, 1, 1); g.fillRect(cx + 9, 122, 3, 1); g.fillRect(cx + 8, 121, 5, 1);

    g.fillStyle = '#555'; g.fillRect(cx - 21, 151, 42, 15);
    g.fillStyle = '#000'; g.fillRect(cx - 20, 152, 40, 13);
    g.font = 'bold 9px monospace'; g.textAlign = 'right'; g.fillStyle = '#ffffff';
    g.fillText(String(Math.round(p.v * 3.6)), cx + 7, 162);
    g.font = '5px monospace'; g.textAlign = 'left'; g.fillStyle = '#9a9aaa'; g.fillText('KMH', cx + 9, 162);

    const gx = cx - 79, gearTxt = Race.state === 'burnout' ? 'N' : String(p.gear);
    const lit = Race.state === 'burnout' ? 0 : p.gear;
    g.font = 'bold 5px monospace'; g.textAlign = 'left'; g.fillStyle = '#9a9aaa'; g.fillText('GEAR', gx, 141);
    for (let i = 0; i < 6; i++) { g.fillStyle = i < lit ? GEAR_COLS[i] : '#22222a'; g.fillRect(gx, 163 - i * 4, 8, 3); }
    g.font = 'bold 18px monospace'; g.fillStyle = '#ffd43b'; g.fillText(gearTxt, gx + 10, 161);

    pxPlusMinus(g, L.up, true, h.up > 0);
    pxPlusMinus(g, L.dn, false, h.dn > 0);

    const nd = h.nos > 0 ? 1 : 0, n = L.nos;
    g.fillStyle = '#000'; fillDisc(g, n.cx, n.cy + nd, n.r + 1);
    g.fillStyle = p.nitro > 0.001 ? '#d62020' : '#5a2a2a'; fillDisc(g, n.cx, n.cy + nd, n.r);
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(n.cx - 5, n.cy - 5 + nd, 4, 2);
    g.font = 'bold 6px monospace'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('NOS', n.cx, n.cy + 2 + nd);
    g.fillStyle = '#000'; g.fillRect(n.cx - 11, 151, 22, 5);
    g.fillStyle = '#3b8bff'; g.fillRect(n.cx - 10, 152, Math.round(20 * p.nitro), 3);

    pxPedal(g, L.brake, h.brake > 0, 'REM');
    pxPedal(g, L.clutch, h.clutch > 0, 'KOP');
    pxPedal(g, L.gas, h.gas > 0, 'GAS');

    const hx = 56, hy = 12;
    g.font = 'bold 6px monospace'; g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.fillText('TIRE HEAT', hx, hy - 2);
    g.fillStyle = '#000'; g.fillRect(hx - 1, hy, 68, 9);
    const heatLit = Math.round(clamp(Race.heat || 0, 0, 1) * 6);
    for (let i = 0; i < 6; i++) {
      let col = '#2a2a33';
      if (i < heatLit) col = i >= 5 ? '#ff3b30' : (i >= 2 ? '#3ddc5a' : '#33c3ff');
      g.fillStyle = col; g.fillRect(hx + i * 11, hy + 1, 10, 7);
    }

    const bw = 100, bx = cx - 50, by = 9;
    const mk = function (x, y, c) { g.fillStyle = '#000'; g.fillRect(x - 3, y - 1, 7, 7); g.fillStyle = c; g.fillRect(x - 2, y, 5, 5); };
    g.fillStyle = '#000'; g.fillRect(bx - 1, by - 1, bw + 2, 5);
    g.fillStyle = '#3a3a44'; g.fillRect(bx, by, bw, 3);
    g.fillStyle = '#ffffff'; g.fillRect(bx + bw, by - 6, 1, 14);
    g.fillStyle = '#3ddc5a'; g.fillRect(bx + bw + 1, by - 6, 5, 4);
    mk(Math.round(bx + clamp(ai.dist / RACE_LEN, 0, 1) * bw), by + 5, ai.color);
    mk(Math.round(bx + clamp(p.dist / RACE_LEN, 0, 1) * bw), by - 7, COLORS[save.color].c);

    const t = Race.state === 'run' ? Math.max(0, Race.clock - Race.goClock) : (p.finished && p.finishT != null ? p.finishT : 0);
    g.fillStyle = '#444'; g.fillRect(W - 66, 3, 60, 17);
    g.fillStyle = '#000'; g.fillRect(W - 65, 4, 58, 15);
    g.font = 'bold 11px monospace'; g.textAlign = 'right'; g.fillStyle = '#9cff9c'; g.fillText(t.toFixed(3), W - 10, 16);
  }
};
(function () {
  const el = cv.dash;
  el.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * el.width, y = (e.clientY - r.top) / r.height * VH;
    const k = Dash.hit(x, y);
    if (!k) return;
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    Dash.ptr[e.pointerId] = k; Dash.press(k);
  });
  const up = function (e) {
    const k = Dash.ptr[e.pointerId];
    if (!k) return;
    delete Dash.ptr[e.pointerId]; Dash.release(k);
  };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { el.addEventListener(ev, up); });
})();
const Race = {
  state: 'idle', themeIdx: 0, clock: 0, goClock: 0, greenWall: 0, endTimer: 0, reaction: null,
  nitroPrev: false, prevClutch: false, burnoutLeft: 3.0, graceTimer: 0, gasClearedAfterBurnout: true,
  p: null, ai: null, inp: { gas: false, nitro: false, brake: false, clutch: false }, sched: [], lampOn: [], greenAt: 3,
  enter() {
    Sound.init();
    this.themeIdx = Math.floor(Math.random() * THEMES.length);
    const ps = computeStats(getCarUp(save.car), save.car);
    this.p = newRunner(ps, save.gears, save.finalDrive);
    const aiCar = Math.floor(Math.random() * CARS.length);
    const ai = newRunner(makeAiStats(aiCar), DEFAULT_GEARS, DEFAULT_FINAL);
    ai.model = aiCar;
    let ci; do { ci = Math.floor(Math.random() * COLORS.length); } while (ci === save.color);
    ai.color = COLORS[ci].c; ai.rim = RIMS[Math.floor(Math.random() * RIMS.length)];
    ai.reactDelay = rand(0.12, 0.35); ai.shiftAt = pickAiShift();
    ai.nitroPlan = Math.random() < 0.8; ai.nitroAt = rand(60, 200);
    ai.heat = 0.1; ai.targetHeat = rand(0.5, 0.78);
    this.ai = ai; parts = []; this.heat = 0.15; Dash.held = {}; Dash.ptr = {};
    this.clock = 0; this.burnoutLeft = 3.0; this.graceTimer = 0; this.gasClearedAfterBurnout = true;
    this.state = 'burnout'; this.reaction = null; this.endTimer = 0; this.nitroPrev = false; this.prevClutch = false;
    this.inp = { gas: false, nitro: false, brake: false, clutch: false };
    this.sched = [1.2, 1.8, 2.4]; this.lampOn = [false, false, false]; this.greenAt = 3.0 + rand(0, 0.5);
    ['lamp1', 'lamp2', 'lamp3', 'lampGreen'].forEach(function (id) { $(id).classList.remove('on'); });
    $('rpmRedZone').style.width = ((MAX_RPM - SHIFT.perfectMin) / MAX_RPM * 100) + '%';
    this.hud(); showMsg('HEAT YOUR TIRES (REM + GAS)', 'info');
    Sound.engineStart();
  },
  leave() {
    Sound.engineStop(); Sound.nitroStop();
    ['btnGas', 'btnShift', 'btnNitro'].forEach(function (id) { $(id).classList.remove('pressed'); });
    this.inp = { gas: false, nitro: false, brake: false, clutch: false };
  },
  gasDown() {
    if (current !== 'race') return;
    this.inp.gas = true;
    if (this.state === 'wait' && this.graceTimer <= 0 && this.gasClearedAfterBurnout && !this.inp.clutch) {
      this.falseStart();
    } else if (this.state === 'run' && this.reaction === null && !this.inp.clutch) {
      this.reaction = (performance.now() - this.greenWall) / 1000;
    }
  },
  gasUp() {
    this.inp.gas = false;
    if (this.state === 'wait') this.gasClearedAfterBurnout = true;
  },
  nitroDown() { if (current === 'race') this.inp.nitro = true; },
  nitroUp() { this.inp.nitro = false; },
  shiftDown() {
    if (current !== 'race' || this.state !== 'run' || this.p.finished) return;
    const r = this.p;
    if (r.gear <= 1 || r.shiftTimer > 0) return;
    r.gear--; r.shiftTimer = r.stats.shiftTime; Sound.shiftSfx('ok');
  },
  shift() {
    if (current !== 'race' || this.state !== 'run' || this.p.finished) return;
    const kind = doShift(this.p);
    if (!kind) return;
    Sound.shiftSfx(kind);
    const ex = PLAYER_X - 6, ey = PLAYER_GROUND - 10;
    if (kind === 'perfect') { showMsg('PERFECT SHIFT!', 'perfect'); for (let i = 0; i < 12; i++) flame(ex, ey, true); }
    else if (kind === 'early') showMsg('KECEPETAN!', 'bad');
    else if (kind === 'late') showMsg('TELAT!', 'bad');
  },
  falseStart() {
    this.state = 'fs'; this.endTimer = 0;
    showMsg('FALSE START!', 'fs'); Sound.tone(120, 0.5, 'sawtooth', 0.15, 60);
  },
  update(dt) {
    this.clock += dt;
    const p = this.p, ai = this.ai, inp = this.inp;
    const clutchReleased = this.prevClutch && !inp.clutch;
    this.prevClutch = !!inp.clutch;

    if (this.state === 'burnout') {
      p.v = 0; p.dist = 0; ai.v = 0; ai.dist = 0;
      if (inp.brake && inp.gas) {
        p.rpm = Math.min(MAX_RPM, p.rpm + 9000 * dt);
        p.heat = clamp(p.heat + 0.28 * dt, 0, 1);
        p.wheelAng += dt * 42; p.slipping = true;
      } else {
        p.rpm = Math.max(IDLE, p.rpm - 5500 * dt);
        p.heat = clamp(p.heat - 0.04 * dt, 0.05, 1);
        p.slipping = false;
      }
      this.heat = p.heat;
      if (ai.heat < ai.targetHeat) {
        ai.heat = clamp(ai.heat + 0.24 * dt, 0, 1);
        ai.rpm = 7200; ai.wheelAng += dt * 36; ai.slipping = true;
      } else {
        ai.rpm = IDLE; ai.slipping = false;
      }
      this.burnoutLeft -= dt;
      if (this.burnoutLeft <= 0) {
        this.state = 'wait'; this.clock = 0; p.slipping = false; ai.slipping = false;
        this.graceTimer = 1.0;
        this.gasClearedAfterBurnout = !inp.gas;
        this.sched = [1.8, 2.4, 3.0];
        this.greenAt = 3.5 + rand(0, 0.5);
        showMsg('TAHAN KOP!', 'info');
      }
    } else if (this.state === 'wait') {
      if (this.graceTimer > 0) this.graceTimer = Math.max(0, this.graceTimer - dt);
      if (!inp.gas) this.gasClearedAfterBurnout = true;
      for (let i = 0; i < 3; i++) if (!this.lampOn[i] && this.clock >= this.sched[i]) {
        this.lampOn[i] = true; $('lamp' + (i + 1)).classList.add('on'); Sound.tone(520, 0.12, 'square', 0.1);
      }
      // Setelah masa napas burnout & gas dilepas sekali, aturan false start berlaku normal
      if (this.graceTimer <= 0 && ((this.gasClearedAfterBurnout && inp.gas && !inp.clutch) || clutchReleased)) {
        this.falseStart();
      } else if (this.clock >= this.greenAt) {
        this.state = 'run'; this.goClock = this.clock; this.greenWall = performance.now();
        $('lampGreen').classList.add('on'); Sound.tone(880, 0.25, 'square', 0.12); showMsg('LEPAS KOP! GO!', 'perfect');
      }
      stepRunner(p, inp.gas, false, dt, { clutch: !!inp.clutch, brake: !!inp.brake, lockStart: true });
      stepRunner(ai, false, false, dt, { clutch: true, lockStart: true });
    } else if (this.state === 'run' || this.state === 'done') {
      const tRace = this.clock - this.goClock;
      if (clutchReleased && this.reaction === null) {
        this.reaction = (performance.now() - this.greenWall) / 1000;
      }
      stepRunner(p, inp.gas, inp.nitro, dt, { clutch: !!inp.clutch, brake: !!inp.brake });
      const aiGas = tRace >= ai.reactDelay;
      const aiNit = aiGas && ai.nitroPlan && ai.dist >= ai.nitroAt && !ai.finished;
      stepRunner(ai, aiGas, aiNit, dt, { clutch: false });
      if (aiGas && !ai.finished && ai.shiftTimer <= 0 && ai.gear < 6 && ai.rpm >= ai.shiftAt) { doShift(ai); ai.shiftAt = pickAiShift(); }
      markFinish(p, tRace, dt); markFinish(ai, tRace, dt);
      if (this.state === 'run') {
        if (p.finished) { this.state = 'done'; this.endTimer = 0; showMsg('FINISH!', 'info'); Sound.tone(1000, 0.3, 'square', 0.12); }
        else if (tRace > 50) { this.finishRace(false); return; }
        else if (p.rpm >= 7600 && !p.warned && p.shiftTimer <= 0 && p.gear < 6) { p.warned = true; showMsg('SHIFT!!', 'bad'); }
      } else {
        this.endTimer += dt;
        if (this.endTimer >= 2.0) { this.finishRace(false); return; }
      }
    } else if (this.state === 'fs') {
      this.endTimer += dt;
      if (this.endTimer >= 1.4) { this.finishRace(true); return; }
    }
    this.effects(dt); this.hud();
    if (p.nitroOn && !this.nitroPrev) Sound.nitroStart();
    if (!p.nitroOn && this.nitroPrev) Sound.nitroStop();
    this.nitroPrev = p.nitroOn;
    Sound.engineSet(p.rpm, this.state === 'fs' ? 0.1 : (p.shiftTimer > 0 ? 0.1 : (inp.gas ? 1 : 0.15)));
  },
  effects(dt) {
    const p = this.p, ai = this.ai;
    if (this.state !== 'burnout') {
      p.heat = clamp(p.heat + (p.slipping ? 0.08 : -0.05) * dt, 0, 1);
      this.heat = p.heat;
    }
    const pex = PLAYER_X - 6, pey = PLAYER_GROUND - 10;
    const aiX = PLAYER_X + (ai.dist - p.dist) * 3.5, aex = aiX - 6, aey = AI_GROUND - 10;
    if (p.nitroOn) { for (let i = 0; i < 3; i++) nitroFlame(pex, pey); }
    else if (this.inp.gas && p.rpm > 5500 && Math.random() < dt * 40) flame(pex, pey, false);
    if (p.slipping && Math.random() < dt * 75) smoke(PLAYER_X + 14, PLAYER_GROUND - 2);
    if (ai.nitroOn) { for (let i = 0; i < 3; i++) nitroFlame(aex, aey); }
    else if (ai.rpm > 5500 && ai.v > 0 && Math.random() < dt * 30) flame(aex, aey, false);
    if (ai.slipping && Math.random() < dt * 65) smoke(aiX + 14, AI_GROUND - 2);
    updateParts(dt);
  },
  hud() {
    const p = this.p;
    $('rpmFill').style.width = Math.min(100, p.rpm / MAX_RPM * 100) + '%';
    $('rpmFill').classList.toggle('hot', p.rpm >= SHIFT.perfectMin);
    $('speedVal').textContent = Math.round(p.v * 3.6);
    $('gearVal').textContent = p.gear;
    $('distVal').textContent = Math.min(RACE_LEN, Math.floor(p.dist));
    $('boostFill').style.width = (p.nitro * 100) + '%';
    $('btnNitro').classList.toggle('disabled', p.nitro <= 0.001);
    $('btnShift').classList.toggle('disabled', p.gear >= 6);
  },
  finishRace(fs) {
    const p = this.p, ai = this.ai;
    const win = !fs && p.finished && (!ai.finished || p.finishT < ai.finishT);
    const reward = fs ? 0 : (win ? WIN_REWARD + p.perfects * PERFECT_BONUS : LOSE_REWARD);
    if (!fs) save.aiLevel = clamp((save.aiLevel || 1) + (win ? 1 : -1), 1, 20);
    save.money += reward; writeSave();
    const el = $('slipResult');
    el.textContent = fs ? 'FALSE START!' : (win ? 'MENANG!' : 'KALAH!') + ' MUSUH LV ' + save.aiLevel;
    el.className = 'slip-result ' + (win ? 'win' : 'lose');
    $('slipReaction').textContent = (fs || this.reaction === null) ? '-.---' : this.reaction.toFixed(3) + ' s';
    $('slipTime').textContent = p.finished ? p.finishT.toFixed(2) + ' s' : '-';
    $('slipTopSpeed').textContent = fs ? '-' : Math.round(p.top) + ' km/h';
    $('slipReward').textContent = '$' + reward;
    if (win) { Sound.tone(700, 0.12, 'square', 0.1); setTimeout(function () { Sound.tone(1000, 0.2, 'square', 0.1); }, 130); }
    else Sound.tone(220, 0.4, 'sawtooth', 0.12, 110);
    go('result');
  },
  drawTree(g, x) {
    if (x < -30 || x > cv.race.width + 30) return;
    x = Math.round(x);
    const st = this.state, wait = st === 'wait' || st === 'fs', ck = this.clock;
    const on = [wait && ck >= 0.4, wait && ck >= 0.8, wait && this.lampOn[0], wait && this.lampOn[1], wait && this.lampOn[2], st === 'run' || st === 'done'];
    const cols = ['#ffd43b', '#ffd43b', '#ffd43b', '#ffd43b', '#ffd43b', '#3ddc5a'];
    g.fillStyle = '#000'; g.fillRect(x - 13, 59, 26, 60);
    g.fillStyle = '#15151b'; g.fillRect(x - 12, 60, 24, 58);
    for (let i = 0; i < 7; i++) {
      const y = 65 + i * 8;
      for (let s = 0; s < 2; s++) {
        const lx = x + (s ? 6 : -6);
        let c = '#2b2b33';
        if (i < 6 && on[i]) c = cols[i];
        if (i === 6 && st === 'fs' && s === 0) c = '#ff3b3b';
        g.fillStyle = '#000'; fillDisc(g, lx, y, 4);
        g.fillStyle = c; fillDisc(g, lx, y, 3);
      }
    }
    if (st === 'burnout') {
      g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(Math.round(cv.race.width / 2) - 86, 26, 172, 16);
      g.fillStyle = '#ffd43b'; g.font = 'bold 8px monospace'; g.textAlign = 'center';
      g.fillText('HEAT YOUR TIRES ' + Math.max(0, this.burnoutLeft).toFixed(1) + 's', Math.round(cv.race.width / 2), 37);
    }
  },
  draw() {
    const g = ctx.race, W = cv.race.width, p = this.p, ai = this.ai;
    if (!p) return;
    const sc = p.dist * PXM;
    const kmh = p.v * 3.6;
    const shakeX = kmh > 300 ? Math.round((Math.random() - 0.5) * Math.min(3.2, (kmh - 300) / 70)) : 0;
    const shakeY = kmh > 300 ? Math.round((Math.random() - 0.5) * Math.min(2.2, (kmh - 300) / 95)) : 0;
    g.save(); g.translate(shakeX, -SCENE_SHIFT + shakeY);
    drawCity(g, W, sc, this.clock, this.themeIdx);
    drawPoles(g, W, sc, this.themeIdx);
    drawRoad(g, W, sc, this.themeIdx);
    const frontX = PLAYER_X + CAR_W * CAR_S;
    drawStartLine(g, frontX - sc);
    drawFinishLine(g, frontX + (RACE_LEN - p.dist) * PXM);
    this.drawTree(g, frontX + 44 - sc);
    const aiX = PLAYER_X + (ai.dist - p.dist) * 3.5;
    drawCar(g, aiX, AI_GROUND, CAR_S, ai.color, ai.rim, ai.wheelAng, ai.model, false);
    drawCar(g, PLAYER_X, PLAYER_GROUND, CAR_S, COLORS[save.color].c, RIMS[save.rim], p.wheelAng, save.car, !!this.inp.brake);
    drawParts(g);
    if (p.v > 12) {
      const len = Math.round(30 + Math.min(110, p.v * 0.9));
      g.fillStyle = 'rgba(255,255,255,' + (0.18 + Math.min(0.3, p.v / 400)).toFixed(2) + ')';
      for (let i = 0; i < 18; i++) {
        const x = W - ((i * 53 + this.clock * p.v * 40) % (W + len));
        g.fillRect(Math.round(x), 119 + (i * 37) % 55, len, 1);
      }
    }
    g.restore();
    Dash.draw();
  }
};
const Result = {
  t: 0,
  enter() { this.t = 0; },
  update(dt) { this.t += dt; },
  draw() {
    const g = ctx.result, W = cv.result.width;
    drawCity(g, W, this.t * 30, this.t, Race.themeIdx);
    drawRoad(g, W, this.t * 100, Race.themeIdx);
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(0, 0, W, VH);
  }
};
const SCENES = { menu: Menu, garage: Garage, dyno: Dyno, race: Race, result: Result };
let current = 'menu';
function go(name) {
  const old = SCENES[current];
  if (old && old.leave) old.leave();
  document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
  $('screen-' + name).classList.add('active');
  current = name;
  updateMoney();
  if (SCENES[name].enter) SCENES[name].enter();
}
document.addEventListener('click', function (e) {
const db = e.target.closest('[data-dist]');
if (db) {
  const d = DISTANCES[Number(db.dataset.dist)];
  RACE_LEN = d.len; RACE_LABEL = d.label;
  document.querySelectorAll('[data-dist]').forEach(function (b) { b.classList.remove('green'); });
  db.classList.add('green');
  $('distMax').textContent = '/' + d.len + ' m';
  $('slipDistLabel').textContent = 'WAKTU ' + d.len + 'm';
  Sound.init(); Sound.tone(720, 0.07, 'square', 0.09);
  return;
}
  const b = e.target.closest('[data-action]');
  if (!b) return;
  Sound.init();
  Sound.tone(660, 0.05, 'square', 0.08);
  switch (b.dataset.action) {
    case 'go-race': case 'race-again': go('race'); break;
    case 'go-garage': go('garage'); break;
    case 'go-dyno': go('dyno'); break;
    case 'go-menu': case 'race-exit': go('menu'); break;
    case 'dyno-start': Dyno.start(); break;
    case 'toggle-mute':
      save.mute = !save.mute; writeSave(); Sound.setMute(save.mute); updateMuteBtn(); break;
  }
});
function setGearPreset(gears, finalDrive, label) {
  save.gears = sanitizeGears(gears);
  save.finalDrive = sanitizeFinal(finalDrive);
  writeSave();
  Sound.tone(720, 0.07, 'square', 0.09);
  Garage.buildGearing();
  toast('Preset ' + label + ' aktif!');
}
$('btnGearReset').addEventListener('click', function () {
  setGearPreset(DEFAULT_GEARS, DEFAULT_FINAL, 'STANDAR');
});
$('btnGearQuarter').addEventListener('click', function () {
  setGearPreset(GEAR_PRESETS.quarter.gears, GEAR_PRESETS.quarter.final, '1/4 MILE');
});
$('btnGearMile').addEventListener('click', function () {
  setGearPreset(GEAR_PRESETS.mile.gears, GEAR_PRESETS.mile.final, '1 MILE');
});
function bindHold(el, down, up) {
  const onDown = function (e) {
    e.preventDefault();
    try { el.setPointerCapture(e.pointerId); } catch (_) {}
    el.classList.add('pressed'); down();
  };
  const onUp = function (e) { e.preventDefault(); el.classList.remove('pressed'); up(); };
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('lostpointercapture', onUp);
}
bindHold($('btnGas'),   function () { Race.gasDown(); },   function () { Race.gasUp(); });
bindHold($('btnShift'), function () { Race.shift(); },     function () {});
bindHold($('btnNitro'), function () { Race.nitroDown(); }, function () { Race.nitroUp(); });
window.addEventListener('keydown', function (e) {
  if (e.repeat || current !== 'race') return;
  if (e.code === 'Space') { Race.gasDown(); e.preventDefault(); }
  else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') Race.shift();
  else if (e.code === 'KeyN') Race.nitroDown();
  else if (e.code === 'KeyQ') Race.shiftDown();
  else if (e.code === 'KeyC') Race.inp.clutch = true;
  else if (e.code === 'KeyB') Race.inp.brake = true;
});
window.addEventListener('keyup', function (e) {
  if (e.code === 'Space') Race.gasUp();
  else if (e.code === 'KeyN') Race.nitroUp();
  else if (e.code === 'KeyC') Race.inp.clutch = false;
  else if (e.code === 'KeyB') Race.inp.brake = false;
});
document.addEventListener('touchmove', function (e) { if (!e.target.closest('.panel')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
document.addEventListener('pointerdown', function () { Sound.init(); });
document.addEventListener('visibilitychange', function () {
  if (!Sound.ctx) return;
  if (document.hidden) Sound.ctx.suspend(); else Sound.ctx.resume();
});
window.addEventListener('resize', resizeCanvases);
window.addEventListener('orientationchange', function () { setTimeout(resizeCanvases, 200); });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  SCENES[current].update(dt);
  SCENES[current].draw();
  requestAnimationFrame(frame);
}
resizeCanvases();
updateMoney();
go('menu');
requestAnimationFrame(frame);
})();
