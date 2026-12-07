/*
  Чипсклад — герой первого экрана: контейнер с открывающимися воротами.
  Реальный 3D (three.js) без моделей: корпус, гофра, створки, нутро склада.

  mount(el, opts) -> { open, close, toggle, toState, setProgress, resize, dispose, stats }
*/

import * as THREE from './three.module.min.js';

const DEG = Math.PI / 180;

/* ── размеры контейнера (40 футов) ────────────────────────────────────── */
const C = {
  len: 12.192,
  wit: 2.438,
  hei: 2.591,
  floorY: 0.17,
  openW: 2.34,
  openH: 2.27,
  openAngle: 96 * DEG,
  rib: 0.28,
  ribDepth: 0.032
};

const COL = {
  paint: '#D24A2C',
  rail: '#BE4028',
  steel: '#B7BCC0',
  rubber: '#1B1C1E',
  inner: '#D9D3C8',
  ply: '#C7A473',
  kraft: '#C2A47C',
  ground: '#8F877E'
};

/* ── утилиты ──────────────────────────────────────────────────────────── */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const rnd = (seed => () => ((seed = (seed * 16807) % 2147483647) / 2147483647))(20261208);

function hash2(x, y) {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  return (n & 0x3fffffff) / 0x3fffffff;
}

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function texture(src, { repeat = null, srgb = true, aniso = 4, clampEdge = false } = {}) {
  const t = new THREE.CanvasTexture(src);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = aniso;
  return t;
}

/* зерно поверх нарисованного: умножает цвет, а не заливает его */
function grain(ctx, w, h, amp, tint = [1, 1, 1]) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n = (hash2(x * 0.73, y * 0.73) * 0.6 + hash2(x * 0.19 + 7, y * 0.19 + 3) * 0.4) - 0.5;
      const f = 1 + n * amp;
      d[i] = clamp(d[i] * f * tint[0], 0, 255);
      d[i + 1] = clamp(d[i + 1] * f * tint[1], 0, 255);
      d[i + 2] = clamp(d[i + 2] * f * tint[2], 0, 255);
    }
  }
  ctx.putImageData(img, 0, 0);
}

/* ── процедурные текстуры ─────────────────────────────────────────────── */
/* Нормаль из карты высот: центральные разности, как в любом PBR-пайплайне. */
function normalFromHeight(height, strength = 1) {
  const w = height.width, h = height.height;
  const src = height.getContext('2d').getImageData(0, 0, w, h).data;
  const cv = canvas(w, h), ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      // z вверх, тангентное пространство
      let nx = -dx, ny = dy, nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      const i = (y * w + x) * 4;
      d[i] = (nx / len * 0.5 + 0.5) * 255;
      d[i + 1] = (ny / len * 0.5 + 0.5) * 255;
      d[i + 2] = (nz / len * 0.5 + 0.5) * 255;
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/* Асфальт: высота (щебень + трещины + пятна), альбедо, нормаль, шероховатость.
   Три масштаба: сантиметры (щебень), метры (пятна, заливки), метры (полосы). */
function asphaltMaps(size = 512) {
  const height = canvas(size, size);
  const hctx = height.getContext('2d');
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, size, size);

  // крупные пятна и заливки битумом
  for (let i = 0; i < 26; i++) {
    const x = rnd() * size, y = rnd() * size, r = 30 + rnd() * 120;
    const g = hctx.createRadialGradient(x, y, 0, x, y, r);
    const up = rnd() > 0.55;
    g.addColorStop(0, up ? 'rgba(150,150,150,.45)' : 'rgba(96,96,96,.5)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = g; hctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // мелкий щебень
  const img = hctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const n = hash2(x * 0.83, y * 0.83) * 0.6 + hash2(x * 0.23 + 5, y * 0.23 + 9) * 0.4;
      const v = 128 + (n - 0.5) * 150;
      d[i] = d[i + 1] = d[i + 2] = clamp(v, 20, 235);
    }
  }
  hctx.putImageData(img, 0, 0);
  // трещины
  hctx.strokeStyle = 'rgba(40,40,40,.85)';
  for (let i = 0; i < 10; i++) {
    hctx.lineWidth = 1 + rnd() * 1.5;
    let x = rnd() * size, y = rnd() * size;
    hctx.beginPath(); hctx.moveTo(x, y);
    for (let k = 0; k < 8; k++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.5) * 70; hctx.lineTo(x, y); }
    hctx.stroke();
  }

  const hdata = height.getContext('2d').getImageData(0, 0, size, size).data;

  // альбедо: тёмный асфальт, светлее на щебне, темнее в битуме
  const albedo = canvas(size, size);
  const actx = albedo.getContext('2d');
  const aimg = actx.createImageData(size, size);
  const ad = aimg.data;
  for (let i = 0; i < size * size; i++) {
    const hv = hdata[i * 4] / 255;
    const base = 96 + hv * 34;                    // sRGB ~0.37–0.5
    ad[i * 4] = base * 1.04;
    ad[i * 4 + 1] = base * 1.0;
    ad[i * 4 + 2] = base * 0.94;
    ad[i * 4 + 3] = 255;
  }
  actx.putImageData(aimg, 0, 0);
  grain(actx, size, size, 0.18, [1.01, 1.0, 0.96]);

  // шероховатость: гладкие залитые пятна, шершавый щебень, блеск от наката
  const rough = canvas(size, size);
  const rctx = rough.getContext('2d');
  const rimg = rctx.createImageData(size, size);
  const rd = rimg.data;
  for (let i = 0; i < size * size; i++) {
    const hv = hdata[i * 4] / 255;
    const v = 0.80 + (1 - hv) * 0.14;             // ямы/заливки глаже
    const g = v * 255;
    rd[i * 4] = rd[i * 4 + 1] = rd[i * 4 + 2] = g;
    rd[i * 4 + 3] = 255;
  }
  rctx.putImageData(rimg, 0, 0);

  return { albedo, normal: normalFromHeight(height, 2.4), rough };
}

/* Бетон площадки: плиты со швами, подтёки, сколы. */
function concreteMaps(size = 512) {
  const height = canvas(size, size);
  const hctx = height.getContext('2d');
  hctx.fillStyle = '#8c8c8c';
  hctx.fillRect(0, 0, size, size);
  const img = hctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const x = i % size, y = (i / size) | 0;
    const n = hash2(x * 0.41, y * 0.41) * 0.7 + hash2(x * 0.11, y * 0.11) * 0.3;
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 138 + (n - 0.5) * 26;
  }
  hctx.putImageData(img, 0, 0);
  // швы плит
  hctx.strokeStyle = 'rgba(40,40,40,.9)';
  hctx.lineWidth = 6;
  hctx.beginPath(); hctx.moveTo(0, size / 2); hctx.lineTo(size, size / 2); hctx.stroke();
  hctx.beginPath(); hctx.moveTo(size / 2, 0); hctx.lineTo(size / 2, size); hctx.stroke();

  const albedo = canvas(size, size);
  const actx = albedo.getContext('2d');
  actx.fillStyle = '#8c867e';
  actx.fillRect(0, 0, size, size);
  grain(actx, size, size, 0.12, [1, 0.995, 0.965]);
  for (let i = 0; i < 240; i++) {
    const x = rnd() * size, y = rnd() * size, r = 1 + rnd() * 8;
    const v = rnd() > 0.4 ? 120 : 175;
    actx.fillStyle = `rgba(${v},${v * 0.98},${v * 0.95},${0.08 + rnd() * 0.14})`;
    actx.beginPath(); actx.arc(x, y, r, 0, 7); actx.fill();
  }
  actx.strokeStyle = 'rgba(120,112,104,.55)';
  actx.lineWidth = 3;
  actx.beginPath(); actx.moveTo(0, size / 2); actx.lineTo(size, size / 2); actx.stroke();
  actx.beginPath(); actx.moveTo(size / 2, 0); actx.lineTo(size / 2, size); actx.stroke();

  const rough = canvas(size, size);
  const rctx = rough.getContext('2d');
  rctx.fillStyle = '#dedede';
  rctx.fillRect(0, 0, size, size);
  grain(rctx, size, size, 0.08);

  return { albedo, normal: normalFromHeight(height, 1.6), rough };
}

function plyTexture(size = 512) {
  const c = canvas(size, size), ctx = c.getContext('2d');
  ctx.fillStyle = COL.ply; ctx.fillRect(0, 0, size, size);
  grain(ctx, size, size, 0.16, [1, 0.96, 0.88]);
  const planks = 7, ph = size / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctx.fillStyle = `rgba(${120 + rnd() * 30},${92 + rnd() * 24},${58 + rnd() * 20},.1)`;
    ctx.fillRect(0, y, size, ph);
    ctx.strokeStyle = 'rgba(70,52,32,.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(size, y); ctx.stroke();
  }
  for (let i = 0; i < 500; i++) {
    const y = rnd() * size, x = rnd() * size, len = 20 + rnd() * 120;
    ctx.strokeStyle = `rgba(${96 + rnd() * 50},${74 + rnd() * 36},${46 + rnd() * 26},${0.05 + rnd() * 0.1})`;
    ctx.lineWidth = 0.6 + rnd() * 1.1;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + len * 0.4, y + (rnd() - 0.5) * 3, x + len * 0.7, y + (rnd() - 0.5) * 3, x + len, y);
    ctx.stroke();
  }
  return c;
}

function innerWallTexture(w = 1024, h = 512) {
  const c = canvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = COL.inner; ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 0.04, [1, 0.995, 0.975]);
  for (let x = 0; x < w; x += w / 8) {
    ctx.strokeStyle = 'rgba(150,143,132,.24)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + 2.5, 0); ctx.lineTo(x + 2.5, h); ctx.stroke();
  }
  const g = ctx.createLinearGradient(0, h * 0.62, 0, h);
  g.addColorStop(0, 'rgba(120,110,96,0)');
  g.addColorStop(1, 'rgba(120,110,96,.14)');
  ctx.fillStyle = g; ctx.fillRect(0, h * 0.62, w, h * 0.38);
  return c;
}

function doorSkinTexture(w = 1024, h = 1024, base = COL.paint) {
  const c = canvas(w, h), ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 0.1, [1.02, 0.92, 0.88]);
  for (let i = 0; i < 90; i++) {
    const x = rnd() * w, len = 60 + rnd() * h * 0.7, y = rnd() * h * 0.4;
    const g = ctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, 'rgba(60,26,16,0)');
    g.addColorStop(0.4, `rgba(60,26,16,${0.03 + rnd() * 0.05})`);
    g.addColorStop(1, 'rgba(60,26,16,0)');
    ctx.fillStyle = g; ctx.fillRect(x, y, 1 + rnd() * 4, len);
  }
  const g2 = ctx.createLinearGradient(0, h * 0.8, 0, h);
  g2.addColorStop(0, 'rgba(70,44,30,0)');
  g2.addColorStop(1, 'rgba(70,44,30,.26)');
  ctx.fillStyle = g2; ctx.fillRect(0, h * 0.8, w, h * 0.2);
  return c;
}

/* борт с ливреей; u=0 — сторона ворот */
function sideTexture(livery, pxPerM = 200, diag = false) {
  const w = Math.round(C.len * pxPerM), h = Math.round(C.hei * pxPerM);
  const c = canvas(w, h), ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#DC5533');
  grad.addColorStop(0.45, COL.paint);
  grad.addColorStop(1, '#B23F25');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 0.09, [1.01, 0.93, 0.89]);
  for (let i = 0; i < 34; i++) {
    const x = rnd() * w, bw = 10 + rnd() * 70;
    ctx.fillStyle = `rgba(${rnd() > 0.72 ? '255,205,180' : '92,40,26'},${0.008 + rnd() * 0.016})`;
    ctx.fillRect(x, 0, bw, h);
  }
  const g2 = ctx.createLinearGradient(0, h * 0.72, 0, h);
  g2.addColorStop(0, 'rgba(58,32,22,0)');
  g2.addColorStop(1, 'rgba(58,32,22,.32)');
  ctx.fillStyle = g2; ctx.fillRect(0, h * 0.72, w, h * 0.28);
  const g3 = ctx.createLinearGradient(0, 0, 0, h * 0.12);
  g3.addColorStop(0, 'rgba(40,18,12,.4)');
  g3.addColorStop(1, 'rgba(40,18,12,0)');
  ctx.fillStyle = g3; ctx.fillRect(0, 0, w, h * 0.12);

  if (diag) {
    const cols = ['#ff2d00', '#00c853', '#0033ff', '#ffd600'];
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = cols[i];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(i * w / 4, 0, w / 4, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#111';
      ctx.font = `700 ${Math.round(h * 0.4)}px sans-serif`;
      ctx.fillText(String(i), i * w / 4 + w * 0.03, h * 0.62);
    }
    return c;
  }

  if (livery) {
    const logoW = w * (5.45 / C.len);
    const logoH = logoW * livery.height / livery.width;
    const x = w * (1.75 / C.len);
    const y = h * (0.5 - 0.5 * logoH / h) + h * 0.03;
    ctx.globalAlpha = 0.97;
    ctx.drawImage(livery, x, y, logoW, logoH);
    ctx.globalAlpha = 1;
  }
  return c;
}

/* Краска борта: карта шероховатости и микронормаль. Краска не бывает
   однородной: у горизонтали пыль, у шва вода, на плоскости «апельсиновая корка». */
function paintMaps(w = 1024, h = 512) {
  const rough = canvas(w, h);
  const rctx = rough.getContext('2d');
  rctx.fillStyle = '#8a8a8a';
  rctx.fillRect(0, 0, w, h);
  const img = rctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n = hash2(x * 0.9, y * 0.9) * 0.5 + hash2(x * 0.13 + 3, y * 0.13 + 7) * 0.5;
      let v = 128 + (n - 0.5) * 46;
      // низ грязнее — шероховатость выше
      v += Math.pow(y / h, 3) * 40;
      d[i] = d[i + 1] = d[i + 2] = clamp(v, 30, 240);
    }
  }
  rctx.putImageData(img, 0, 0);
  // вертикальные потёки
  for (let i = 0; i < 40; i++) {
    const x = rnd() * w, len = h * (0.2 + rnd() * 0.6), y = rnd() * h * 0.4;
    const g = rctx.createLinearGradient(0, y, 0, y + len);
    g.addColorStop(0, 'rgba(210,210,210,0)');
    g.addColorStop(0.5, `rgba(210,210,210,${0.05 + rnd() * 0.1})`);
    g.addColorStop(1, 'rgba(210,210,210,0)');
    rctx.fillStyle = g;
    rctx.fillRect(x, y, 2 + rnd() * 6, len);
  }

  // высота для нормали: крупные вмятины + мелкая корка
  const height = canvas(Math.round(w / 2), Math.round(h / 2));
  const hctx = height.getContext('2d');
  hctx.fillStyle = '#808080';
  hctx.fillRect(0, 0, height.width, height.height);
  for (let i = 0; i < 60; i++) {
    const x = rnd() * height.width, y = rnd() * height.height, r = 6 + rnd() * 40;
    const g = hctx.createRadialGradient(x, y, 0, x, y, r);
    const up = rnd() > 0.5;
    g.addColorStop(0, up ? 'rgba(150,150,150,.25)' : 'rgba(100,100,100,.25)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    hctx.fillStyle = g;
    hctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const himg = hctx.getImageData(0, 0, height.width, height.height);
  const hd = himg.data;
  for (let i = 0; i < hd.length; i += 4) {
    const x = (i / 4) % height.width, y = ((i / 4) / height.width) | 0;
    const n = hash2(x * 1.7, y * 1.7) * 0.5 + hash2(x * 0.5, y * 0.5) * 0.5;
    const v = clamp(hd[i] + (n - 0.5) * 26, 0, 255);
    hd[i] = hd[i + 1] = hd[i + 2] = v;
  }
  hctx.putImageData(himg, 0, 0);

  return { rough, normal: normalFromHeight(height, 1.1) };
}

function envTexture() {
  const w = 512, h = 256, c = canvas(w, h), ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#9fb0c0');
  g.addColorStop(0.42, '#cfd8df');
  g.addColorStop(0.52, '#eef1f2');
  g.addColorStop(0.58, '#c9bfb2');
  g.addColorStop(1, '#6f675e');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const sx = w * 0.62, sy = h * 0.22, r = 52;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  sg.addColorStop(0, 'rgba(255,252,244,1)');
  sg.addColorStop(0.35, 'rgba(255,246,230,.7)');
  sg.addColorStop(1, 'rgba(255,240,220,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, r, 0, 7); ctx.fill();
  const t = texture(c, { srgb: true, clampEdge: true });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}

/* ── гофрированная панель в плоскости XY, лицом в +Z ──────────────────── */
function corrugatedPanel(len, hei, { pitch = C.rib, valley = 0.07, slope = 0.07, depth = C.ribDepth } = {}) {
  const period = 2 * valley + 2 * slope;
  const cols = [];
  for (let i = 0; ; i++) {
    const x0 = i * period;
    if (x0 > len + 1e-6) break;
    const pts = [[0, 0], [valley, 0], [valley + slope, depth], [2 * valley + slope, depth], [period, 0]];
    for (const [dx, dz] of pts) {
      const x = x0 + dx;
      if (x > len + 1e-6) continue;
      cols.push({ x, z: dz });
    }
  }
  const pos = [], uv = [];
  const half = len / 2;
  for (const { x, z } of cols) {
    const wx = x - half;
    pos.push(wx, 0, z, wx, hei, z);
    const u = x / len;
    uv.push(u, 0, u, 1);
  }
  const idx = [];
  for (let i = 0; i < cols.length - 1; i++) {
    const a = i * 2, b = a + 1, c2 = a + 2, d = a + 3;
    idx.push(a, c2, d, a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

function cylinder(r, h, mat, x = 0, y = 0, z = 0, seg = 8) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);
  m.position.set(x, y, z);
  return m;
}

/* ═══════════════════════════════════════════════════════════════════════ */
export function mount(el, opts = {}) {
  const reduced = opts.reducedMotion ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = (navigator.hardwareConcurrency || 8) <= 4 || /Mobi|Android/i.test(navigator.userAgent);

  const renderer = new THREE.WebGLRenderer({
    antialias: !lowPower,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPower ? 1.4 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // в HDR-пайплайне тон-маппинг считается в финальном проходе, иначе он применится дважды
  const usePost = !lowPower && renderer.capabilities.isWebGL2;
  renderer.toneMapping = usePost ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd9dde0, 120, 430);

  const camera = new THREE.PerspectiveCamera(24, 16 / 9, 0.1, 600);

  /* ── пост: HDR-таргет, блик, финальный проход с камерой ─────────────── */
  const POST = {
    enabled: usePost,
    rt: null, b1: null, b2: null,
    scene: new THREE.Scene(),
    cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad: null,
    exposure: 1.22,
    bloom: 0.055,
    grain: 0.014,
    vignette: 0.28,
    ca: 0.0016
  };

  if (POST.enabled) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    POST.quad = new THREE.Mesh(geo, null);
    POST.quad.frustumCulled = false;
    POST.scene.add(POST.quad);

    POST.bright = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, threshold: { value: 1.0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform float threshold; varying vec2 vUv;
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float k = max(0.0, l - threshold) / max(l, 1e-4);
          gl_FragColor = vec4(c * k, 1.0);
        }`,
      depthTest: false, depthWrite: false, toneMapped: false
    });

    POST.blur = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, dir: { value: new THREE.Vector2(1, 0) }, texel: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec2 dir; uniform vec2 texel; varying vec2 vUv;
        void main() {
          vec2 s = dir * texel;
          vec3 c = texture2D(tDiffuse, vUv).rgb * 0.2270270270;
          c += texture2D(tDiffuse, vUv + s * 1.3846153846).rgb * 0.3162162162;
          c += texture2D(tDiffuse, vUv - s * 1.3846153846).rgb * 0.3162162162;
          c += texture2D(tDiffuse, vUv + s * 3.2307692308).rgb * 0.0702702703;
          c += texture2D(tDiffuse, vUv - s * 3.2307692308).rgb * 0.0702702703;
          gl_FragColor = vec4(c, 1.0);
        }`,
      depthTest: false, depthWrite: false, toneMapped: false
    });

    POST.final = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tBloom: { value: null },
        exposure: { value: POST.exposure },
        bloom: { value: POST.bloom },
        grain: { value: POST.grain },
        vignette: { value: POST.vignette },
        ca: { value: POST.ca },
        time: { value: 0 },
        resolution: { value: new THREE.Vector2(1, 1) }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tScene; uniform sampler2D tBloom;
        uniform float exposure; uniform float bloom; uniform float grain; uniform float vignette; uniform float ca;
        uniform float time; uniform vec2 resolution;
        varying vec2 vUv;

        // ACES (Narkowicz) — та же кривая, что у рендерера, но в одном месте
        vec3 aces(vec3 x) {
          const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }
        vec3 toSRGB(vec3 c) {
          return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        }
        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 uv = vUv;
          // хроматическая аберрация: к краям сильнее, в центре ноль
          vec2 d = uv - 0.5;
          vec2 off = d * ca * dot(d, d) * 4.0;
          vec3 col;
          col.r = texture2D(tScene, uv + off).r;
          col.g = texture2D(tScene, uv).g;
          col.b = texture2D(tScene, uv - off).b;

          vec3 bl = texture2D(tBloom, uv).rgb;
          col += bl * bloom;

          col *= exposure;
          col = aces(col);

          // виньетка по косинусу, а не чёрный круг
          float vig = 1.0 - vignette * dot(d, d) * 1.35;
          col *= clamp(vig, 0.0, 1.0);

          // зерно: зависит от яркости, анимируется
          float g = hash(gl_FragCoord.xy + time * 60.0) - 0.5;
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          col += g * grain * (1.0 - lum * 0.7);

          col = toSRGB(clamp(col, 0.0, 1.0));

          // дизеринг 1 LSB — убирает полосы в небе
          float dither = hash(gl_FragCoord.xy * 1.37) - 0.5;
          col += dither / 255.0;

          gl_FragColor = vec4(col, 1.0);
        }`,
      depthTest: false, depthWrite: false, toneMapped: false
    });

    POST.quad.material = POST.bright;
  }

  function postResize(w, h) {
    if (!POST.enabled) return;
    const pr = renderer.getPixelRatio();
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr));
    if (!POST.rt) {
      POST.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
      POST.b1 = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), { type: THREE.HalfFloatType, depthBuffer: false });
      POST.b2 = new THREE.WebGLRenderTarget(Math.max(2, W >> 2), Math.max(2, H >> 2), { type: THREE.HalfFloatType, depthBuffer: false });
    } else {
      POST.rt.setSize(W, H);
      POST.b1.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2));
      POST.b2.setSize(Math.max(2, W >> 2), Math.max(2, H >> 2));
    }
    POST.final.uniforms.resolution.value.set(W, H);
  }

  let frameTime = 0;
  function renderFrame() {
    if (!POST.enabled) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }
    frameTime += 0.016;
    renderer.setRenderTarget(POST.rt);
    renderer.render(scene, camera);

    POST.quad.material = POST.bright;
    POST.bright.uniforms.tDiffuse.value = POST.rt.texture;
    renderer.setRenderTarget(POST.b1);
    renderer.render(POST.scene, POST.cam);

    POST.quad.material = POST.blur;
    POST.blur.uniforms.texel.value.set(1 / POST.b1.width, 1 / POST.b1.height);
    POST.blur.uniforms.tDiffuse.value = POST.b1.texture;
    POST.blur.uniforms.dir.value.set(1, 0);
    renderer.setRenderTarget(POST.b2);
    renderer.render(POST.scene, POST.cam);

    POST.blur.uniforms.tDiffuse.value = POST.b2.texture;
    POST.blur.uniforms.dir.value.set(0, 1);
    renderer.setRenderTarget(POST.b1);
    renderer.render(POST.scene, POST.cam);

    POST.quad.material = POST.final;
    POST.final.uniforms.tScene.value = POST.rt.texture;
    POST.final.uniforms.tBloom.value = POST.b1.texture;
    POST.final.uniforms.exposure.value = POST.exposure;
    POST.final.uniforms.time.value = frameTime;
    renderer.setRenderTarget(null);
    renderer.render(POST.scene, POST.cam);
  }

  /* ── небо и солнечный свет ───────────────────────────────────────────── */
  /* Небо задано калиброванно: зенит, горизонт, свечение вокруг солнца и
     дымка у горизонта. Той же функцией считается окружение для IBL, поэтому
     свет и картинка всегда согласованы, а экспозиция предсказуема. */
  const SUN_ELEV = 28 * DEG;
  const SUN_AZ = 33 * DEG;                       // от +X в сторону −Z
  const sunDir = new THREE.Vector3(
    Math.cos(SUN_ELEV) * Math.cos(SUN_AZ),
    Math.sin(SUN_ELEV),
    -Math.cos(SUN_ELEV) * Math.sin(SUN_AZ)
  ).normalize();

  const SKY = {
    zenith: new THREE.Color('#4276c4'),
    horizon: new THREE.Color('#dfe8ee'),
    ground: new THREE.Color('#6a6157'),
    glow: new THREE.Color('#fff1d6'),
    intensity: 1.0,
    glowPower: 7.0,
    glowStrength: 0.28,
    hazeHeight: 0.12
  };

  function skyColor(dir, out) {
    // вертикальный градиент: зенит -> горизонт
    const h = Math.max(0, dir.y);
    const t = Math.pow(h, 0.34);
    out.copy(SKY.horizon).lerp(SKY.zenith, t);
    // свечение вокруг солнца: широкий ореол + узкий
    const mu = Math.max(0, dir.dot(sunDir));
    const wide = Math.pow(mu, SKY.glowPower) * SKY.glowStrength;
    const tight = Math.pow(mu, 60) * 0.55;
    out.r += SKY.glow.r * (wide + tight);
    out.g += SKY.glow.g * (wide + tight);
    out.b += SKY.glow.b * (wide + tight);
    // дымка у горизонта, немного теплее и светлее
    const haze = 1 - Math.min(1, h / SKY.hazeHeight);
    out.lerp(SKY.horizon, haze * haze * 0.35);
    // ниже горизонта — свет, отражённый землёй
    if (dir.y < 0) out.lerp(SKY.ground, Math.min(1, -dir.y * 6));
    return out;
  }

  const skyMat = new THREE.ShaderMaterial({
    name: 'CalibratedSky',
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      zenith: { value: SKY.zenith.clone() },
      horizon: { value: SKY.horizon.clone() },
      ground: { value: SKY.ground.clone() },
      glow: { value: SKY.glow.clone() },
      sunDir: { value: sunDir.clone() },
      intensity: { value: SKY.intensity },
      glowPower: { value: SKY.glowPower },
      glowStrength: { value: SKY.glowStrength },
      hazeHeight: { value: SKY.hazeHeight }
    },
    vertexShader: 'varying vec3 vDir; void main() { vDir = normalize( ( modelMatrix * vec4( position, 1.0 ) ).xyz - cameraPosition ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: `
      uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground;
      uniform vec3 glow; uniform vec3 sunDir;
      uniform float intensity; uniform float glowPower; uniform float glowStrength; uniform float hazeHeight;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize( vDir );
        float h = max( 0.0, d.y );
        vec3 col = mix( horizon, zenith, pow( h, 0.34 ) );
        float mu = max( 0.0, dot( d, sunDir ) );
        float glowAmt = pow( mu, glowPower ) * glowStrength + pow( mu, 60.0 ) * 0.55;
        col += glow * glowAmt;
        float haze = 1.0 - min( 1.0, h / hazeHeight );
        col = mix( col, horizon, haze * haze * 0.35 );
        if ( d.y < 0.0 ) col = mix( col, ground, min( 1.0, -d.y * 6.0 ) );
        gl_FragColor = vec4( col * intensity, 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });

  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(320, 48, 24), skyMat);
  skyDome.frustumCulled = false;
  scene.add(skyDome);

  /* ── IBL: equirect-текстура из той же функции, PMREM ────────────────── */
  function envCanvas(w = 512, h = 256) {
    const cv = canvas(w, h);
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const dir = new THREE.Vector3();
    const col = new THREE.Color();
    for (let y = 0; y < h; y++) {
      const alt = (0.5 - (y + 0.5) / h) * Math.PI;      // +π/2 сверху
      const ca = Math.cos(alt), sa = Math.sin(alt);
      for (let x = 0; x < w; x++) {
        const az = ((x + 0.5) / w) * Math.PI * 2 - Math.PI;
        dir.set(Math.cos(az) * ca, sa, Math.sin(az) * ca);
        skyColor(dir, col);
        // linear -> sRGB для canvas: PMREM ожидает обычную sRGB-картинку
        const i = (y * w + x) * 4;
        d[i] = Math.min(255, Math.pow(Math.min(1, col.r / 1.0), 1 / 2.2) * 255);
        d[i + 1] = Math.min(255, Math.pow(Math.min(1, col.g / 1.0), 1 / 2.2) * 255);
        d[i + 2] = Math.min(255, Math.pow(Math.min(1, col.b / 1.0), 1 / 2.2) * 255);
        d[i + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  const envTex = texture(envCanvas(512, 256), { srgb: true, clampEdge: true, aniso: 4 });
  envTex.mapping = THREE.EquirectangularReflectionMapping;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envTex);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.15;
  pmrem.dispose();
  envTex.dispose();

  /* ── солнце ─────────────────────────────────────────────────────────── */
  const sun = new THREE.DirectionalLight(0xfff0d6, 3.3);
  sun.position.copy(sunDir).multiplyScalar(26);
  sun.target.position.set(1.5, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
  sun.shadow.camera.near = 3;
  sun.shadow.camera.far = 62;
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 7.5;
  sun.shadow.camera.bottom = -7.5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.028;
  scene.add(sun);
  scene.add(sun.target);

  // чуть голубого «неба в тени» там, куда IBL не достаёт (нутро)
  const skyFill = new THREE.DirectionalLight(0xcfe0ee, 0.22);
  skyFill.position.set(-8, 7, 9);
  scene.add(skyFill);

  /* ── земля ──────────────────────────────────────────────────────────── */
  const groundMaps = asphaltMaps(lowPower ? 256 : 512);
  const groundMat = new THREE.MeshStandardMaterial({
    map: texture(groundMaps.albedo, { repeat: [30, 30], aniso: 8 }),
    normalMap: texture(groundMaps.normal, { repeat: [30, 30], srgb: false, aniso: 8 }),
    roughnessMap: texture(groundMaps.rough, { repeat: [30, 30], srgb: false, aniso: 4 }),
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 1.0, metalness: 0
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(760, 760), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const padMaps = concreteMaps(lowPower ? 256 : 512);
  const padMat = new THREE.MeshStandardMaterial({
    map: texture(padMaps.albedo, { repeat: [3, 2], aniso: 8 }),
    normalMap: texture(padMaps.normal, { repeat: [3, 2], srgb: false, aniso: 8 }),
    roughnessMap: texture(padMaps.rough, { repeat: [3, 2], srgb: false, aniso: 4 }),
    normalScale: new THREE.Vector2(0.6, 0.6),
    roughness: 1.0, metalness: 0
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 7.6), padMat);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0.3, 0.012, 0);
  pad.receiveShadow = true;
  scene.add(pad);

  {
    const cc = canvas(256, 128), cx = cc.getContext('2d');
    const g = cx.createRadialGradient(128, 64, 4, 128, 64, 120);
    g.addColorStop(0, 'rgba(30,24,19,.82)');
    g.addColorStop(0.55, 'rgba(30,24,19,.42)');
    g.addColorStop(1, 'rgba(30,24,19,0)');
    cx.fillStyle = g;
    cx.save(); cx.scale(1, 0.5); cx.translate(0, 64); cx.beginPath(); cx.arc(128, 64, 120, 0, 7); cx.fill(); cx.restore();
    const sm = new THREE.MeshBasicMaterial({ map: texture(cc, { clampEdge: true }), transparent: true, depthWrite: false, opacity: 1 });
    const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 8.5), sm);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(-1.6, 0.018, 1.1);
    scene.add(shadowPlane);
  }

  const lineMat = new THREE.MeshStandardMaterial({ color: 0xd3ad38, roughness: 0.82 });
  const line1 = new THREE.Mesh(new THREE.PlaneGeometry(15, 0.13), lineMat);
  line1.rotation.x = -Math.PI / 2;
  line1.position.set(0.4, 0.02, 5.1);
  scene.add(line1);
  const line2 = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 6.6), lineMat);
  line2.rotation.x = -Math.PI / 2;
  line2.position.set(7.8, 0.02, 1.9);
  scene.add(line2);

  /* ── корпус ─────────────────────────────────────────────────────────── */
  const container = new THREE.Group();
  scene.add(container);

  const paintMat = new THREE.MeshStandardMaterial({ color: COL.paint, roughness: 0.55, metalness: 0.22 });
  const railMat = new THREE.MeshStandardMaterial({ color: COL.rail, roughness: 0.42, metalness: 0.28 });
  const steelMat = new THREE.MeshStandardMaterial({ color: COL.steel, roughness: 0.3, metalness: 0.95 });
  const darkMat = new THREE.MeshStandardMaterial({ color: COL.rubber, roughness: 0.72, metalness: 0.15 });

  const L = C.len, W = C.wit, H = C.hei;
  const halfL = L / 2, halfW = W / 2;

  const paint = paintMaps(lowPower ? 512 : 1024, lowPower ? 256 : 512);
  const paintRough = texture(paint.rough, { repeat: [4, 1], srgb: false, aniso: 4 });
  const paintNormal = texture(paint.normal, { repeat: [4, 1], srgb: false, aniso: 4 });

  const sideTex = texture(sideTexture(opts.livery, lowPower ? 150 : 176, opts.diag), { clampEdge: true, aniso: 8 });
  const sideMat = new THREE.MeshStandardMaterial({
    map: sideTex,
    roughnessMap: paintRough,
    normalMap: paintNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 1.0, metalness: 0.06, side: THREE.DoubleSide
  });
  const plainTex = texture(doorSkinTexture(768, 768), { clampEdge: true, aniso: 4 });
  const plainMat = new THREE.MeshStandardMaterial({
    map: plainTex,
    roughnessMap: paintRough,
    normalMap: paintNormal,
    normalScale: new THREE.Vector2(0.3, 0.3),
    roughness: 1.0, metalness: 0.06, side: THREE.DoubleSide
  });

  const wallGeo = corrugatedPanel(L - 0.34, H - 0.44);

  const wallZ = new THREE.Mesh(wallGeo, sideMat);
  wallZ.position.set(0, 0.27, -halfW);
  wallZ.rotation.y = Math.PI;
  wallZ.castShadow = true;
  wallZ.receiveShadow = true;
  container.add(wallZ);

  const wallP = new THREE.Mesh(wallGeo.clone(), plainMat);
  wallP.position.set(0, 0.27, halfW);
  wallP.castShadow = true;
  wallP.receiveShadow = true;
  container.add(wallP);

  const rearGeo = corrugatedPanel(W - 0.3, H - 0.44);
  const rear = new THREE.Mesh(rearGeo, plainMat);
  rear.position.set(-halfL + 0.02, 0.27, 0);
  rear.rotation.y = -Math.PI / 2;
  rear.castShadow = true;
  rear.receiveShadow = true;
  container.add(rear);

  /* рама */
  const rig = new THREE.Group();
  container.add(rig);
  const postW = 0.17;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = box(postW, H, postW, railMat, sx * (halfL - postW / 2), H / 2, sz * (halfW - postW / 2));
      post.castShadow = true;
      rig.add(post);
      for (const y of [0.1, H - 0.1]) {
        const cast = box(0.19, 0.2, 0.19, railMat, sx * (halfL - 0.095), y, sz * (halfW - 0.095));
        cast.castShadow = true;
        rig.add(cast);
      }
    }
  }
  for (const sz of [-1, 1]) {
    const top = box(L - 0.1, 0.13, 0.14, railMat, 0, H - 0.065, sz * (halfW - 0.07));
    top.castShadow = true;
    rig.add(top);
    const bot = box(L - 0.1, 0.15, 0.13, railMat, 0, 0.21, sz * (halfW - 0.07));
    bot.castShadow = true;
    rig.add(bot);
  }
  for (const sx of [-1, 1]) {
    const top = box(0.14, 0.13, W - 0.1, railMat, sx * (halfL - 0.07), H - 0.065, 0);
    top.castShadow = true;
    rig.add(top);
    const bot = box(0.14, 0.15, W - 0.1, railMat, sx * (halfL - 0.07), 0.21, 0);
    bot.castShadow = true;
    rig.add(bot);
  }
  const roofMat = new THREE.MeshStandardMaterial({ color: '#C94830', roughness: 0.55, metalness: 0.25 });
  const roof = box(L - 0.1, 0.07, W - 0.1, roofMat, 0, H - 0.02, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  rig.add(roof);
  rig.add(box(L - 0.1, 0.15, W - 0.12, new THREE.MeshStandardMaterial({ color: '#2c2c2d', roughness: 0.9 }), 0, 0.1, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-0.55, 0.55]) {
      rig.add(box(0.9, 0.15, 0.26, darkMat, sx * 2.2, 0.15, sz));
    }
  }

  /* ── нутро ──────────────────────────────────────────────────────────── */
  const interior = new THREE.Group();
  container.add(interior);
  const innerY0 = C.floorY, innerY1 = H - 0.15;
  const iw = W - 0.1;

  const iWallMat = new THREE.MeshStandardMaterial({
    map: texture(innerWallTexture(1024, 512), { clampEdge: true }),
    roughness: 0.85, metalness: 0, side: THREE.DoubleSide
  });
  const floorMat = new THREE.MeshStandardMaterial({ map: texture(plyTexture(512), { repeat: [4, 1] }), roughness: 0.8 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#F2EDE4', roughness: 0.9 });

  const f = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.2, iw), floorMat);
  f.rotation.x = -Math.PI / 2;
  f.position.set(0, innerY0 + 0.002, 0);
  f.receiveShadow = true;
  interior.add(f);

  for (const sz of [-1, 1]) {
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.2, innerY1 - innerY0), iWallMat);
    wm.position.set(0, (innerY1 + innerY0) / 2, sz * (iw / 2 - 0.005));
    wm.receiveShadow = true;
    interior.add(wm);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12, innerY1 - innerY0), iWallMat);
  back.position.set(-halfL + 0.13, (innerY1 + innerY0) / 2, 0);
  back.rotation.y = Math.PI / 2;
  back.receiveShadow = true;
  interior.add(back);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.2, iw), ceilMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, innerY1 - 0.01, 0);
  interior.add(ceil);
  for (let i = 0; i < 22; i++) {
    interior.add(box((L - 0.3) / 22 - 0.05, 0.05, iw - 0.06, ceilMat, -halfL + 0.3 + (i + 0.5) * (L - 0.3) / 22, innerY1 - 0.045, 0));
  }

  /* светильники и свет */
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false });
  for (const x of [-1.8, -4.9, -8.0]) {
    for (const z of [-0.5, 0.5]) interior.add(box(1.0, 0.035, 0.08, lampMat, x, innerY1 - 0.15, z));
    const pl = new THREE.PointLight(0xfff1de, lowPower ? 6.5 : 8, 10, 2);
    pl.position.set(x, innerY1 - 0.3, 0);
    interior.add(pl);
  }
  // свет у самого проёма: видно, что внутри светло
  const spill = new THREE.PointLight(0xfff2e0, 5.0, 7, 2);
  spill.position.set(halfL - 1.2, 2.0, 0);
  interior.add(spill);

  /* стеллажи и коробки: основная начинка у проёма, чтобы её было видно */
  const shelfMat = new THREE.MeshStandardMaterial({ color: '#53565b', roughness: 0.55, metalness: 0.45 });
  const deckMat = new THREE.MeshStandardMaterial({ color: '#c6c3bb', roughness: 0.85 });
  const cartons = [];
  const crates = [];
  const racks = [
    { x0: 4.5, x1: 0.9, z: -(iw / 2 - 0.4) },  // ближний стеллаж у дальней стены
    { x0: 4.5, x1: 2.2, z: iw / 2 - 0.4 }      // короткий у ближней
  ];
  for (const r of racks) {
    const n = Math.max(2, Math.round(Math.abs(r.x1 - r.x0) / 1.5));
    for (let k = 0; k <= n; k++) {
      const x = lerp(r.x0, r.x1, k / n);
      interior.add(box(0.06, 2.15, 0.06, shelfMat, x, innerY0 + 1.07, r.z + 0.19));
      interior.add(box(0.06, 2.15, 0.06, shelfMat, x, innerY0 + 1.07, r.z - 0.19));
    }
    for (const y of [0.58, 1.08, 1.58, 2.0]) {
      interior.add(box(Math.abs(r.x1 - r.x0) + 0.08, 0.03, 0.44, deckMat, (r.x0 + r.x1) / 2, innerY0 + y, r.z));
    }
    for (let k = 0; k < 3; k++) {
      const shelfY = [0.58, 1.08, 1.58][k % 3];
      for (let j = 0; j < 3; j++) {
        const hgt = 0.2 + rnd() * 0.14;
        const x = lerp(r.x0 - 0.12, r.x1 + 0.16, j / 2);
        if (rnd() > 0.82) { crates.push({ x, y: innerY0 + shelfY + 0.16, z: r.z }); continue; }
        cartons.push({ x, y: innerY0 + shelfY + 0.015 + hgt / 2, z: r.z, w: 0.3 + rnd() * 0.14, h: hgt, d: 0.34 + rnd() * 0.06, rot: 0 });
      }
    }
  }
  // коробки на полу у проёма
  for (let i = 0; i < 3; i++) {
    const hgt = 0.42 + rnd() * 0.12;
    cartons.push({ x: 3.1 + (i % 2) * 0.5, y: innerY0 + (i < 2 ? hgt / 2 : hgt * 1.5), z: iw / 2 - 0.48, w: 0.56, h: hgt, d: 0.46, rot: 0 });
  }
  const cartonMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: COL.kraft, roughness: 0.93 }),
    cartons.length
  );
  const dummy = new THREE.Object3D();
  cartons.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(0, c.rot, 0);
    dummy.scale.set(c.w, c.h, c.d);
    dummy.updateMatrix();
    cartonMesh.setMatrixAt(i, dummy.matrix);
    cartonMesh.setColorAt(i, new THREE.Color().setHSL(0.09, 0.22 + rnd() * 0.1, 0.56 + rnd() * 0.1));
  });
  cartonMesh.castShadow = true;
  cartonMesh.receiveShadow = true;
  interior.add(cartonMesh);

  const crateMat = new THREE.MeshStandardMaterial({ color: '#33576f', roughness: 0.68 });
  for (const p of crates) {
    interior.add(box(0.42, 0.3, 0.34, crateMat, p.x, p.y, p.z));
  }

  const palMat = new THREE.MeshStandardMaterial({ color: '#9c7c4f', roughness: 0.94 });
  for (let i = 0; i < 4; i++) {
    interior.add(box(1.15, 0.04, 0.75, palMat, 3.6, innerY0 + 0.05 + i * 0.115, -0.6));
  }
  for (let i = 0; i < 4; i++) {
    const hgt = 0.5 + rnd() * 0.2;
    cartons.push({ x: -2.6 - (i % 2) * 0.7, y: innerY0 + (i < 2 ? hgt / 2 : hgt * 1.5), z: -0.72, w: 0.62, h: hgt, d: 0.5, rot: 0 });
  }

  // катушки-рулоны у стены
  const rollMat = new THREE.MeshStandardMaterial({ color: '#8f9aa6', roughness: 0.9 });
  for (const p of [[1.9, 0.32, -0.86], [1.45, 0.3, -0.86]]) {
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.9, 12), rollMat);
    roll.rotation.z = Math.PI / 2;
    roll.position.set(p[0], innerY0 + p[1], p[2]);
    interior.add(roll);
  }

  if (opts.logoInk) {
    const t = new THREE.CanvasTexture(opts.logoInk);
    t.colorSpace = THREE.SRGBColorSpace;
    // вывеска на дальней стене
    const wL = 2.4, hL = wL * opts.logoInk.height / opts.logoInk.width;
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(wL, hL),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.16, depthWrite: false })
    );
    logo.position.set(-halfL + 0.145, 1.75, 0);
    logo.rotation.y = Math.PI / 2;
    interior.add(logo);

    // вывеска у входа на внутренней стене — её видно в проёме
    const boardW = 1.16, boardH = 0.5;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(boardW, boardH),
      new THREE.MeshStandardMaterial({ color: '#F3F0E9', roughness: 0.85 })
    );
    board.position.set(4.05, 1.66, iw / 2 - 0.012);
    board.rotation.y = Math.PI;
    interior.add(board);
    const bw = 0.92, bh = bw * opts.logoInk.height / opts.logoInk.width;
    const innerLogo = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, bh),
      new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, toneMapped: true })
    );
    innerLogo.position.set(4.05, 1.68, iw / 2 - 0.02);
    innerLogo.rotation.y = Math.PI;
    interior.add(innerLogo);
  }

  /* ── ворота ─────────────────────────────────────────────────────────── */
  const doorLeafW = C.openW / 2;
  const doorGroup = new THREE.Group();
  container.add(doorGroup);

  const leafTex = texture(doorSkinTexture(768, 768, '#CE4A2D'), { clampEdge: true, aniso: 8 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    roughnessMap: paintRough,
    normalMap: paintNormal,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughness: 1.0, metalness: 0.1
  });
  const leafBackMat = new THREE.MeshStandardMaterial({ color: '#BEBAB2', roughness: 0.8, metalness: 0.3 });

  function leafSkin(w, h) {
    const g = corrugatedPanel(w, h, { pitch: 0.36, valley: 0.1, slope: 0.06, depth: 0.017 });
    g.rotateY(Math.PI / 2);
    return g;
  }

  function makeLeaf(side) {
    const g = new THREE.Group();
    const edgeZ = side < 0 ? doorLeafW : -doorLeafW;
    const midZ = edgeZ / 2;
    const skin = new THREE.Mesh(leafSkin(doorLeafW, C.openH), leafMat);
    skin.position.set(0, innerY0, midZ);
    skin.castShadow = true;
    skin.receiveShadow = true;
    g.add(skin);

    const innerFace = new THREE.Mesh(new THREE.PlaneGeometry(doorLeafW - 0.06, C.openH - 0.16), leafBackMat);
    innerFace.rotation.y = -Math.PI / 2;
    innerFace.position.set(-0.058, innerY0 + C.openH / 2, midZ);
    g.add(innerFace);
    // рёбра жёсткости с изнанки
    for (const y of [0.72, 1.32, 1.95]) {
      g.add(box(0.045, 0.09, doorLeafW - 0.12, new THREE.MeshStandardMaterial({ color: '#C2BFB8', roughness: 0.72, metalness: 0.35 }), -0.082, innerY0 + y, midZ));
    }
    g.add(box(0.028, C.openH - 0.14, 0.07, leafBackMat, -0.075, innerY0 + C.openH / 2, edgeZ + (side < 0 ? -0.06 : 0.06)));

    g.add(box(0.075, 0.1, doorLeafW, railMat, -0.02, innerY0 + C.openH - 0.04, midZ));
    g.add(box(0.075, 0.1, doorLeafW, railMat, -0.02, innerY0 + 0.04, midZ));
    g.add(box(0.075, C.openH, 0.1, railMat, -0.02, innerY0 + C.openH / 2, edgeZ + (side < 0 ? 0.05 : -0.05)));
    // уплотнитель на свободном краю и сверху
    g.add(box(0.02, C.openH - 0.06, 0.024, darkMat, 0.04, innerY0 + C.openH / 2, edgeZ + (side < 0 ? -0.012 : 0.012)));
    g.add(box(0.02, 0.024, doorLeafW, darkMat, 0.04, innerY0 + C.openH - 0.015, midZ));

    const rods = [];
    for (const dz of [0.23, doorLeafW - 0.15]) {
      const rodGroup = new THREE.Group();
      rodGroup.position.set(0, 0, side < 0 ? dz : -dz);
      const rod = cylinder(0.018, C.openH - 0.05, steelMat, 0.055, innerY0 + C.openH / 2, 0, 7);
      rod.castShadow = true;
      rodGroup.add(rod);
      for (const y of [0.44, 1.32, 2.16]) {
        rodGroup.add(box(0.032, 0.05, 0.07, darkMat, 0.078, innerY0 + y, 0));
      }
      const handle = new THREE.Group();
      handle.position.set(0.079, innerY0 + 1.02, 0);
      const bar = cylinder(0.015, 0.26, steelMat, 0, 0, 0.09, 6);
      bar.rotation.z = Math.PI / 2;
      handle.add(bar);
      handle.add(box(0.05, 0.06, 0.06, steelMat, 0, 0, 0));
      rodGroup.add(handle);
      rods.push({ group: rodGroup, handle });
      g.add(rodGroup);
    }
    for (const y of [0.44, 1.07, 1.74, 2.24]) {
      g.add(box(0.085, 0.12, 0.1, steelMat, 0.028, innerY0 + y, side < 0 ? 0.05 : -0.05));
    }
    return { group: g, rods, side };
  }

  const leftLeaf = makeLeaf(-1);
  leftLeaf.group.position.set(halfL - 0.018, 0, -C.openW / 2);
  doorGroup.add(leftLeaf.group);

  const rightLeaf = makeLeaf(1);
  rightLeaf.group.position.set(halfL - 0.018, 0, C.openW / 2);
  doorGroup.add(rightLeaf.group);

  const headerY = innerY0 + C.openH;
  const header = box(0.15, H - headerY - 0.03, C.openW + 0.06, railMat, halfL - 0.055, (headerY + H - 0.03) / 2, 0);
  header.castShadow = true;
  container.add(header);
  container.add(box(0.17, 0.1, C.openW + 0.06, railMat, halfL - 0.055, innerY0 - 0.05, 0));
  container.add(box(0.03, 0.03, C.openW, darkMat, halfL + 0.02, headerY - 0.012, 0));
  const jambMat = new THREE.MeshStandardMaterial({ color: '#C05A3E', roughness: 0.62, metalness: 0.2 });
  for (const sz of [-1, 1]) {
    container.add(box(0.16, C.openH, 0.07, jambMat, halfL - 0.08, innerY0 + C.openH / 2, sz * (C.openW / 2 + 0.035)));
  }

  /* ── окружение ──────────────────────────────────────────────────────── */
  const yard = new THREE.Group();
  scene.add(yard);
  const yardColors = ['#8d9295', '#4f6b78', '#7f4b3c', '#60676c', '#41545b', '#6d5a4b'];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: yardColors[i % yardColors.length], roughness: 0.82, metalness: 0.12 });
    const b = box(6.05, 2.59, 2.44, mat, 0, 0, 0);
    b.position.set(-13 - (i % 4) * 7.0, 1.3 + (i % 2) * 0.02, -24 - Math.floor(i / 4) * 3.4);
    b.rotation.y = Math.PI / 2 + (rnd() - 0.5) * 0.05;
    b.castShadow = true;
    b.receiveShadow = true;
    yard.add(b);
  }
  for (let i = 0; i < 6; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: yardColors[(i + 2) % yardColors.length], roughness: 0.85, metalness: 0.1 });
    const b = box(6.05, 2.59, 2.44, mat, 0, 0, 0);
    b.position.set(-4 + i * 7.2, 1.3, 26 + (i % 2) * 6);
    b.castShadow = true;
    yard.add(b);
  }

  const shedMat = new THREE.MeshStandardMaterial({ color: '#c3c8cb', roughness: 0.92 });
  const shed = box(20, 5.6, 10, shedMat, -56, 2.8, -16);
  shed.castShadow = true;
  yard.add(shed);
  yard.add(box(21, 0.4, 11, new THREE.MeshStandardMaterial({ color: '#93999d', roughness: 0.9 }), -56, 5.7, -16));
  // ограждение площадки
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#8d9296', roughness: 0.7, metalness: 0.4 });
  for (let i = 0; i < 9; i++) {
    yard.add(box(0.07, 2.1, 0.07, fenceMat, -22 + i * 2.6, 1.05, -13.5));
  }
  yard.add(box(23, 0.05, 0.05, fenceMat, -11.6, 1.95, -13.5));
  yard.add(box(23, 0.05, 0.05, fenceMat, -11.6, 1.05, -13.5));

  /* ── камера ─────────────────────────────────────────────────────────── */
  const view = {
    az: 25 * DEG,
    el: 1.6 * DEG,
    dist: 15,
    fov: 24,
    fillH: 0.38,
    focus: new THREE.Vector3(2.75, 1.2, 0)
  };
  const FOCUS_WIDE = new THREE.Vector3(2.75, 1.1, 0);
  const FOCUS_NARROW = new THREE.Vector3(6.02, 1.16, 0);

  let dist = view.dist;
  let az = view.az;

  const camDir = new THREE.Vector3();
  function placeCamera(progress) {
    const focus = view.focus;
    camDir.set(Math.cos(az), Math.tan(view.el), -Math.sin(az)).normalize();
    camera.position.copy(focus).addScaledVector(camDir, dist);
    camera.lookAt(focus.x, focus.y, focus.z);
  }

  function frame(w, h) {
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = view.fov;
    camera.updateProjectionMatrix();
    const tan = Math.tan(view.fov / 2 * DEG);
    if (aspect < 1.2) {
      // портрет: почти в лоб, глубже видно нутро; ливрею на сжатом борту убираем
      wallZ.material = plainMat;
      view.az = 18 * DEG;
      view.focus.copy(FOCUS_NARROW);
      const dHeight = (H + 0.36) / 0.4 / (2 * tan);
      const dDoor = (C.wit * Math.cos(view.az) / 0.97) / (2 * tan * aspect);
      return Math.max(dHeight, dDoor);
    }
    wallZ.material = sideMat;
    view.az = 25 * DEG;
    view.focus.copy(FOCUS_WIDE);
    // на низких ноутбучных экранах контейнер чуть мельче: под ним ещё текст
    const fillH = h < 820 ? 0.335 : view.fillH;
    const d = (H + 0.3) / fillH / (2 * tan);
    return d;
  }

  function setSize(w, h) {
    renderer.setSize(w, h, false);
    const d = frame(w, h);
    view.dist = d;
    dist = d;
    applyState(u);
    renderer.render(scene, camera);
  }

  /* ── анимация ───────────────────────────────────────────────────────── */
  const TOTAL = 3.6;
  let u = 0;
  let target = 0;
  let animFrom = 0, animTo = 0, animStart = 0, animDur = 1;
  let running = true;
  let last = performance.now();
  let started = performance.now();
  let firstFrame = true;
  let disposed = false;
  let frameCount = 0;

  function applyState(v) {
    const rodT = reduced ? 1 : smooth(clamp(v / 0.14, 0, 1));
    for (const leaf of [leftLeaf, rightLeaf]) {
      for (const r of leaf.rods) r.group.rotation.y = rodT * 92 * DEG;
    }
    const doorT = reduced ? 1 : easeInOut(clamp((v - 0.16) / 0.78, 0, 1));
    const ang = doorT * C.openAngle;
    leftLeaf.group.rotation.y = ang;
    rightLeaf.group.rotation.y = -ang;

    const camT = reduced ? 0 : easeOut(clamp(v / 0.9, 0, 1));
    dist = view.dist * (1 - 0.05 * camT);
    az = view.az * (1 - 0.16 * camT);
    placeCamera(v);
  }

  function tick() {
    if (!running) return;
    const now = performance.now();
    frameCount++;
    last = now;
    if (u !== target) {
      const p = clamp((now - animStart) / animDur, 0, 1);
      u = animFrom + (animTo - animFrom) * p;
      if (p >= 1) u = target;
    }
    applyState(u);
    if (!reduced && u > 0.985) {
      const t = (now - started) / 1000;
      camera.position.x += Math.sin(t * 0.29) * 0.012;
      camera.position.y += Math.sin(t * 0.43 + 1.1) * 0.007;
      camera.lookAt(view.focus);
    }
    renderer.render(scene, camera);
    if (firstFrame) { firstFrame = false; opts.onFirstFrame?.(); }
    requestAnimationFrame(tick);
  }

  let lastW = 0, lastH = 0;
  function resizeTo(w, h) {
    if (w < 2 || h < 2) return;
    if (Math.abs(w - lastW) < 1 && Math.abs(h - lastH) < 1) return;
    lastW = w; lastH = h;
    renderer.setSize(w, h, false);
    postResize(w, h);
    const d = frame(w, h);
    view.dist = d;
    dist = d;
    applyState(u);
    renderer.render(scene, camera);
  }

  const ro = new ResizeObserver(() => {
    const r = el.getBoundingClientRect();
    resizeTo(r.width, r.height);
  });
  window.addEventListener('orientationchange', () => {
    const r = el.getBoundingClientRect();
    lastW = lastH = 0;
    resizeTo(r.width, r.height);
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    running = false;
    ro.disconnect();
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of mats) {
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (v && v.isTexture) v.dispose();
        }
        m.dispose();
      }
    });
    renderer.dispose();
    renderer.domElement.remove();
  }

  const rect = el.getBoundingClientRect();
  lastW = Math.max(2, rect.width);
  lastH = Math.max(2, rect.height);
  renderer.setSize(lastW, lastH, false);
  postResize(lastW, lastH);
  {
    const d = frame(lastW, lastH);
    view.dist = d;
    dist = d;
  }
  applyState(0);
  renderer.render(scene, camera);
  last = performance.now();
  requestAnimationFrame(tick);

  if (opts.autoplay !== false) {
    started = performance.now();
    setTimeout(() => goTo(1), reduced ? 0 : 450);
  }

  function goTo(v) {
    if (v === target && u === target) return;
    animFrom = u;
    animTo = v;
    animStart = performance.now();
    animDur = Math.max(0.4, TOTAL * Math.abs(v - u) * (v > u ? 1 : 0.8)) * 1000;
    target = v;
  }

  return {
    open: () => goTo(1),
    close: () => goTo(0),
    toggle: () => goTo(target > 0.5 ? 0 : 1),
    get value() { return u; },
    sample(x, y) {
      renderer.render(scene, camera);
      const gl = renderer.getContext();
      const dpr = renderer.getPixelRatio();
      const buf = new Uint8Array(4);
      gl.readPixels(Math.round(x * dpr), Math.round((el.clientHeight - y) * dpr), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf);
      return [buf[0], buf[1], buf[2]];
    },
    tune(t = {}) {
      if (typeof t.sun === 'number') sun.intensity = t.sun;
      if (typeof t.fill === 'number') skyFill.intensity = t.fill;
      if (typeof t.env === 'number') scene.environmentIntensity = t.env;
      if (typeof t.exposure === 'number') { renderer.toneMappingExposure = t.exposure; POST.exposure = t.exposure; POST.final.uniforms.exposure.value = t.exposure; }
      if (typeof t.intensity === 'number') skyMat.uniforms.intensity.value = t.intensity;
      if (typeof t.skyElev === 'number') {
        const e = t.skyElev * DEG;
        sunDir.set(Math.cos(e) * Math.cos(SUN_AZ), Math.sin(e), -Math.cos(e) * Math.sin(SUN_AZ)).normalize();
        skyMat.uniforms.sunPosition.value.copy(sunDir);
        sun.position.copy(sunDir).multiplyScalar(26);
      }
      if (typeof t.exposure === 'number') renderer.toneMappingExposure = t.exposure;
      applyState(u);
      renderFrame();
    },
    get values() { return { sun: sun.intensity, env: scene.environmentIntensity, exposure: renderer.toneMappingExposure, sky: skyMat.uniforms.skyIntensity.value }; },
    setProgress(v) {
      u = clamp(v, 0, 1);
      target = u;
      animFrom = animTo = u;
      animDur = 1;
      applyState(u);
      renderer.render(scene, camera);
    },
    toState(open) {
      u = open ? 1 : 0;
      target = u;
      animFrom = animTo = u;
      animDur = 1;
      applyState(u);
      renderer.render(scene, camera);
    },
    setSize,
    resize() { const r = el.getBoundingClientRect(); lastW = lastH = 0; resizeTo(r.width, r.height); },
    dispose,
    debug: { camera, scene, wallZ, container },
    debugState: () => ({ u, target, animStart, animDur, now: performance.now(), frames: frameCount }),
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles })
  };
}


/* ── запуск на сайте: модуль подключается как <script type="module"> ──── */
const HOST_SELECTOR = '#hero3d';
let booted = false;

function loadImage(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function boot() {
  if (booted) return;
  booted = true;
  const host = document.querySelector(HOST_SELECTOR);
  if (!host) return;

  const probe = document.createElement('canvas');
  const gl = (() => {
    try { return probe.getContext('webgl2') || probe.getContext('webgl'); } catch (e) { return null; }
  })();
  if (!gl) {
    window.__hero3dFallback && window.__hero3dFallback();
    return;
  }
  if (window.__hero3dSoftwareGL) {
    window.__hero3dFallback && window.__hero3dFallback();
    return;
  }

  const base = 'assets/hero3d/';
  const [livery, logoInk] = await Promise.all([loadImage(base + 'livery.webp'), loadImage(base + 'logo-ink.webp')]);
  if (!host.isConnected) return;

  const scene = mount(host, {
    livery,
    logoInk,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    autoplay: false,
    onFirstFrame: () => {
      host.classList.add('on');
      window.__hero3dReady = true;
    }
  });
  window.__hero3d = scene;
  // первый рендер уже есть; открываем ворота, когда кадр показан
  requestAnimationFrame(() => {
    host.classList.add('on');
    scene.open();
  });
  // страховка: если сцена почему-то не нарисовалась за 4 с — оставляем постер
  setTimeout(() => {
    if (!window.__hero3dReady) {
      host.classList.remove('on');
      window.__hero3dFallback && window.__hero3dFallback();
    }
  }, 4000);
}

window.__hero3dBoot = boot;
if (window.__hero3dWanted) boot();
