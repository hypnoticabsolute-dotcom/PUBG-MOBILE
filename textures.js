// Realistik prosedural teksturalar (1-qism): yer, beton, g'isht, yog'och, tom, daraxt
// Har bir tekstura canvasda chiziladi — tashqi rasm fayllari kerak emas.

// Tasodifiy son [a..b] oralig'ida
function R(a, b) { return a + Math.random() * (b - a); }
// Massivdan tasodifiy element
function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

// Rangli dog'lar (ellipslar) — sirtga tabiiy notekislik beradi
function blotches(ctx, s, n, cols, minSz, maxSz, alpha) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = R(alpha * 0.5, alpha);
    ctx.fillStyle = pick(cols);
    const w = R(minSz, maxSz);
    ctx.beginPath();
    ctx.ellipse(Math.random() * s, Math.random() * s, w, w * R(0.5, 1), Math.random() * 3, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Mayda donachalar (qum, tosh, chang)
function speckle(ctx, s, n, cols, maxSz, alpha) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = R(alpha * 0.4, alpha);
    ctx.fillStyle = pick(cols);
    const w = R(1, maxSz);
    ctx.fillRect(Math.random() * s, Math.random() * s, w, w);
  }
  ctx.globalAlpha = 1;
}

// Yoriqlar (sinik chiziqlar)
function cracks(ctx, s, n, col, alpha) {
  ctx.strokeStyle = col; ctx.globalAlpha = alpha; ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    let x = Math.random() * s, y = Math.random() * s;
    ctx.beginPath(); ctx.moveTo(x, y);
    const steps = 3 + (Math.random() * 4 | 0);
    for (let k = 0; k < steps; k++) { x += R(-22, 22); y += R(-22, 22); ctx.lineTo(x, y); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// O'tloq (Erangel uslubidagi yashil yer): qatlamli dog'lar, quruq joylar, o't pichoqlari
function makeGrassTexture(repeat) {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#5c7f3e'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 320, ['#4e7034', '#6a8c46', '#77954e', '#86985a', '#5f7f3c'], 5, 22, 0.5);
    blotches(ctx, s, 70, ['#9a8f5e', '#a89a68'], 8, 26, 0.22); // quruq dog'lar
    blotches(ctx, s, 160, ['#6e5b3f', '#7d6a4a'], 2, 7, 0.35); // tuproq
    speckle(ctx, s, 2600, ['#46652e', '#7fae56', '#8fae5e', '#3c5c28'], 3, 0.6);
    ctx.lineWidth = 1;
    for (let i = 0; i < 4200; i++) { // o't pichoqlari
      ctx.strokeStyle = pick(['#3f6128', '#7fae56', '#a8bf7a', '#5d8a3e']);
      ctx.globalAlpha = R(0.35, 0.8);
      const x = Math.random() * s, y = Math.random() * s;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + R(-2, 2), y - R(3, 8)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, 260, ['#9a9a92', '#7c7c74'], 3, 0.7); // mayda toshlar
  }, repeat, repeat);
}

// Beton: dog'lar, yoriqlar va plita choklari
function makeGroundTexture(repeat) {
  const rep = repeat || 13;
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#8f8f87'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 420, ['#82827a', '#9c9c94', '#87877f', '#94948c'], 4, 18, 0.45);
    blotches(ctx, s, 46, ['#5f5f58', '#6a6a62'], 10, 34, 0.16); // kir dog'lar
    speckle(ctx, s, 5200, ['#74746c', '#a3a39b', '#6a6a64', '#b0b0a8'], 2.5, 0.55);
    cracks(ctx, s, 12, '#4c4c46', 0.55);
    ctx.strokeStyle = 'rgba(52,52,48,0.85)'; ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, s, s);
    ctx.beginPath();
    ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
    ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
    ctx.stroke();
  }, rep, rep);
}

// G'isht devor: har bir g'ishtning rangi alohida, ohak choklar, kir va yoriqlar
function makeWallTexture() {
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#9a938a'; ctx.fillRect(0, 0, s, s); // ohak
    const bw = s / 8, bh = s / 16;
    for (let row = 0; row < 16; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + off, y = row * bh;
        ctx.fillStyle = `rgb(${R(138, 178) | 0},${R(68, 96) | 0},${R(48, 72) | 0})`;
        ctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x + 2, y + 2, bw - 4, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x + 2, y + bh - 5, bw - 4, 3);
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,235,210,0.10)';
          ctx.fillRect(x + R(3, bw - 5), y + R(3, bh - 5), R(1, 3), R(1, 2));
        }
      }
    }
    blotches(ctx, s, 240, ['#6e6255', '#7d7264'], 4, 16, 0.14);
    cracks(ctx, s, 7, '#3a332c', 0.5);
    speckle(ctx, s, 1800, ['#5c554c', '#b5aa9c'], 2, 0.4);
  }, 4, 2);
}

// Yog'och quti: taxtalar, yog'och tolasi (grain), tugunlar, ramka va mixlar
function makeCrateTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#9a7a48'; ctx.fillRect(0, 0, s, s);
    const ph = s / 4;
    for (let p = 0; p < 4; p++) {
      const y = p * ph;
      ctx.fillStyle = `rgba(${R(120, 165) | 0},${R(88, 120) | 0},${R(48, 72) | 0},0.55)`;
      ctx.fillRect(0, y, s, ph);
      for (let i = 0; i < 22; i++) { // yog'och tolasi
        ctx.strokeStyle = pick(['rgba(110,80,40,0.4)', 'rgba(140,105,58,0.4)', 'rgba(90,64,30,0.35)']);
        ctx.lineWidth = R(0.6, 1.8);
        const gy = y + R(3, ph - 3);
        ctx.beginPath(); ctx.moveTo(0, gy);
        ctx.quadraticCurveTo(s / 2, gy + R(-4, 4), s, gy + R(-3, 3)); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(60,42,20,0.8)'; ctx.fillRect(0, y + ph - 2, s, 3); // taxta choki
    }
    for (let i = 0; i < 6; i++) { // tugunlar
      const x = R(20, s - 20), y = R(20, s - 20);
      for (let r = 7; r > 1; r -= 2) {
        ctx.strokeStyle = 'rgba(80,56,26,0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r, 0.3, 0, 7); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#6e5228'; ctx.lineWidth = 16; ctx.strokeRect(0, 0, s, s);
    ctx.lineWidth = 12; ctx.beginPath();
    ctx.moveTo(0, s); ctx.lineTo(s, 0); ctx.stroke();
    ctx.fillStyle = '#3a2c16';
    for (const [x, y] of [[10, 10], [s - 10, 10], [10, s - 10], [s - 10, s - 10], [s / 2, s / 2]]) {
      ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill();
    }
    speckle(ctx, s, 700, ['#7a5c30', '#b08c58'], 2, 0.4);
  }, 2, 1);
}

// Tom черепица: qator-qator plitkalar, soya chiziqlar, mox
function makeRoofTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#5e332b'; ctx.fillRect(0, 0, s, s);
    const bw = 42, bh = 32;
    for (let row = 0; row < s / bh + 1; row++) {
      const off = row % 2 ? bw / 2 : 0;
      for (let col = -1; col < s / bw + 1; col++) {
        const x = col * bw + off, y = row * bh;
        ctx.fillStyle = `rgb(${R(118, 168) | 0},${R(52, 78) | 0},${R(42, 62) | 0})`;
        ctx.fillRect(x + 1, y, bw - 2, bh);
        ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(x + 1, y, bw - 2, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(x + 1, y + bh - 5, bw - 2, 5);
        for (let k = 0; k < 6; k++) {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(x + R(2, bw - 4), y + R(2, bh - 6), R(1, 3), R(1, 2));
        }
      }
    }
    blotches(ctx, s, 60, ['#5d7038'], 3, 9, 0.25); // mox
    speckle(ctx, s, 900, ['#7a4638', '#96604c'], 2, 0.4);
  }, 6, 4);
}

// Daraxt po'stlog'i: vertikal tolalar va yoriqlar
function makeBarkTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#5d4630'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 240; i++) {
      ctx.strokeStyle = pick(['#4a3826', '#6e563c', '#3e2f20', '#7d6547', '#54402c']);
      ctx.globalAlpha = R(0.3, 0.7); ctx.lineWidth = R(1.5, 5);
      let x = Math.random() * s;
      ctx.beginPath(); ctx.moveTo(x, -4);
      for (let y = 0; y <= s; y += 32) { x += R(-4, 4); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 5; i++) { // tugunlar
      const x = R(20, s - 20), y = R(20, s - 20);
      for (let r = 9; r > 2; r -= 2.5) {
        ctx.strokeStyle = 'rgba(40,28,16,0.7)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.4, 0, 0, 7); ctx.stroke();
      }
    }
    speckle(ctx, s, 1200, ['#33261a', '#8a7154'], 2.5, 0.5);
  }, 2, 2);
}

// Barglar: qatlamli yashil dog'lar va mayda bargchalar
function makeLeafTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#3d6b2f'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 900, ['#2f5a26', '#4c7d38', '#5d8f42', '#35652b'], 3, 10, 0.55);
    for (let i = 0; i < 700; i++) { // bargchalar
      ctx.globalAlpha = R(0.4, 0.85);
      ctx.fillStyle = pick(['#7fb45e', '#8fc46e', '#6da34e', '#9cc47c']);
      ctx.beginPath();
      ctx.ellipse(Math.random() * s, Math.random() * s, R(2, 5), R(1, 2.5), Math.random() * 3, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, 900, ['#24471c', '#1e3d16'], 2.5, 0.6);
    blotches(ctx, s, 50, ['#8a7a3f'], 2, 5, 0.5); // quruq barglar
  }, 3, 2);
}
