// Realistik prosedural teksturalar (2-qism): qum, suv, asfalt, metall, kamo, yog'och, osmon
// Yordamchi funksiyalar (R, pick, blotches, speckle, cracks) textures.js da.

// Qum (sohil): mayda donachalar va toshchalar
function makeSandTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#cbb27f'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 220, ['#bfa26e', '#dcc491', '#c2a878'], 4, 14, 0.3);
    speckle(ctx, s, 5200, ['#bfa26e', '#dcc491', '#a98f5c', '#e8d5a5', '#8f7a52'], 2, 0.6);
    speckle(ctx, s, 160, ['#9a9a92', '#c9b8a8'], 3, 0.8); // toshchalar
  }, 90, 90);
}

// Suv (dengiz): to'lqin chiziqlari va quyosh yaltiroqlari
function makeWaterTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#2e6ea6'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 140, ['#245a86', '#3578b2'], 6, 18, 0.3);
    for (let i = 0; i < 300; i++) { // to'lqin chiziqlari
      ctx.strokeStyle = pick(['#3f83bd', '#5b9bd0', '#2a6396', '#7fb2dd']);
      ctx.globalAlpha = R(0.2, 0.5); ctx.lineWidth = R(1, 2.5);
      const x = Math.random() * s, y = Math.random() * s, len = R(12, 52);
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y + R(-3, 3), x + len, y + R(-2, 2)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, 1400, ['#ffffff', '#bfe0f5'], 1.8, 0.35);
  }, 36, 36);
}

// Asfalt (yo'l): mayda tosh donachalari va yoriqlar
function makeAsphaltTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#4a4a48'; ctx.fillRect(0, 0, s, s);
    blotches(ctx, s, 200, ['#3f3f3d', '#555553', '#454542'], 4, 14, 0.35);
    speckle(ctx, s, 6000, ['#3c3c3a', '#585856', '#666662', '#2f2f2d', '#74746e'], 2, 0.6);
    cracks(ctx, s, 10, '#2c2c2a', 0.6);
  }, 2, 14);
}

// Gofrirovka metall (baza tomlari): qovurg'alar va zang oqimlari
function makeCorrugatedTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#6a705f'; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 32) {
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, 0, 4, s);
      ctx.fillStyle = 'rgba(0,0,0,0.26)'; ctx.fillRect(x + 14, 0, 6, s);
      ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(x + 24, 0, 8, s);
    }
    for (let i = 0; i < 42; i++) { // zang oqimlari
      ctx.fillStyle = `rgba(122,74,44,${R(0.12, 0.3)})`;
      ctx.fillRect(Math.random() * s, Math.random() * s * 0.5, R(2, 6), R(24, 110));
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, s / 2 - 2, s, 4);
    speckle(ctx, s, 1600, ['#565c4c', '#7d8471', '#4a4f42'], 2, 0.5);
  }, 3, 1);
}

// Yuk konteyneri: gofrirovka, zang, tirnalishlar, pastki kir
function makeContainerTexture(color) {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 24) { // qovurg'alar
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x, 0, 3, s);
      ctx.fillStyle = 'rgba(0,0,0,0.24)'; ctx.fillRect(x + 10, 0, 5, s);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(0, 0, s, 10); ctx.fillRect(0, s - 12, s, 12);
    for (let i = 0; i < 34; i++) { // zang oqimlari
      ctx.fillStyle = `rgba(110,66,38,${R(0.15, 0.35)})`;
      ctx.fillRect(Math.random() * s, 0, R(2, 5), R(20, 130));
    }
    for (let i = 0; i < 46; i++) { // tirnalishlar
      ctx.strokeStyle = `rgba(255,255,255,${R(0.08, 0.2)})`; ctx.lineWidth = 1;
      const x = Math.random() * s, y = Math.random() * s;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + R(-30, 30), y + R(-8, 8)); ctx.stroke();
    }
    const g = ctx.createLinearGradient(0, s * 0.7, 0, s); // pastki kir
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,26,20,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, s * 0.7, s, s * 0.3);
    speckle(ctx, s, 1400, ['rgba(0,0,0,0.5)', 'rgba(255,255,255,0.4)'], 2, 0.35);
  }, 2, 1);
}

// Harbiy kamo (forma): xaki asosda yashil/jigarrang dog'lar
function makeCamoTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#7a7d5e'; ctx.fillRect(0, 0, s, s);
    const cols = ['#5c6647', '#4a553c', '#8a855f', '#6e6248', '#3f4a38', '#978a68', '#2f382c'];
    for (let i = 0; i < 300; i++) {
      ctx.globalAlpha = R(0.55, 0.95);
      ctx.fillStyle = pick(cols);
      const x = Math.random() * s, y = Math.random() * s, r = R(5, 24);
      ctx.beginPath(); ctx.ellipse(x, y, r, r * R(0.4, 0.8), Math.random() * 3, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + R(-r, r), y + R(-r, r), r * 0.5, r * 0.3, Math.random() * 3, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    speckle(ctx, s, 900, ['#333d2e', '#a39a76'], 2, 0.5);
  }, 2, 2);
}

// Yog'och (qurol dastasi): tola chiziqlari va tugunlar
function makeWoodTexture() {
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 110; i++) {
      ctx.strokeStyle = pick(['rgba(116,72,31,0.45)', 'rgba(156,107,58,0.45)', 'rgba(95,60,28,0.4)', 'rgba(169,122,72,0.4)']);
      ctx.lineWidth = R(0.7, 2.6);
      const y = Math.random() * s;
      ctx.beginPath(); ctx.moveTo(-4, y);
      ctx.bezierCurveTo(s * 0.3, y + R(-5, 5), s * 0.7, y + R(-5, 5), s + 4, y + R(-4, 4));
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const x = R(24, s - 24), y = R(24, s - 24);
      for (let r = 8; r > 1; r -= 2) {
        ctx.strokeStyle = 'rgba(70,44,18,0.6)'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r, 0.2, 0, 7); ctx.stroke();
      }
    }
    speckle(ctx, s, 700, ['#6e4620', '#a97a48'], 2, 0.35);
  }, 1, 1);
}

// Parashyut: to'q sariq/oq panellar
function makeChuteTexture() {
  return canvasTexture(256, (ctx, s) => {
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#f2ede2' : '#e86a2a';
      ctx.fillRect(i * s / 8, 0, s / 8, s);
      ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(i * s / 8, 0, 2, s);
    }
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
    speckle(ctx, s, 500, ['rgba(0,0,0,0.3)', 'rgba(255,255,255,0.3)'], 1.6, 0.25);
  }, 1, 1);
}

// Osmon gumbazi: gradient + quyosh diski/nurlari + aniq bulutlar (2048x1024, kvadrat emas)
function makeSkyTexture() {
  const W = 2048, H = 1024;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  // 1) Osmon gradienti: tepada to'q ko'k, gorizontda och
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#1f5fc4');
  g.addColorStop(0.35, '#4f92dd');
  g.addColorStop(0.62, '#8fc0ea');
  g.addColorStop(0.82, '#c9e4f5');
  g.addColorStop(1, '#eaf5fb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // 2) Quyosh: katta nur halosi + ingichka nurlar + aniq oq disk
  const sx = Math.round(W * 720 / 1024), sy = Math.round(H * 170 / 512); // eski joyida
  const halo = ctx.createRadialGradient(sx, sy, 20, sx, sy, 330);
  halo.addColorStop(0, 'rgba(255,250,225,0.85)');
  halo.addColorStop(0.18, 'rgba(255,246,205,0.45)');
  halo.addColorStop(0.45, 'rgba(255,244,200,0.16)');
  halo.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(sx, sy); // nurlar
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + 0.1;
    const len = R(150, 300);
    const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    rg.addColorStop(0, 'rgba(255,252,235,0.28)');
    rg.addColorStop(1, 'rgba(255,252,235,0)');
    ctx.strokeStyle = rg; ctx.lineWidth = R(4, 12);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 42, Math.sin(a) * 42);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
  const disk = ctx.createRadialGradient(sx, sy, 0, sx, sy, 46); // quyosh diski
  disk.addColorStop(0, 'rgba(255,255,250,1)');
  disk.addColorStop(0.75, 'rgba(255,250,220,0.98)');
  disk.addColorStop(0.92, 'rgba(255,240,180,0.85)');
  disk.addColorStop(1, 'rgba(255,235,170,0)');
  ctx.fillStyle = disk; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, 7); ctx.fill();

  // 3) Bulutlar: mayda "pufak"lardan yig'iladi. Tepasi oq, pastida ko'kish soya bor.
  function puff(px, py, r, alpha) {
    ctx.save(); ctx.translate(px, py); ctx.scale(1, 0.62); // pufakni yassilaymiz
    const pg = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r);
    pg.addColorStop(0, `rgba(255,255,255,${alpha})`);
    pg.addColorStop(0.55, `rgba(240,247,255,${alpha * 0.9})`);
    pg.addColorStop(0.85, `rgba(205,222,242,${alpha * 0.45})`);
    pg.addColorStop(1, 'rgba(200,218,240,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.restore();
  }
  function cloud(cx, cy, w, alpha) {
    for (const ox of [-W, 0, W]) { // chekka (chok) ko'rinmasligi uchun 3 joyda chizamiz
      for (let k = 0; k < 7; k++) { // pastki qator: keng va xira
        const t = k / 6 - 0.5;
        puff(cx + ox + t * w, cy + R(-6, 10), R(w * 0.20, w * 0.34), alpha * 0.55);
      }
      for (let k = 0; k < 4; k++) { // yuqori qator: kam, yorqinroq
        puff(cx + ox + R(-w * 0.32, w * 0.32), cy - R(w * 0.10, w * 0.30), R(w * 0.14, w * 0.24), alpha);
      }
    }
  }
  for (let i = 0; i < 34; i++) {
    const y = R(30, 640);
    const h = (y - 30) / 610;               // 0 — tepada, 1 — gorizontga yaqin
    const w = R(130, 320) * (1 - h * 0.45); // gorizontga yaqin bulutlar kichikroq
    cloud(Math.random() * W, y, w, R(0.55, 0.9) * (1 - h * 0.25));
  }
  // 4) Gorizont oldida yengil oq tuman chizig'i
  const haze = ctx.createLinearGradient(0, H * 0.80, 0, H);
  haze.addColorStop(0, 'rgba(238,247,252,0)');
  haze.addColorStop(1, 'rgba(238,247,252,0.85)');
  ctx.fillStyle = haze; ctx.fillRect(0, H * 0.80, W, H * 0.20);

  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 8; // qiya burchakdan qaraganda ham aniq ko'rinadi
  return t;
}
