// 3D shooter — Three.js kutubxonasi bilan
// Rejimlar: 'menu' (bosh ekran), 'play' (o'ynalmoqda), 'pause', 'over'

const hud = {
  score: document.getElementById('score'),
  hpbar: document.getElementById('hpbar'),
  cross: document.getElementById('crosshair'),
  overlay: document.getElementById('overlay'),
  title: document.getElementById('title'),
  tip: document.getElementById('tip'),
  start: document.getElementById('start'),
  damage: document.getElementById('damage'),
  ammo: document.getElementById('ammo'),
  ammobox: document.getElementById('ammobox'),
  alive: document.getElementById('alive'),
  zonetimer: document.getElementById('zonetimer'),
  zonewarn: document.getElementById('zonewarn'),
  drophint: document.getElementById('drophint'),
  loothint: document.getElementById('loothint'),
  minimap: document.getElementById('minimap'),
  killfeed: document.getElementById('killfeed'),
  fps: document.getElementById('fps'),
  root: document.getElementById('hud'),
  specbar: document.getElementById('specbar'),
  specname: document.getElementById('specname'),
  specmode: document.getElementById('specmode'),
  specbtn: document.getElementById('specbtn'),
};

// ---------- Killfeed: kim kimni o'ldirgani (o'ng burchakdagi ro'yxat) ----------
// Botlarga tasodifiy ism beramiz (bir xil ism chiqmasligi uchun usedNames saqlanadi)
const BOT_NAMES = ['Aziz', 'Bek', 'Diyor', 'Doniyor', 'Farrux', 'Jasur', 'Kamol', 'Laziz',
  'Mirjalol', 'Nodir', 'Otabek', 'Rustam', 'Sardor', 'Shohrux', 'Temur', 'Ulug\'bek',
  'Zafar', 'Olim', 'Islom', 'Davron', 'Botir', 'Hojiakbar', 'Ibrohim', 'Jahongir',
  'Muhammad', 'Nurbek', 'Omon', 'Ravshan', 'Sherzod', 'Tohir', 'Umid', 'Xurshid',
  'Yusuf', 'Zuhriddin', 'Akmal', 'Bahodir', 'Doston', 'Erkin', 'Fozil', 'G\'ayrat'];
const usedNames = new Set();
function randomBotName() {
  for (let t = 0; t < 20; t++) { // avval oddiy ism qidiramiz
    const n = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)];
    if (!usedNames.has(n)) { usedNames.add(n); return n; }
  }
  let n; // hammasi band bo'lsa — ism + raqam (masalan "Sardor_27")
  do { n = BOT_NAMES[Math.floor(Math.random() * BOT_NAMES.length)] + '_' + Math.floor(Math.random() * 90 + 10); }
  while (usedNames.has(n));
  usedNames.add(n);
  return n;
}

// Bitta yozuv qo'shadi: killer = 'Player' bo'lsa sariq, null bo'lsa "Zona" ko'k rangda
function addKillFeed(killer, victim) {
  const row = document.createElement('div');
  row.className = 'kf';
  if (killer === null) { // zonada o'ldi: "Zona 💀 Ism"
    row.innerHTML = `<span class="zone">Zona</span><span class="ico">💀</span><span class="${victim === 'Player' ? 'me' : 'bot'}">${victim}</span>`;
  } else { // quroldan o'ldi: "Kim 🔫 Ism"
    row.innerHTML = `<span class="${killer === 'Player' ? 'me' : 'bot'}">${killer}</span><span class="ico gun">🔫</span><span class="${victim === 'Player' ? 'me' : 'bot'}">${victim}</span>`;
  }
  hud.killfeed.appendChild(row);
  while (hud.killfeed.children.length > 5) hud.killfeed.removeChild(hud.killfeed.firstChild); // ro'yxat 5 tadan oshmasin
  setTimeout(() => row.classList.add('out'), 4500); // 4.5s dan keyin asta o'chadi
  setTimeout(() => row.remove(), 5000);
}

let mode = 'menu';
let score = 0;
let hp = 100;
const clock = new THREE.Clock();

// ---------- Renderer va sahna ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;             // soyalarni yoqamiz
renderer.shadowMap.type = THREE.PCFSoftShadowMap; // yumshoq soyalar
document.getElementById('game').appendChild(renderer.domElement);
const canvas = renderer.domElement;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8e8); // och ko'k osmon
scene.fog = new THREE.Fog(0x87b8e8, 120, 320); // uzoq tuman: xarita uzoqdan xiralashadi
// Osmon gumbazi: bulutlar va quyosh nuri chizilgan katta shar (ichidan ko'rinadi)
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(450, 48, 24),
  new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
);
scene.add(sky);

const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 500);
camera.rotation.order = 'YXZ'; // avval burilish, keyin tepaga/pastga qarash
scene.add(camera); // qurol kameraga bola bo'ladi, shuning uchun kamera sahnada turishi kerak

// O'qni to'xtatadigan qavs-devorlar (to'siqlar, uylar devorlari)
const obstacles = [];

// ---------- Qurol (birinchi shaxs) ----------
const gun = createGun();
camera.add(gun);

// ---------- Yorug'lik ----------
scene.add(new THREE.HemisphereLight(0xffffff, 0x223344, 1.1));
const sun = new THREE.DirectionalLight(0xfff2dd, 1.7);
sun.position.set(15, 30, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
// soya tushadigan hudud: arena butunlay ichiga sig'sin
sun.shadow.camera.left = -150;
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150;
sun.shadow.camera.bottom = -150;
sun.shadow.camera.far = 400;
sun.shadow.bias = -0.0005;
scene.add(sun);

// ---------- Arena: katta orol (Erangel uslubida) ----------
const ARENA = 140; // orol markazdan chetgacha masofa (avval 75 edi — endi deyarli 2 barobar katta)

// O'tloq yer
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ map: makeGrassTexture(64), roughness: 0.95, bumpMap: makeGrassTexture(64), bumpScale: 0.6 })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Orol atrofidagi dengiz (ko'k tekislik, yerdan sal pastda)
const waterTex = makeWaterTexture();
const sea = new THREE.Mesh(
  new THREE.PlaneGeometry(600, 600),
  new THREE.MeshStandardMaterial({ map: waterTex, bumpMap: waterTex, bumpScale: 0.4, roughness: 0.3, metalness: 0.15 })
);
sea.rotation.x = -Math.PI / 2;
sea.position.y = -0.4;
sea.name = 'water'; // suv: o'q suvga tegib o'tib ketmaydi, shu yerda to'xtaydi
scene.add(sea);

// Qirg'oq chizig'i (qumli hoshiya)
const beach = new THREE.Mesh(
  new THREE.RingGeometry(1, 1.035, 4),
  new THREE.MeshStandardMaterial({ map: makeSandTexture(), roughness: 1 })
);
beach.rotation.x = -Math.PI / 2;
beach.rotation.z = Math.PI / 4;
beach.position.y = -0.3;
beach.scale.set(ARENA * 1.42, ARENA * 1.42, 1);
scene.add(beach);

function addBox(w, h, d, x, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  obstacles.push(m); // devor/to'siq: o'qni to'xtatadi, orqali o'tmaydi
  return m;
}

// Devor yo'q: orol chetiga yetganda o'yinchi suvga tushmaydi (chegara clamp bilan)
// To'siqlar ro'yxati: sandiq, daraxt va uylar — o'yinchi ularning ichidan o'ta olmaydi
const crates = [];

// Sandiqlar: xarita bo'ylab tarqalgan
const crateMat = new THREE.MeshStandardMaterial({ map: makeCrateTexture(), roughness: 0.85, bumpMap: makeCrateTexture(), bumpScale: 0.5 });
for (let i = 0; i < 48; i++) {
  const w = 2 + Math.random() * 2.5;
  const d = 2 + Math.random() * 2.5;
  const x = (Math.random() * 2 - 1) * (ARENA - 6);
  const z = (Math.random() * 2 - 1) * (ARENA - 6);
  if (Math.hypot(x, z - 12) < 6) continue; // tushish joyi bo'sh qolsin
  addBox(w, 2.2, d, x, z, crateMat);
  crates.push({ x, z, hw: w / 2 + 0.4, hd: d / 2 + 0.4 });
}

// Daraxtlar: o'rmonlar
for (let i = 0; i < 130; i++) {
  const x = (Math.random() * 2 - 1) * (ARENA - 5);
  const z = (Math.random() * 2 - 1) * (ARENA - 5);
  if (Math.hypot(x, z) < 8) continue; // markaz bo'sh qolsin
  if (Math.abs(x - 55) < 32 && Math.abs(z - 75) < 32) continue; // harbiy baza hududi bo'sh qolsin
  const t = createTree();
  t.position.set(x, 0, z);
  t.rotation.y = Math.random() * Math.PI;
  t.scale.setScalar(0.85 + Math.random() * 0.5);
  t.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(t);
  crates.push({ x, z, hw: 0.6, hd: 0.6 }); // tana qismi: to'xtatib turadi
}

// Uylar (kichik qishloq): 4 ta devor + tom, ichiga eshikdan kirish mumkin
const houseSpots = [
  [-35, -30], [-28, -22], [-40, -18],
  [30, 25], [38, 18], [22, 34],
  [-10, 45], [50, -35],
  [-80, 60], [-95, 40], [-70, 85],
  [85, -70], [100, -50], [75, -95],
  [-60, -80], [-85, -60], [15, 95],
  [95, 55], [-110, -20], [110, 10],
];
const wallMat = new THREE.MeshStandardMaterial({ map: makeWallTexture(), roughness: 0.9, bumpMap: makeWallTexture(), bumpScale: 0.8 });
const roofMat = new THREE.MeshStandardMaterial({ map: makeRoofTexture(), roughness: 0.85, bumpMap: makeRoofTexture(), bumpScale: 0.7 });
const WALL_T = 0.4; // devor qalinligi

// Bitta devor bo'lagi: addBox dan farqi — balandligi yerdan emas, pastdan boshlanadi
function addWall(w, h, d, x, z, y0, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || wallMat);
  m.position.set(x, y0 + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  scene.add(m);
  obstacles.push(m); // o'qni to'xtatadi
  return m;
}

// Bitta uy qurish: 4 devor + eshik teshigi + tom. Ichiga kirish mumkin.
function buildHouse(hx, hz, w, d, h, wallMaterial, roofMaterial) {
  const doorW = 1.8;                 // eshik eni
  const doorH = 2.6;                 // eshik balandligi
  const t = WALL_T;
  const wm = wallMaterial || wallMat;
  const rm = roofMaterial || roofMat;

  // Orqa devor (eshiksiz, butun)
  addWall(w, h, t, hx, hz - d / 2 + t / 2, 0, wm);
  crates.push({ x: hx, z: hz - d / 2 + t / 2, hw: w / 2 + 0.3, hd: t / 2 + 0.3 });

  // Yon devorlar (chap va o'ng, butun)
  addWall(t, h, d, hx - w / 2 + t / 2, hz, 0, wm);
  crates.push({ x: hx - w / 2 + t / 2, z: hz, hw: t / 2 + 0.3, hd: d / 2 + 0.3 });
  addWall(t, h, d, hx + w / 2 - t / 2, hz, 0, wm);
  crates.push({ x: hx + w / 2 - t / 2, z: hz, hw: t / 2 + 0.3, hd: d / 2 + 0.3 });

  // Old devor: eshik teshigi bilan (chap bo'lak + o'ng bo'lak + eshik usti)
  const sideW = (w - doorW) / 2;
  addWall(sideW, h, t, hx - doorW / 2 - sideW / 2, hz + d / 2 - t / 2, 0, wm);
  crates.push({ x: hx - doorW / 2 - sideW / 2, z: hz + d / 2 - t / 2, hw: sideW / 2 + 0.3, hd: t / 2 + 0.3 });
  addWall(sideW, h, t, hx + doorW / 2 + sideW / 2, hz + d / 2 - t / 2, 0, wm);
  crates.push({ x: hx + doorW / 2 + sideW / 2, z: hz + d / 2 - t / 2, hw: sideW / 2 + 0.3, hd: t / 2 + 0.3 });
  addWall(doorW, h - doorH, t, hx, hz + d / 2 - t / 2, doorH, wm); // eshik ustidagi qism

  // Tom: uzun binolarga yassi, qolganlarga piramida
  if (w > 12) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.3, d + 0.6), rm);
    roof.position.set(hx, h + 0.15, hz);
    roof.castShadow = true; roof.receiveShadow = true;
    scene.add(roof);
    obstacles.push(roof); // kamera tom orqali ham o'tmasin
  } else {
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.72, 2.4, 4),
      rm
    );
    roof.position.set(hx, h + 1.2, hz);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    scene.add(roof);
    obstacles.push(roof); // kamera tom orqali ham o'tmasin
  }
}

for (const [hx, hz] of houseSpots) {
  buildHouse(hx, hz, 8 + Math.random() * 3, 7 + Math.random() * 3, 3.6);
}

// ---------- Harbiy baza (Erangel uslubida) ----------
// Janubda (x=55, z=75) katta baza: baland devor, kazarmalar, kuzatuv minoralari, darvoza
const baseTex = makeGroundTexture(4);
const baseMat = new THREE.MeshStandardMaterial({ map: baseTex, bumpMap: baseTex, bumpScale: 0.5, roughness: 0.95 }); // harbiy beton
const baseRoofMat = new THREE.MeshStandardMaterial({ map: makeCorrugatedTexture(), roughness: 0.7, metalness: 0.3 }); // gofrirovka metall tom
const BASE = { x: 55, z: 75, half: 26 }; // baza markazi va yarim o'lchami (52x52 m)

function addBaseWall(w, h, d, x, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), baseMat);
  m.position.set(x, h / 2, z);
  m.castShadow = true; m.receiveShadow = true;
  scene.add(m);
  crates.push({ x, z, hw: w / 2, hd: d / 2 }); // to'qnashuv
  obstacles.push(m);
}

function addTower(x, z) {
  // 4 ta oyoq ustun
  for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5), baseMat);
    leg.position.set(x + dx, 4.5, z + dz);
    leg.castShadow = true;
    scene.add(leg);
  }
  // platforma (kabina)
  const cab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 4.4), baseMat);
  cab.position.set(x, 10.3, z);
  cab.castShadow = true; cab.receiveShadow = true;
  scene.add(cab);
  // tom
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 5.2), baseRoofMat);
  roof.position.set(x, 11.75, z);
  roof.castShadow = true;
  scene.add(roof);
  // to'qnashuv: faqat oyoqlar atrofi (platforma balandda, o'tib ketish mumkin)
  crates.push({ x, z, hw: 1.7, hd: 1.7 });
  obstacles.push(cab);
}

// Konteyner (Erangel bazasidagi yuk konteynerlari): rangli metall quti
const containerMats = ['#b04a3a', '#3a6ea8', '#5a7a4a', '#8a8d90', '#c07a2a'].map((c) => new THREE.MeshStandardMaterial({ map: makeContainerTexture(c), roughness: 0.55, metalness: 0.35 }));
function addContainer(x, z, rot90, matIdx, stacked) {
  const levels = stacked ? 2 : 1; // stacked=true bo'lsa, ustma-ust 2 ta konteyner
  for (let i = 0; i < levels; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(6, 2.6, 2.4), containerMats[matIdx % containerMats.length]);
    m.position.set(x, 1.3 + i * 2.6, z);
    if (rot90) m.rotation.y = Math.PI / 2;
    m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    obstacles.push(m);
  }
  // to'qnashuv: aylanishiga qarab eni/uzunligi almashadi
  if (rot90) crates.push({ x, z, hw: 1.5, hd: 3.3 });
  else crates.push({ x, z, hw: 3.3, hd: 1.5 });
}

// Yoqilg'i baki (silindr shaklidagi katta idish)
function addFuelTank(x, z) {
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 3, 18), new THREE.MeshStandardMaterial({ map: makeCorrugatedTexture(), color: 0xd8d8d8, roughness: 0.45, metalness: 0.5 }));
  tank.position.set(x, 1.5, z);
  tank.castShadow = true; tank.receiveShadow = true;
  scene.add(tank);
  obstacles.push(tank);
  crates.push({ x, z, hw: 2.2, hd: 2.2 });
}

// Boshqaruv minorasi: baland minora, tepasida shisha kabina (Erangel bazasining belgisi)
function addControlTower(x, z) {
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1d2f42, roughness: 0.15, metalness: 0.6 });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(4.5, 9, 4.5), baseMat);
  shaft.position.set(x, 4.5, z);
  shaft.castShadow = true; shaft.receiveShadow = true;
  scene.add(shaft);
  const cabBase = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1, 6.5), baseMat);
  cabBase.position.set(x, 9.5, z);
  cabBase.castShadow = true;
  scene.add(cabBase);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(6.7, 1.5, 6.7), glassMat); // shisha tasma
  glass.position.set(x, 10.75, z);
  glass.castShadow = true;
  scene.add(glass);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.4, 7.4), baseRoofMat);
  roof.position.set(x, 11.7, z);
  roof.castShadow = true;
  scene.add(roof);
  // tomdagi antenna va qizil chiroq
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3, 6), baseRoofMat);
  ant.position.set(x, 13.4, z);
  scene.add(ant);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff2222, emissive: 0xff2222, emissiveIntensity: 1.5 }));
  lamp.position.set(x, 14.9, z);
  scene.add(lamp);
  crates.push({ x, z, hw: 2.6, hd: 2.6 });
  obstacles.push(shaft, cabBase, glass, roof);
}

// Aloqa mastasi (antenna ustuni)
function addAntenna(x, z) {
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 14, 8), baseRoofMat);
  mast.position.set(x, 7, z);
  mast.castShadow = true;
  scene.add(mast);
  for (const y of [10, 12]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3, 0.15, 0.15), baseRoofMat);
    bar.position.set(x, y, z);
    scene.add(bar);
  }
  crates.push({ x, z, hw: 0.7, hd: 0.7 });
  obstacles.push(mast);
}

function buildBase() {
  const { x: cx, z: cz, half } = BASE;
  const H = 3.2, T = 0.8; // devor balandligi va qalinligi
  // 4 devor (markazga qaragan devorda darvoza bo'shlig'i qoldiramiz)
  addBaseWall(half * 2, H, T, cx, cz + half);                 // orqa devor (butun)
  addBaseWall(T, H, half * 2, cx - half, cz);                 // g'arb devori
  addBaseWall(T, H, half * 2, cx + half, cz);                 // sharq devori
  const gateW = 6; // darvoza kengligi
  const seg = (half * 2 - gateW) / 2;
  addBaseWall(seg, H, T, cx - gateW / 2 - seg / 2, cz - half); // old devor (chap)
  addBaseWall(seg, H, T, cx + gateW / 2 + seg / 2, cz - half); // old devor (o'ng)
  // darvoza ustidagi to'sin (o'tish uchun pastda bo'sh joy qoladi)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(gateW + 1, 0.8, T), baseMat);
  beam.position.set(cx, H - 0.4, cz - half);
  beam.castShadow = true;
  scene.add(beam);
  obstacles.push(beam);
  // burchak minoralari (4 ta) + darvoza yonidagi qo'riqchi minoralari
  addTower(cx - half + 2, cz - half + 2);
  addTower(cx + half - 2, cz - half + 2);
  addTower(cx - half + 2, cz + half - 2);
  addTower(cx + half - 2, cz + half - 2);
  addTower(cx - 5, cz - half - 3);
  addTower(cx + 5, cz - half - 3);
  // kazarmalar: 3 ta uzun bino (ichiga kirish mumkin)
  buildHouse(cx - 14, cz - 14, 16, 7, 4.2, baseMat, baseRoofMat);
  buildHouse(cx + 14, cz - 14, 16, 7, 4.2, baseMat, baseRoofMat);
  buildHouse(cx, cz + 16, 18, 7, 4.2, baseMat, baseRoofMat);
  // angarlar: katta ombor binolari (g'arb va sharq tomonda, yassi tomli)
  buildHouse(cx - 16, cz + 8, 13, 8, 5, baseMat, baseRoofMat);
  buildHouse(cx + 16, cz + 8, 13, 8, 5, baseMat, baseRoofMat);
  // qurol ombori: kichik bino (g'arb tomonda)
  buildHouse(cx - 16, cz - 2, 8, 6, 3.6, baseMat, baseRoofMat);
  // boshqaruv minorasi va aloqa mastasi
  addControlTower(cx + 13, cz + 15);
  addAntenna(cx - 23, cz - 6);
  // yoqilg'i baklari (janubi-sharq burchakda)
  addFuelTank(cx + 13, cz + 20);
  addFuelTank(cx + 18, cz + 20);
  // yuk konteynerlari (Erangel bazasidagi kabi rangli, ba'zilari ustma-ust)
  addContainer(cx - 9, cz - 5, false, 0, true);
  addContainer(cx - 7, cz + 2, false, 1, false);
  addContainer(cx + 12, cz - 3, true, 2, false);
  addContainer(cx + 7, cz + 2, false, 3, true);
  addContainer(cx - 5, cz + 9, true, 4, false);
  addContainer(cx - 16, cz + 16, false, 1, false);
  // qum qoplari (himoya pozitsiyalari)
  const sandMat = new THREE.MeshStandardMaterial({ map: makeSandTexture(), roughness: 1 });
  for (const [sx, sz] of [[cx - 2, cz - 8], [cx + 6, cz + 7], [cx - 12, cz - 8], [cx - 19, cz + 19], [cx + 19, cz + 14]]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 1), sandMat);
    bag.position.set(sx, 0.55, sz);
    bag.castShadow = true; bag.receiveShadow = true;
    scene.add(bag);
    crates.push({ x: sx, z: sz, hw: 1.5, hd: 0.5 });
    obstacles.push(bag);
  }
  // baza ichidagi yirik qutilar
  for (const [qx, qz] of [[cx - 22, cz - 2], [cx + 20, cz + 2], [cx - 13, cz + 20], [cx + 4, cz - 2]]) {
    addBox(2.2, 2.2, 2.2, qx, qz);
    crates.push({ x: qx, z: qz, hw: 1.5, hd: 1.5 }); // ichidan o'tib ketmaslik uchun
  }
  // beton maydon (baza ichidagi kulrang pol)
  const apronTex = makeGroundTexture(13);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 - 2, half * 2 - 2), new THREE.MeshStandardMaterial({ map: apronTex, bumpMap: apronTex, bumpScale: 0.4, roughness: 1 }));
  apron.rotation.x = -Math.PI / 2;
  apron.position.set(cx, 0.03, cz);
  apron.receiveShadow = true;
  scene.add(apron);
  // darvozadan kiruvchi asfalt yo'l
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6, half * 2 - 4), new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 1 }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(cx, 0.05, cz);
  road.receiveShadow = true;
  scene.add(road);
  // yo'l chiziqlari (o'rtadagi oq chiziqchalar)
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xd8d8c8 });
  for (let dz = -half + 4; dz < half - 4; dz += 5) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 2.2), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(cx, 0.07, cz + dz);
    scene.add(line);
  }
}
buildBase();

// ---------- Loot: yerdagi o'q qutisi va medkit ----------
const loots = []; // {mesh, type:'ammo'|'med', amount}
function makeLoot(x, z, type) {
  const g = new THREE.Group();
  if (type === 'ammo') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.22, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xd8a41c, roughness: 0.6 }));
    box.position.y = 0.11; box.castShadow = true; g.add(box);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x8a6a12, roughness: 0.6 }));
    lid.position.y = 0.25; g.add(lid);
  } else {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.5 }));
    box.position.y = 0.15; box.castShadow = true; g.add(box);
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xd42a2a, roughness: 0.5 }));
    c1.position.y = 0.31; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.3),
      new THREE.MeshStandardMaterial({ color: 0xd42a2a, roughness: 0.5 }));
    c2.position.y = 0.31; g.add(c2);
  }
  g.position.set(x, 0, z);
  g.rotation.y = Math.random() * Math.PI * 2;
  scene.add(g);
  loots.push({ mesh: g, type, amount: type === 'ammo' ? 30 : 40 });
}
for (const [hx, hz] of houseSpots) { // har uy yonida 1 o'q + 1 medkit
  makeLoot(hx + 3.5, hz + 2, 'ammo');
  makeLoot(hx - 3.5, hz - 2, 'med');
}
makeLoot(55, 75, 'ammo'); makeLoot(50, 70, 'med'); makeLoot(60, 80, 'ammo'); // bazada
// ---------- Minimap: o'yinchi, zona, dushmanlar ----------
const mmCtx = hud.minimap ? hud.minimap.getContext('2d') : null;
function drawMinimap() {
  if (!mmCtx) return;
  const S = 160, c = S / 2, scale = S / (ARENA * 2);
  mmCtx.clearRect(0, 0, S, S);
  mmCtx.fillStyle = 'rgba(20,60,30,0.9)';
  mmCtx.fillRect(0, 0, S, S);
  // xavfsiz zona (ko'k doira)
  mmCtx.strokeStyle = '#4db8ff'; mmCtx.lineWidth = 2;
  mmCtx.beginPath();
  mmCtx.arc(c + zone.x * scale, c + zone.z * scale, zone.r * scale, 0, Math.PI * 2);
  mmCtx.stroke();
  // dushmanlar (qizil nuqtalar)
  mmCtx.fillStyle = '#ff4444';
  for (const e of enemies) {
    mmCtx.beginPath();
    mmCtx.arc(c + e.position.x * scale, c + e.position.z * scale, 2.2, 0, Math.PI * 2);
    mmCtx.fill();
  }
  // o'yinchi (oq nuqta + qarash chizig'i)
  const px = c + player.pos.x * scale, pz = c + player.pos.z * scale;
  mmCtx.strokeStyle = '#fff'; mmCtx.lineWidth = 2;
  mmCtx.beginPath();
  mmCtx.moveTo(px, pz);
  mmCtx.lineTo(px - Math.sin(player.yaw) * 10, pz - Math.cos(player.yaw) * 10);
  mmCtx.stroke();
  mmCtx.fillStyle = '#fff';
  mmCtx.beginPath(); mmCtx.arc(px, pz, 3, 0, Math.PI * 2); mmCtx.fill();
}
function nearestLoot() {
  let best = null, bd = 2.2;
  for (const l of loots) {
    const d = Math.hypot(l.mesh.position.x - player.pos.x, l.mesh.position.z - player.pos.z);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}
function tryPickup() {
  const l = nearestLoot();
  if (!l) return;
  if (l.type === 'ammo') reserve += l.amount;
  else player.hp = Math.min(100, player.hp + l.amount);
  scene.remove(l.mesh);
  loots.splice(loots.indexOf(l), 1);
  sfx.pickup();
  hud.ammo.textContent = ammo + ' / ' + reserve;
}

// Kamera uchun to'siq qutilari (har bir to'siqning dunyo AABB qutisi, 0.3 ga kengaytirilgan).
// Tomlar va silindrlar ham shu qutilarda bo'ladi — kamera ular orqali ham o'tmaydi.
const camBoxes = obstacles.map((o) => new THREE.Box3().setFromObject(o).expandByScalar(0.3));

// ---------- O'yinchi ----------
// vy — vertikal tezlik (sakrashda yuqoriga/pastga), onGround — yerda turibdimi
const GROUND_Y = 1.7;      // ko'z balandligi (yerda turganda)
const JUMP_SPEED = 6.5;    // sakrash kuchi
const GRAVITY = 18;        // tortishish: pastga tortadigan kuch
const player = { pos: new THREE.Vector3(0, GROUND_Y, 12), yaw: 0, pitch: 0, speed: 8, vy: 0, onGround: true };
const keys = {};

// ---------- Ko'rinish rejimi: 1-shaxs (ko'z) / 3-shaxs (orqadan) ----------
// 3-shaxsda o'z tanamiz ko'rinadi, kamera orqada turadi. V tugmasi almashtiradi.
let thirdPerson = false; // false = 1-shaxs (standart)
const playerBody = createHuman(); // o'z tanamiz (botlar bilan bir xil model)
playerBody.traverse((o) => { if (o.isMesh) o.castShadow = true; }); // o'yinchi soyasi (botlardagi kabi)
// 1-shaxsda tana ko'rinmaydi, lekin soyasi qoladi: har bir bo'lakning materialini nusxalaymiz,
// shunda faqat o'yinchi tanasini yashirib, soyani qoldirish mumkin (colorWrite=false).
playerBody.traverse((o) => {
  if (o.isMesh) {
    o.material = o.material.clone();
    o.material.colorWrite = false;
    o.material.depthWrite = false;
  }
});
playerBody.visible = true; // tana har doim "bor" (soyasi uchun), lekin 1-shaxsda ko'rinmaydi
playerBody.rotation.order = 'YXZ'; // avval burilish (yaw), keyin yotish (pitch) — prone uchun kerak
scene.add(playerBody);

// ---------- Holat: turish / cho'kkalash / yotish + peek (Q/E) ----------
// stance — hozirgi holat. EYE — har holatdagi ko'z balandligi (player.pos.y shunga moslashadi).
// SPEED — har holatdagi yurish tezligi. lean — peek: -1 (chap, Q) .. +1 (o'ng, E).
let stance = 'stand';
let eyeH = GROUND_Y;   // hozirgi (yumshoq o'zgaradigan) ko'z balandligi
let lean = 0;          // peek egilishi, -1..1
let crouchAmt = 0;     // cho'kkalash pozasi 0..1 (tana animatsiyasi uchun)
let proneAmt = 0;      // yotish pozasi 0..1
const EYE = { stand: 1.7, crouch: 1.12, prone: 0.55 };
const SPEED = { stand: 8, crouch: 3.4, prone: 1.9 };
// 3-shaxs kamerasi devorga tiqilib qolmasligi uchun yumshoq masofa
let camDist = 0; // hozirgi kamera masofasi (0 = ko'zda, ~4.2 = orqada)
let ads = false; // ADS: o'ng tugma bosilsa qurol markazga keladi, FOV kichrayadi
let adsAmt = 0;  // 0..1 yumshoq o'tish
let reserve = 60; // zaxira o'qlar (lootdan olinadi)
const ADS_POS = new THREE.Vector3(0, -0.148, -0.35); // red-dot markazda: dot y=0.15, qurol y=-0.148

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') {
    e.preventDefault(); // sahifa pastga surilmasin
    if (mode === 'play' && !e.repeat) {
      if (dropping) openChute();             // havoda: parashyutni ochish
      else if (!inPlane && player.onGround) jump(); // yerda: sakrash
    }
  }
  if (e.code === 'KeyR' && mode === 'play') startReload(); // R — qayta o'qish
  if (e.code === 'KeyF' && mode === 'play' && !e.repeat) {
    if (inPlane) jumpOut();                // samolyotda: F — sakrab tushish
    else if (!dropping) tryPickup();       // yerda: F — yerdan olish
  }
  if (e.code === 'KeyC' && mode === 'play' && !e.repeat && !dropping) {
    stance = stance === 'crouch' ? 'stand' : 'crouch'; // C — cho'kkalash (yotgan bo'lsa ham cho'kkalaydi)
  }
  if (e.code === 'KeyZ' && mode === 'play' && !e.repeat && !dropping) {
    stance = stance === 'prone' ? 'stand' : 'prone'; // Z — yotish / turish
  }
  // Kuzatish rejimi (o'lganimizdan keyin): V — 1/3-shaxs, B — boshqa botga o'tish
  if (mode === 'dead' && !e.repeat) {
    if (e.code === 'KeyV') { specThird = !specThird; updateSpecHud(); }
    if (e.code === 'KeyB') nextSpectate();
  }
  if (e.code === 'KeyV' && mode === 'play' && !e.repeat) {
    thirdPerson = !thirdPerson; // V — 1-shaxs / 3-shaxs almashtirish
    playerBody.traverse((o) => { if (o.isMesh) { o.material.colorWrite = thirdPerson; o.material.depthWrite = thirdPerson; } }); // 1-shaxsda tana ko'rinmaydi (soyasi qoladi), 3-shaxsda to'liq chiziladi
    gun.visible = !thirdPerson && !dropping && !inPlane; // 3-shaxsda/havoda kamera quroli yashirin (tanadagi qurol ko'rinadi)
  }
});
addEventListener('keyup', (e) => (keys[e.code] = false));

addEventListener('mousemove', (e) => {
  if (mode !== 'play') return;
  player.yaw -= e.movementX * 0.002;   // sichqoncha o'ngga -> o'ngga burilamiz
  player.pitch -= e.movementY * 0.002;
  player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch));
});

// Chap tugma bosilib turilsa, avtomatik o'q uziladi: firing bayrog'i
let firing = false;
addEventListener('mousedown', (e) => {
  if (mode === 'play' && e.button === 0) firing = true;
  if (mode === 'play' && e.button === 2) ads = true; // o'ng tugma — ADS
});
addEventListener('mouseup', (e) => {
  if (e.button === 0) firing = false;
  if (e.button === 2) ads = false;
});
addEventListener('contextmenu', (e) => e.preventDefault()); // o'ng klik menyusi chiqmasin

// Sakrash: faqat yerda turganda ishlaydi (havoda ikkinchi marta sakrab bo'lmaydi)
function jump() {
  if (stance === 'prone') return; // yotib sakrab bo'lmaydi
  stance = 'stand';               // cho'kkalab sakrasa — turib sakraydi
  player.vy = JUMP_SPEED;
  player.onGround = false;
}

// ---------- Samolyotdan tushish va parashyut ----------
const DROP_Y = 65;         // samolyotdan sakragan balandlik
const FREEFALL_SPEED = 20; // parashyutsiz tushish tezligi (birlik/soniya)
const CHUTE_SPEED = 6;     // parashyut ochiq tushish tezligi
const PLANE_START_X = -ARENA - 6; // samolyot uchishni orolning chap chetidan boshlaydi
const PLANE_END_X = ARENA + 6;    // va o'ng chetigacha uchadi (butun orol bo'ylab)
const PLANE_SPEED = 20;           // samolyot tezligi (birlik/soniya)
const PLANE_FORCE_X = ARENA - 4;  // shu joyga yetganda o'yinchi majburan sakraydi
let inPlane = false;       // samolyot ichidamizmi (hali sakramadik)
let dropping = false;      // samolyotdan sakrab, havoda tushib kelmoqdamizmi
let chuteOpen = false;     // parashyut ochilganmi
let dropSpeed = 2;         // hozirgi pastga tushish tezligi
const chute = createChute();
chute.visible = false;
scene.add(chute);
const plane = createPlane();
plane.visible = false;
scene.add(plane);

function startDrop() {
  inPlane = true;      // o'yinchi avval samolyot ichida uchadi
  dropping = false;    // hali sakramadi — F ni o'zi bosadi
  chuteOpen = false;
  dropSpeed = 3;
  plane.position.set(PLANE_START_X, DROP_Y + 6, 0);
  plane.visible = true;
  player.pos.set(PLANE_START_X, DROP_Y, 0);
  player.vy = 0;
  player.onGround = false;
  player.yaw = -Math.PI / 2; // samolyot uchayotgan tomonga (+x) qarajmiz
  player.pitch = -0.6; // tepadan samolyotga qaraymiz
  thirdPerson = true;  // samolyotda doim 3-shaxs: tanani orqadan ko'ramiz
  chute.visible = false;
  gun.visible = false;  // samolyotda qurol qo'lda emas
  playerBody.visible = false; // samolyotda tana ko'rinmaydi (pastda havoda osilib turmasin)
  hud.drophint.textContent = 'F — samolyotdan sakrash';
  hud.drophint.classList.add('show');
}

// Samolyotdan sakrash: F bosilganda yoki samolyot orol oxiriga yetganda chaqiriladi
function jumpOut() {
  if (!inPlane) return;
  inPlane = false;
  dropping = true;     // endi oddiy tushish boshlanadi (avvalgi qoidalar)
  chuteOpen = false;
  dropSpeed = 3;
  player.pos.set(plane.position.x, DROP_Y, plane.position.z);
  player.vy = 0;
  player.onGround = false;
  player.pitch = -0.35; // pastga, yerga qarab tushamiz
  chute.visible = false;
  gun.visible = false;
  playerBody.visible = true; // sakragach tana yana ko'rinadi
  playerBody.traverse((o) => { if (o.isMesh) { o.material.colorWrite = true; o.material.depthWrite = true; } }); // 3-shaxsda tushayotganda ham tana ko'rinadi
  hud.drophint.textContent = 'SPACE — parashyutni ochish';
}

function openChute() {
  if (chuteOpen) return;
  chuteOpen = true;
  chute.visible = true;
  hud.drophint.textContent = 'Parashyut ochildi · WASD — boshqarish';
}

// Samolyot har doim uchadi (o'yinchi sakrab tushgandan keyin ham).
// Chegaraga (PLANE_END_X) yetganda yashirinadi.
function updatePlane(dt) {
  if (!plane.visible) return;
  plane.position.x += PLANE_SPEED * dt;
  if (plane.position.x >= PLANE_END_X) plane.visible = false;
}

// Har kadrda: o'yinchi pastga tushadi
function updateDrop(dt) {
  if (inPlane) {
    // Samolyot ichidamiz: yaw/pitch ni sichqoncha boshqaradi (erkin qarash)
    // Kamera samolyotning tepasidan va yaqinroqdan qaraydi (pitch = -0.6 pastga)
    player.pos.set(plane.position.x - 5, DROP_Y + 8.7, plane.position.z);
    // F bosilmasa ham, orol oxiriga yetganda o'yinchi majburan sakraydi
    if (plane.position.x >= PLANE_FORCE_X) jumpOut();
    return;
  }

  // Parashyut ochilganda tezlik asta sekin kamayadi
  const target = chuteOpen ? CHUTE_SPEED : FREEFALL_SPEED;
  dropSpeed += (target - dropSpeed) * Math.min(1, dt * 4);
  player.pos.y -= dropSpeed * dt;

  // Parashyut o'yinchining ustida turadi va yengil tebranadi
  chute.position.set(player.pos.x, player.pos.y, player.pos.z);
  chute.rotation.z = chuteOpen ? Math.sin(performance.now() / 450) * 0.12 : 0;

  if (player.pos.y <= GROUND_Y) { // yerga tushdik
    player.pos.y = GROUND_Y;
    player.vy = 0;
    player.onGround = true;
    dropping = false;
    chute.visible = false;
    gun.visible = !thirdPerson; // 3-shaxsda kamera quroli yashirin qoladi
    hud.drophint.classList.remove('show');
    spawnTimer = 1.0; // endi botlar paydo bo'la boshlaydi
  }
}

// ---------- Battle Royale: tirik o'yinchilar va xavfsiz zona ----------
const TOTAL_PLAYERS = 100;          // o'yindagi jami o'yinchilar (sen + 99 bot)
const TOTAL_BOTS = TOTAL_PLAYERS - 1;
let botsKilled = 0;                 // o'lgan botlar soni
const aliveCount = () => TOTAL_PLAYERS - botsKilled; // tirik qolganlar

// Xavfsiz zona (safe zone): doira. R — radius, markaz x/z.
// Bosqichlar: har birida kutish vaqti (wait) va yangi radius (r).
const ZONE_PHASES = [
  { wait: 35, r: 90 },
  { wait: 30, r: 55 },
  { wait: 25, r: 30 },
  { wait: 20, r: 15 },
  { wait: 20, r: 6 },
];
const ZONE_SHRINK_SPEED = 3;        // zona sekundiga qanchaga kichrayadi
const zone = { x: 0, z: 0, r: ARENA + 1, targetR: ARENA + 1, phase: 0, timer: ZONE_PHASES[0].wait, shrinking: false };

// Zona devori: ko'k, yarim shaffof silindr. Radiusi 1, keyin scale bilan kattalashtiramiz.
const zoneWall = new THREE.Mesh(
  new THREE.CylinderGeometry(1, 1, 9, 64, 1, true),
  new THREE.MeshBasicMaterial({ color: 0x2f8fff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
);
zoneWall.position.y = 4.5;
scene.add(zoneWall);
// Zona chegarasi chizig'i (yerda yorqin halqa)
const zoneRing = new THREE.Mesh(
  new THREE.RingGeometry(0.99, 1, 64),
  new THREE.MeshBasicMaterial({ color: 0x53aaff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
);
zoneRing.rotation.x = -Math.PI / 2;
zoneRing.position.y = 0.05;
scene.add(zoneRing);

function resetZone() {
  zone.x = 0; zone.z = 0;
  zone.r = ARENA + 1; zone.targetR = ARENA + 1;
  zone.phase = 0; zone.timer = ZONE_PHASES[0].wait; zone.shrinking = false;
}

function updateZone(dt) {
  if (!zone.shrinking) {
    zone.timer -= dt;
    if (zone.timer <= 0 && zone.phase < ZONE_PHASES.length) {
      // Yangi zona eski zonaning ichida bo'lishi kerak
      zone.targetR = ZONE_PHASES[zone.phase].r;
      const maxOff = zone.r - zone.targetR;
      const a = Math.random() * Math.PI * 2;
      const off = Math.random() * maxOff;
      zone.x = Math.max(-ARENA + zone.targetR, Math.min(ARENA - zone.targetR, zone.x + Math.cos(a) * off));
      zone.z = Math.max(-ARENA + zone.targetR, Math.min(ARENA - zone.targetR, zone.z + Math.sin(a) * off));
      zone.shrinking = true;
    }
  } else {
    zone.r = Math.max(zone.targetR, zone.r - ZONE_SHRINK_SPEED * dt);
    if (zone.r <= zone.targetR) {
      zone.shrinking = false;
      zone.phase++;
      zone.timer = zone.phase < ZONE_PHASES.length ? ZONE_PHASES[zone.phase].wait : 9999;
    }
  }
  // Zona ko'rinishini yangilaymiz
  zoneWall.position.x = zone.x; zoneWall.position.z = zone.z;
  zoneWall.scale.set(zone.r, 1, zone.r);
  zoneRing.position.x = zone.x; zoneRing.position.z = zone.z;
  zoneRing.scale.set(zone.r, zone.r, 1);
  // HUD: zona taymeri
  if (zone.shrinking) hud.zonetimer.textContent = 'kichrayapti!';
  else hud.zonetimer.textContent = zone.phase < ZONE_PHASES.length ? Math.ceil(zone.timer) : 'oxirgi zona';
}

// O'yinchi zonadan tashqaridami?
function outsideZone(x, z) {
  return Math.hypot(x - zone.x, z - zone.z) > zone.r;
}

// ---------- Botlar devorni aylanib o'tishi (ghost bo'lmasligi uchun) ----------
// Bot devorga urilsa, pushOutOfWalls uni devor bo'ylab sirpanib o'tkazadi (pastda).
// Joyida tiqilib qolmasligi uchun harakat kodida yon tomonga burilish (detour) ishlaydi.

// Bot oldidagi devorni oldindan ko'radi: devor yaqin bo'lsa, yon tomonga buriladi — aylanib o'tadi.
// (Faqat oldinda turgan devorlar hisobga olinadi, orqadagilar bezovta qilmaydi.)
function steerAroundWalls(x, z, dirX, dirZ) {
  let dx = dirX, dz = dirZ;
  for (const c of crates) {
    // devorning eng yaqin nuqtasi
    const cx = Math.max(c.x - c.hw, Math.min(c.x + c.hw, x));
    const cz = Math.max(c.z - c.hd, Math.min(c.z + c.hd, z));
    const px = x - cx, pz = z - cz;
    const d2 = px * px + pz * pz;
    if (d2 > 1.6 * 1.6) continue; // uzoq devorlar bezovta qilmaydi
    let d = Math.sqrt(d2);
    let nx, nz;
    if (d < 0.001) { // devor ichidamiz — markazdan itaramiz
      nx = x - c.x; nz = z - c.z;
      const l = Math.hypot(nx, nz) || 1;
      nx /= l; nz /= l; d = 0;
    } else { nx = px / d; nz = pz / d; }
    // devor orqada bo'lsa — e'tibor bermaymiz; oldinda va yon tomonda bo'lsa — itaramiz
    // (yon devorlar ham hisobga olinsa, bot devor bo'ylab tekis sirpanadi, titramaydi)
    if (nx * dirX + nz * dirZ > 0.25) continue;
    const away = 1.6 - d; // qanchalik yaqin bo'lsa, shunchalik kuchli itaradi
    dx += nx * away * 0.8;   // devordan uzoqlashish (kuchli bo'lsa, bot orqaga qochib tebranadi)
    dz += nz * away * 0.8;
    // devor bo'ylab sirpanish (tangent): harakat yo'nalishiga mos tomonga
    const tx = -nz, tz = nx;
    const side = (tx * dirX + tz * dirZ) >= 0 ? 1 : -1;
    dx += tx * side * away * 2.0;
    dz += tz * side * away * 2.0;
  }
  const l = Math.hypot(dx, dz);
  if (l < 0.001) return { x: dirX, z: dirZ };
  return { x: dx / l, z: dz / l };
}

// Nuqta devor ichidami? (burilish tomonini tanlash uchun "proba" — oldindan tekshirish)
function pointBlocked(x, z) {
  for (const c of crates) {
    if (Math.abs(x - c.x) < c.hw + 0.5 && Math.abs(z - c.z) < c.hd + 0.5) return true;
  }
  return false;
}

// Bot uy ichida qoldimi? (uy devorlari orasida bo'lsa — eshikdan chiqishi kerak)
function insideHouse(x, z) {
  for (const [hx, hz] of houseSpots) {
    if (Math.abs(x - hx) < 5.5 && Math.abs(z - hz) < 5) return { hx, hz };
  }
  return null;
}

// Bot devor ichiga kirib qolsa, eng yaqin chetga itarib chiqaradi.
// Ikki marta tekshiramiz: burchaklarda bir devordan itarilsa, ikkinchisiga tiqilib qolmasin.
function pushOutOfWalls(pos, radius) {
  for (let pass = 0; pass < 2; pass++) {
    for (const c of crates) {
      const dx = pos.x - c.x;
      const dz = pos.z - c.z;
      const ox = c.hw + radius - Math.abs(dx);
      const oz = c.hd + radius - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) pos.x = c.x + Math.sign(dx || 1) * (c.hw + radius);
        else pos.z = c.z + Math.sign(dz || 1) * (c.hd + radius);
      }
    }
  }
}

// Ikki nuqta orasida devor bormi? (bot devor orqasidan otmasligi uchun)
function hasLineOfSight(x1, y1, z1, x2, y2, z2) {
  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    const z = z1 + (z2 - z1) * t;
    if (y < 0.1 || y > 3.4) continue; // devor balandligidan pastda/balandda o'tadi
    for (const c of crates) {
      if (Math.abs(x - c.x) < c.hw && Math.abs(z - c.z) < c.hd) return false;
    }
  }
  return true;
}

// ---------- Dushmanlar ----------
const MAX_ENEMIES = 25;  // bir vaqtda sahnadagi botlar soni (jami 99 tadan navbat bilan chiqadi)
const enemies = [];
let spawnTimer = 0;
let botSpawned = 0;      // jami nechta bot paydo bo'lgan

// Bot o'ldi (o'yinchi otganda yoki zona ichida qolmay o'lganda)
function killBot(e, points, killer) {
  const i = enemies.indexOf(e);
  if (i === -1) return;
  scene.remove(e);
  enemies.splice(i, 1);
  botsKilled++;
  const killerName = killer && killer.userData ? killer.userData.name : (killer ?? null); // killer bot obyekti yoki null
  addKillFeed(killerName, e.userData.name); // killer = null bo'lsa "Zona 💀 Ism"
  score += points;
  hud.score.textContent = score;
  hud.alive.textContent = aliveCount();
  if (mode === 'dead') {
    // Kuzatayotgan botimiz o'ldi — uni o'ldirgan botni (yoki boshqasini) kuzatishda davom etamiz
    if (spectating === e) {
      spectating = (killer && killer.isObject3D && enemies.includes(killer)) ? killer : pickSpectateTarget();
      updateSpecHud();
    }
    if (!spectating) finishSpectate(); // botlar tugadi
    else if (botSpawned >= TOTAL_BOTS && enemies.length <= 1) finishSpectate(); // oxirgi bot qoldi
    return;
  }
  if (aliveCount() <= 1) win(); // oxirgi tirik o'yinchi — sen!
}

function win() {
  if (mode !== 'play') return;
  mode = 'over';
  document.exitPointerLock && document.exitPointerLock();
  hud.title.textContent = 'G\'ALABA!';
  hud.tip.textContent = 'Sen oxirgi tirik o\'yinchi bo\'lib qoldingiz! Ball: ' + score;
  hud.start.textContent = 'Yana o\'ynash';
  hud.overlay.classList.remove('hidden');
}

// ---------- Dushman o'qlari ----------
const bullets = [];       // uchib borayotgan o'qlar
const BULLET_SPEED = 60;  // o'q tezligi (birlik/sekund) — o'yinchi o'qidek tez uchadi
const BULLET_DAMAGE = 9;  // bitta o'q qancha sog'liq oladi

// targetPos = nishonning koordinatasi (o'yinchi yoki boshqa bot)
function fireEnemyBullet(e, targetPos) {
  sfx.enemyShot();
  e.userData.kick = 0.22; // qo'l orqaga tepadi
  const b = createBullet(); // models.js dan
  // o'q dushmanning ko'kragidan chiqadi
  b.position.set(e.position.x, 1.3, e.position.z);
  // nishonga tomon yo'nalish
  const dir = new THREE.Vector3(
    targetPos.x - b.position.x,
    targetPos.y - b.position.y,
    targetPos.z - b.position.z
  ).normalize();
  // ozgina chetga og'ish: botlar mukammal mergan emas
  dir.x += (Math.random() - 0.5) * 0.06;
  dir.y += (Math.random() - 0.5) * 0.04;
  dir.z += (Math.random() - 0.5) * 0.06;
  dir.normalize();
  b.userData.vel = dir.multiplyScalar(BULLET_SPEED);
  b.userData.life = 4; // 4 sekunddan keyin o'q o'chadi
  b.userData.owner = e; // o'q kimdan uchgani (o'ziga tegmasligi uchun)
  scene.add(b);
  bullets.push(b);
}

function spawnEnemy() {
  const m = createHuman(); // odam shakli (models.js dan)
  // Bot butun xaritaga tarqalib chiqadi (100 o'yinchi — har joyda dushman bor)
  let bx = 0, bz = 0, tries = 0;
  do {
    bx = (Math.random() * 2 - 1) * (ARENA - 4);
    bz = (Math.random() * 2 - 1) * (ARENA - 4);
    tries++;
  } while (tries < 20 && Math.hypot(bx - player.pos.x, bz - player.pos.z) < 18); // o'yinchidan uzoqroq chiqsin
  m.position.set(bx, 0, bz); // oyoqlari yerda
  pushOutOfWalls(m.position, 0.45); // devor ichiga tushib qolmasin
  m.userData.speed = 1.6 + Math.random() * 1.6;
  m.userData.walkPhase = Math.random() * 6; // har kim o'z ritmida yuradi
  m.userData.fireTimer = 1.0 + Math.random() * 1.2; // birinchi o'qgacha kutish vaqti
  m.userData.burstLeft = 0; // burstda qolgan o'qlar soni (0 = hozir otmayapti)
  m.userData.burstTimer = 0; // burst ichidagi o'qlar orasidagi vaqt
  m.userData.kick = 0; // otganda qo'l orqaga tepadi
  m.userData.zoneTime = 0; // zonadan tashqarida qancha vaqt o'tkazdi
  m.userData.hp = 27; // bot sog'ligi: 3 ta o'q tegsa o'ladi (9 * 3)
  m.userData.name = randomBotName(); // tasodifiy ism (killfeed uchun)
  m.userData.target = null; // kimni nishonga olgani: 'player' yoki boshqa bot
  m.userData.targetTimer = 0; // nishonni qachon qayta tanlashi
  m.userData.stuckTimer = 0; // tiqilib qolish tekshiruvi (devor oldida joyida qolmasligi uchun)
  m.userData.lastX = m.position.x;
  m.userData.lastZ = m.position.z;
  m.userData.detourTime = 0; // aylanib o'tish vaqti qoldi
  m.userData.detourSide = Math.random() < 0.5 ? -1 : 1; // qaysi tomonga aylanishi
  m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); // odam soya tashlaydi
  scene.add(m);
  enemies.push(m);
  botSpawned++;
}

// ---------- Otish ----------
const raycaster = new THREE.Raycaster();
let lastShot = 0;
const tracers = []; // o'yinchi o'qining qisqa izi

// ---------- O'q soni (ammo) va qayta o'qish ----------
const MAG_SIZE = 30;       // bir o'qdon (magazine) dagi o'qlar soni
const FIRE_RATE = 100;     // ikki o'q orasidagi vaqt (ms) — avtomatik otish tezligi
const RELOAD_TIME = 1.6;   // qayta o'qish (reload) qancha sekund
let ammo = MAG_SIZE;
let reloading = false;
let reloadTimer = 0;

function updateAmmoHud() {
  hud.ammo.textContent = reloading ? '··· / ' + reserve : ammo + ' / ' + reserve;
  hud.ammobox.classList.toggle('reload', reloading);
  hud.ammobox.classList.toggle('low', ammo <= 7);
}

function startReload() {
  if (reloading || ammo === MAG_SIZE || reserve <= 0) return;
  reloading = true;
  reloadTimer = RELOAD_TIME;
  updateAmmoHud();
}

function spawnTracer(from, to) {
  const line = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([from, to]),
    new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9 })
  );
  scene.add(line);
  tracers.push({ line, time: 0.07 });
}

function shoot() {
  if (dropping) return;                   // havoda o'q uzib bo'lmaydi
  if (reloading) return;                  // o'qdon almashtirilmoqda
  if (ammo <= 0) { startReload(); return; } // o'q tugadi — avtomatik qayta o'qish
  const now = performance.now();
  if (now - lastShot < FIRE_RATE) return; // otish tezligini cheklaydi
  lastShot = now;
  ammo--;
  updateAmmoHud();
  if (ammo === 0) startReload(); // oxirgi o'q chiqdi — qayta o'qishni boshlaymiz

  sfx.shot();
  // qurol: orqaga tepish + o'q olovi
  gun.userData.recoil = 1;
  gun.userData.flash.visible = true;
  gun.userData.flashTime = 0.06;

  // ekranning aynan o'rtasidan (crosshair) nur yuboramiz.
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  // 1) faqat tana/bosh hitboxlarini topamiz (true = ichki meshlarni ham tekshiradi)
  const allHits = raycaster.intersectObjects(enemies, true);
  const bodyHits = allHits.filter(h => h.object.userData.hitbox === 'body' || h.object.userData.hitbox === 'head');
  // 2) devor va to'siqlarni cheklaymiz — o'q o'tib ketmasligi uchun
  const obstacleHits = raycaster.intersectObjects(obstacles, true);

  // o'q izi: qurolning og'zidan nishonga (yoki 60 birlik uzoqqa) chiziq chizamiz
  // 3-shaxsda kamera quroli yashirin — iz tanadagi qurol og'zidan chiqadi
  const muzzle = new THREE.Vector3();
  if (thirdPerson) {
    playerBody.userData.rifle.children[2].getWorldPosition(muzzle); // tanadagi avtomat stvoli uchi
  } else {
    gun.userData.flash.getWorldPosition(muzzle);
  }
  let end;
  if (bodyHits.length > 0 && (obstacleHits.length === 0 || bodyHits[0].distance < obstacleHits[0].distance)) {
    end = bodyHits[0].point.clone();
  } else if (obstacleHits.length > 0) {
    end = obstacleHits[0].point.clone();
  } else {
    end = muzzle.clone().addScaledVector(raycaster.ray.direction, 60);
  }
  spawnTracer(muzzle, end);

  if (bodyHits.length > 0 && (obstacleHits.length === 0 || bodyHits[0].distance < obstacleHits[0].distance)) {
    // faqat tana yoki boshga teganda o'ladi
    let hit = bodyHits[0].object;
    while (hit.parent && enemies.indexOf(hit) === -1) hit = hit.parent;
    const i = enemies.indexOf(hit);
    if (i === -1) return;
    killBot(hit, 10, 'Player');
    sfx.hit();
    hud.cross.classList.add('hit');
    setTimeout(() => hud.cross.classList.remove('hit'), 120);
  }
}

// ---------- Har bir kadrda hisoblash (dt = o'tgan vaqt) ----------
function update(dt) {
  updateZone(dt); // xavfsiz zona kichrayadi
  const playerAlive = mode === 'play'; // o'lgan bo'lsak o'yinchi boshqarilmaydi, botlar esa davom etadi

  // 1) WASD harakati (faqat tirik o'yinchi uchun)
  const f = playerAlive ? ((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0)) : 0;
  const s = playerAlive ? ((keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0)) : 0;
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  const move = new THREE.Vector3().addScaledVector(fwd, f).addScaledVector(right, s);
  const moving = move.lengthSq() > 0;
  if (moving) {
    const spd = SPEED[stance] * (1 - adsAmt * 0.55); // ADSda sekinroq yuramiz (aniqroq nishan)
    move.normalize().multiplyScalar(spd * dt);
    player.pos.add(move);
  }

  // Ko'z balandligi holatga yumshoq moslashadi (turish 1.7, cho'kkalash 1.12, yotish 0.55)
  eyeH += (EYE[stance] - eyeH) * Math.min(1, dt * 10);
  if (player.onGround) player.pos.y = eyeH;
  // Peek (Q/E): bosib turganda yon tomonga egilamiz, qo'yib yuborsak — qaytamiz
  const leanTarget = (dropping || inPlane || !playerAlive) ? 0 : ((keys.KeyE ? 1 : 0) - (keys.KeyQ ? 1 : 0));
  lean += (leanTarget - lean) * Math.min(1, dt * 12);

  updatePlane(dt); // samolyot har doim oxirigacha uchib boradi

  // Samolyotda yoki havoda tushib kelayotgan bo'lsak — qolgan qoidalar hali boshlanmagan
  if (inPlane || dropping) { updateDrop(dt); return; }

  // 2) To'siqlar bilan to'qnashuv
  for (const c of crates) {
    const dx = player.pos.x - c.x;
    const dz = player.pos.z - c.z;
    if (Math.abs(dx) < c.hw && Math.abs(dz) < c.hd) {
      const ox = c.hw - Math.abs(dx);
      const oz = c.hd - Math.abs(dz);
      if (ox < oz) player.pos.x = c.x + Math.sign(dx || 1) * c.hw;
      else player.pos.z = c.z + Math.sign(dz || 1) * c.hd;
    }
  }
  player.pos.x = Math.max(-ARENA + 1, Math.min(ARENA - 1, player.pos.x));
  player.pos.z = Math.max(-ARENA + 1, Math.min(ARENA - 1, player.pos.z));

  // 2b) Sakrash fizikasi: tezlikka tortishish qo'shiladi, balandlik o'zgaradi
  player.vy -= GRAVITY * dt;
  player.pos.y += player.vy * dt;
  if (player.pos.y <= eyeH) { // yerga tushdik (ko'z balandligi holatga bog'liq)
    player.pos.y = eyeH;
    player.vy = 0;
    player.onGround = true;
  }

  // 3) Dushmanlar o'yinchiga qarab yuradi va qo'l-oyog'ini qimirlatadi
  const zoneDead = []; // bu kadrda zonada o'lgan botlar
  for (const e of enemies) {
    const toPlayer = new THREE.Vector3(
      player.pos.x - e.position.x, 0, player.pos.z - e.position.z
    );
    const dist = toPlayer.length();
    const limbs = e.userData.limbs;

    // Bot zonadan tashqarida bo'lsa, o'yinchiga emas, zona markaziga qarab yuradi
    const toCenter = new THREE.Vector3(zone.x - e.position.x, 0, zone.z - e.position.z);
    const isOut = outsideZone(e.position.x, e.position.z);
    if (isOut) {
      e.userData.zoneTime += dt;
      if (e.userData.zoneTime > 3.5) { zoneDead.push(e); continue; } // zonada o'ldi
    } else {
      e.userData.zoneTime = 0;
    }
    // Bot harakat yo'nalishi: zonadan tashqarida — zona markaziga, ichkarida — o'yinchiga.
    // Devorga urilsa, devor bo'ylab sirpanib aylanib o'tadi — devor ichiga kirmaydi.
    let moveDir = null;
    if (isOut && toCenter.length() > 0.1) {
      toCenter.normalize();
      moveDir = toCenter;
    } else if (playerAlive && !isOut && (dist > 1.5 || !hasLineOfSight(e.position.x, 1.3, e.position.z, player.pos.x, player.pos.y - 0.2, player.pos.z))) {
      // o'yinchi devor orqasida bo'lsa ham yurishda davom etadi — aylanib o'tadi
      toPlayer.normalize();
      moveDir = toPlayer;
    } else if (!playerAlive && !isOut) {
      // O'yinchi o'lgan: bot nishonlagan boshqa botga qarab yuradi (yaqinlashib o'q otadi)
      const tb = e.userData.target;
      if (tb && tb !== 'player' && enemies.includes(tb)) {
        const tx = tb.position.x - e.position.x, tz = tb.position.z - e.position.z;
        const td = Math.hypot(tx, tz);
        if (td > 8) moveDir = new THREE.Vector3(tx / td, 0, tz / td);
      }
    }
    // Bot uy ichida qolsa — eshikdan chiqib ketadi (eshik old devorda, +z tomonda)
    const inHouse = insideHouse(e.position.x, e.position.z);
    const playerInHouse = insideHouse(player.pos.x, player.pos.z);
    if (inHouse && (!playerInHouse || playerInHouse.hx !== inHouse.hx || playerInHouse.hz !== inHouse.hz)) {
      const ex = inHouse.hx - e.position.x, ez = (inHouse.hz + 7) - e.position.z;
      const el = Math.hypot(ex, ez);
      if (el > 0.1) moveDir = new THREE.Vector3(ex / el, 0, ez / el);
    }
    if (moveDir) {
      // Tiqilib qolish tekshiruvi: bot joyida qolsa — yon tomonga burilib aylanadi.
      // Burilish tomoni saqlanadi (har safar almashtirsak, bot devor oldida tebranib qoladi);
      // faqat yaqinda burilib ham qutulolmagan bo'lsa, boshqa tomonga o'tamiz.
      e.userData.detourAgo = (e.userData.detourAgo ?? 99) + dt;
      e.userData.stuckTimer = (e.userData.stuckTimer || 0) + dt;
      if (e.userData.stuckTimer > 0.6) {
        const moved = Math.hypot(e.position.x - (e.userData.lastX ?? e.position.x), e.position.z - (e.userData.lastZ ?? e.position.z));
        if (moved < 0.12) {
          // Burilish tomonini proba bilan tanlaymiz: qaysi tomonda devor yo'q — o'sha tomonga burilamiz.
          // (Proba = oldindan tekshirish: yon tomondagi nuqtada devor bormi?)
          const px = -moveDir.z, pz = moveDir.x; // harakatga perpendikulyar (yon) yo'nalish
          const freeR = !pointBlocked(e.position.x + px * 2.2, e.position.z + pz * 2.2);
          const freeL = !pointBlocked(e.position.x - px * 2.2, e.position.z - pz * 2.2);
          if (freeR && !freeL) e.userData.detourSide = 1;
          else if (freeL && !freeR) e.userData.detourSide = -1;
          else if (e.userData.detourAgo < 4.5) e.userData.detourSide = (e.userData.detourSide || 1) * -1; // ikkala tomon ham band yoki bo'sh — boshqa tomonni sinaymiz
          e.userData.detourTime = 2.5; // devor burchagini aylanib o'tishga yetadigan vaqt
          e.userData.detourAgo = 0;
        }
        e.userData.lastX = e.position.x;
        e.userData.lastZ = e.position.z;
        e.userData.stuckTimer = 0;
      }
      let dx = moveDir.x, dz = moveDir.z;
      // Oldindan burilish: devor yaqin bo'lsa, yon tomonga burilib aylanib o'tadi
      const steered = steerAroundWalls(e.position.x, e.position.z, dx, dz);
      dx = steered.x; dz = steered.z;
      if (e.userData.detourTime > 0) {
        e.userData.detourTime -= dt;
        const side = e.userData.detourSide || 1;
        // Yon burilishni steered yo'nalishga QO'SHAMIZ (almashtirmaymiz) —
        // shunda bot devorni ko'rishda davom etadi va boshqa devorga urilmaydi.
        dx += -moveDir.z * side * 1.8; // yo'nalishga perpendikulyar — yon tomonga
        dz += moveDir.x * side * 1.8;
        const dl = Math.hypot(dx, dz) || 1;
        dx /= dl; dz /= dl;
      }
      e.position.x += dx * e.userData.speed * dt;
      e.position.z += dz * e.userData.speed * dt;
      pushOutOfWalls(e.position, 0.45); // devor ichiga kirsa chiqaradi — bot sirpanib aylanib o'tadi
      // Tana silliq buriladi: birdaniga sakrab ketmaydi, asta-asta aylanadi (eng qisqa yo'l bilan)
      const targetYaw = Math.atan2(dx, dz);
      let yawDiff = targetYaw - e.rotation.y;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      const maxTurn = 3.5 * dt; // bir sekundda maksimal burilish burchagi (radian)
      e.rotation.y += Math.max(-maxTurn, Math.min(maxTurn, yawDiff));
      // yurish: oyoqlar navbatma-navbat oldinga-orqaga, boldir tizzadan bukiladi
      e.userData.walkPhase += dt * e.userData.speed * 3.5;
      const swing = Math.sin(e.userData.walkPhase) * 0.55;
      limbs.legL.rotation.x = swing;
      limbs.legR.rotation.x = -swing;
      limbs.shinL.rotation.x = Math.max(0, -Math.cos(e.userData.walkPhase)) * 0.6;
      limbs.shinR.rotation.x = Math.max(0, Math.cos(e.userData.walkPhase)) * 0.6;
      // qo'llar avtomatni ushlab oldinga cho'zilgan, tirsaklar bukilgan
      limbs.armL.rotation.x = -1.0 - swing * 0.05;
      limbs.armR.rotation.x = -0.15 - e.userData.kick * 0.3;
      limbs.foreL.rotation.x = -0.35 - swing * 0.05;
      limbs.foreR.rotation.x = -1.42 - e.userData.kick * 0.5; // otganda tirsak biroz bukiladi
      e.position.y = Math.abs(Math.sin(e.userData.walkPhase)) * 0.04; // yengil sakrash
    } else if (playerAlive && !isOut) {
      // o'yinchiga yaqin va oraliqda devor yo'q — tegiб zarar beradi
      limbs.legL.rotation.x *= 0.85; // to'xtaganda oyoqlar qimirlamaydi
      limbs.legR.rotation.x *= 0.85;
      limbs.shinL.rotation.x *= 0.85;
      limbs.shinR.rotation.x *= 0.85;
      limbs.armL.rotation.x = -1.0;
      limbs.armR.rotation.x = -0.15 - e.userData.kick * 0.3;
      limbs.foreL.rotation.x = -0.35;
      limbs.foreR.rotation.x = -1.42 - e.userData.kick * 0.5;
      damage(22 * dt, false, e); // yaqin turib tegsa, sog'liq kamayadi (killer = shu bot)
    }
    e.userData.kick = Math.max(0, e.userData.kick - dt * 1.5);

    // Nishon tanlash: o'yinchi yoki eng yaqin boshqa bot (28 birlik ichida)
    const tgt = e.userData.target;
    if (tgt && ((tgt === 'player' && !playerAlive) || (tgt !== 'player' && enemies.indexOf(tgt) === -1))) {
      e.userData.target = null; // nishon o'ldi (yoki o'yinchi o'ldi) — darhol qaytadan tanlaymiz
      e.userData.targetTimer = 0;
    }
    e.userData.targetTimer -= dt;
    if (!e.userData.target || e.userData.targetTimer <= 0) {
      e.userData.targetTimer = 3 + Math.random() * 3;
      let best = null;
      let bestD = playerAlive ? 28 : 400; // ko'rish masofasi (o'yinchi o'lsa — butun xarita: botlar bir-birini topib yuradi)
      const dp = Math.hypot(player.pos.x - e.position.x, player.pos.z - e.position.z);
      if (playerAlive && dp < bestD) { best = 'player'; bestD = dp; } // o'lgan o'yinchini nishonga olmaydi
      for (const o of enemies) {
        if (o === e || outsideZone(o.position.x, o.position.z)) continue;
        const d = Math.hypot(o.position.x - e.position.x, o.position.z - e.position.z);
        if (d < bestD) { best = o; bestD = d; }
      }
      e.userData.target = best;
    }

    // Dushman o'q uzadi: nishoni bor va masofa mos bo'lsa.
    // Burst: har safar 1, 3 yoki 5 ta o'q ketma-ket uchadi (tasodifiy tanlanadi).
    const t = e.userData.target;
    if (t && !isOut) {
      // Nishon koordinatasi va masofa (burst davomida ham yangilanadi)
      let tp = null;
      let d = 0;
      if (t === 'player') {
        tp = { x: player.pos.x, y: player.pos.y - 0.2, z: player.pos.z };
        d = dist;
      } else {
        tp = { x: t.position.x, y: 1.1, z: t.position.z }; // botning ko'kragi
        d = Math.hypot(t.position.x - e.position.x, t.position.z - e.position.z);
      }
      if (e.userData.burstLeft > 0) {
        // Burst davom etmoqda: o'qlar orasida 0.1 sekund (o'yinchinikidek tez)
        e.userData.burstTimer -= dt;
        if (e.userData.burstTimer <= 0 && d > 3 && d < 28) {
          fireEnemyBullet(e, tp);
          e.userData.burstLeft--;
          e.userData.burstTimer = 0.1;
          if (e.userData.burstLeft <= 0) {
            e.userData.fireTimer = 0.9 + Math.random() * 1.1; // keyingi burstgacha kutish
          }
        }
      } else {
        e.userData.fireTimer -= dt;
        if (e.userData.fireTimer <= 0 && d > 3 && d < 28) {
          // devor orqasidan otmaymiz — ko'rish chizig'i ochiq bo'lishi kerak
          const clear = hasLineOfSight(e.position.x, 1.3, e.position.z, tp.x, tp.y, tp.z);
          if (clear) {
            const bursts = [1, 3, 5];
            e.userData.burstLeft = bursts[Math.floor(Math.random() * 3)]; // 1, 3 yoki 5
            e.userData.burstTimer = 0; // birinchi o'q darhol uchadi
          } else {
            e.userData.fireTimer = 0.25; // devor orqasida — birozdan keyin qayta tekshiramiz
          }
        }
      }
    }
  }
  // Zonada o'lgan botlarni o'yinga hisoblaymiz
  for (const e of zoneDead) killBot(e, 0); // killer yo'q = zona o'ldirdi

  // 3a) O'yinchi zonadan tashqarida bo'lsa, sog'lig'i kamayadi
  const zoneDps = 4 + zone.phase * 2; // zona kuchayib boradi
  if (outsideZone(player.pos.x, player.pos.z)) {
    damage(zoneDps * dt, true); // true = qizil chaqnashsiz (har kadrda bo'lmasin)
    hud.zonewarn.classList.add('show');
  } else {
    hud.zonewarn.classList.remove('show');
  }

  // 3b) O'qlar uchadi va o'yinchiga tegishini tekshiradi
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.position.addScaledVector(b.userData.vel, dt);
    // o'q uchayotgan tomonga qaraydi (uzunchoq iz shaklida ko'rinadi)
    b.lookAt(b.position.x + b.userData.vel.x, b.position.y + b.userData.vel.y, b.position.z + b.userData.vel.z);
    b.userData.life -= dt;
    const hitPlayer = playerAlive && b.position.distanceTo(player.pos) < 0.55;
    // boshqa botga tegib ketdimi? (o'q otgan botning o'ziga tegmaydi)
    let hitBot = null;
    if (b.position.y > 0.1 && b.position.y < 1.9) {
      for (const e of enemies) {
        if (e === b.userData.owner) continue;
        const dx = b.position.x - e.position.x;
        const dz = b.position.z - e.position.z;
        if (dx * dx + dz * dz < 0.45 * 0.45) { hitBot = e; break; }
      }
    }
    const outside = Math.abs(b.position.x) > ARENA || Math.abs(b.position.z) > ARENA;
    // o'q devorga/to'siqqa tegdimi? (devor orqali o'tib ketmasligi uchun)
    let hitWall = false;
    if (b.position.y > 0.1 && b.position.y < 3.4) {
      for (const c of crates) {
        if (Math.abs(b.position.x - c.x) < c.hw && Math.abs(b.position.z - c.z) < c.hd) { hitWall = true; break; }
      }
    }
    if (hitPlayer) damage(BULLET_DAMAGE, false, b.userData.owner ?? null);
    if (hitBot) {
      hitBot.userData.hp -= BULLET_DAMAGE; // bot sog'lig'i kamayadi
      if (hitBot.userData.hp <= 0) killBot(hitBot, 0, b.userData.owner ?? null); // 3 o'q tegsa o'ladi
    }
    if (hitPlayer || hitBot || hitWall || outside || b.userData.life <= 0) {
      scene.remove(b);
      bullets.splice(i, 1);
    }
  }
  hud.hpbar.style.width = hp + '%';
  hud.hpbar.style.background = hp > 50 ? '#35d07f' : hp > 25 ? '#e8b93a' : '#ff4d4d';
  // Loot yaqin bo'lsa "F — olish" yozuvi chiqadi
  const nl = nearestLoot();
  if (nl) {
    hud.loothint.textContent = nl.type === 'ammo' ? 'F — o\'q olish (+30)' : 'F — dori olish (+40 HP)';
    hud.loothint.classList.add('show');
  } else hud.loothint.classList.remove('show');

  // 3c) O'yinchi o'qining izi (tracer) asta o'chadi
  for (let i = tracers.length - 1; i >= 0; i--) {
    const tr = tracers[i];
    tr.time -= dt;
    tr.line.material.opacity = Math.max(0, tr.time / 0.07);
    if (tr.time <= 0) {
      scene.remove(tr.line);
      tr.line.geometry.dispose();
      tr.line.material.dispose();
      tracers.splice(i, 1);
    }
  }

  // 4) Yangi dushmanlar chiqarish (jami 99 bot bilan cheklangan)
  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemies.length < MAX_ENEMIES && botSpawned < TOTAL_BOTS) {
    spawnEnemy();
    spawnTimer = 0.4; // 100 bot tezroq chiqishi uchun
  }

  // 4b) Avtomatik otish: chap tugma bosilib turgan bo'lsa, har imkoniyatda o'q uzamiz
  if (firing) shoot();
  // Qayta o'qish (reload) taymeri
  if (reloading) {
    reloadTimer -= dt;
    if (reloadTimer <= 0) {
      reloading = false;
      const need = MAG_SIZE - ammo;
      const take = Math.min(need, reserve);
      ammo += take;
      reserve -= take;
      updateAmmoHud();
    }
  }

  // 5) Qurol: yurishda yengil tebranadi, otishda orqaga tepadi
  const t = performance.now() / 1000;
  const g = gun.userData;
  g.recoil = Math.max(0, g.recoil - dt * 6);
  const bob = moving ? Math.sin(t * 9) * 0.012 : 0;
  // Qayta o'qishda qurol pastga-burilib turadi (0 -> 1 -> 0)
  const relT = reloading ? Math.sin(Math.PI * (1 - reloadTimer / RELOAD_TIME)) : 0;
  // ADS: qurol markazga (red-dot) keladi, tebranish kamayadi
  const gx = g.base.x + (ADS_POS.x - g.base.x) * adsAmt;
  const gy = g.base.y + (ADS_POS.y - g.base.y) * adsAmt;
  const gz = g.base.z + (ADS_POS.z - g.base.z) * adsAmt;
  gun.position.set(
    gx + bob * 0.6 * (1 - adsAmt),
    gy + Math.abs(bob) * (1 - adsAmt) - relT * 0.14 - crouchAmt * 0.06 - proneAmt * 0.18,
    gz + g.recoil * 0.07
  );
  gun.rotation.x = g.recoil * 0.14 + relT * 0.55 + proneAmt * 0.25;
  gun.rotation.z = relT * 0.3;
  if (g.flashTime > 0) {
    g.flashTime -= dt;
    if (g.flashTime <= 0) g.flash.visible = false;
  }
}

// ---------- Sog'liq ----------
function damage(amount, quiet, killer) {
  if (mode !== 'play') return;
  hp -= amount;
  if (!quiet) {
    // ekran chetlari qizarib chaqnaydi (CSS transition bilan asta o'chadi)
    hud.damage.style.opacity = 1;
    setTimeout(() => (hud.damage.style.opacity = 0), 70);
    sfx.hurt();
  }
  if (hp <= 0) {
    hp = 0;
    // killer — bot obyekti (yoki null: zona o'ldirdi)
    const killerName = killer && killer.userData ? killer.userData.name : (killer || null);
    addKillFeed(killerName, 'Player'); // killer yo'q = zona o'ldirdi
    startSpectate(killer && killer.isObject3D ? killer : null);
  }
}

// ---------- Spectator rejimi: o'lgach botni kuzatish ----------
// "dead" — o'yinchi o'lgan, lekin o'yin davom etadi: kamera botni kuzatadi.
let spectating = null; // hozir kuzatilayotgan bot (enemies ichidagi obyekt)
let specThird = true;  // true = 3-shaxs (orqadan), false = 1-shaxs (bot ko'zidan)

// Yangi kuzatish uchun tasodifiy tirik bot tanlaymiz
function pickSpectateTarget() {
  return enemies.length ? enemies[Math.floor(Math.random() * enemies.length)] : null;
}

function updateSpecHud() {
  hud.specname.textContent = spectating ? spectating.userData.name : '—';
  hud.specmode.textContent = specThird ? '3-shaxs' : '1-shaxs';
}

// O'yinchi o'ldi: game over ekrani o'rniga kuzatish rejimiga o'tamiz
function startSpectate(killerBot) {
  mode = 'dead';
  firing = false; ads = false;
  document.exitPointerLock && document.exitPointerLock();
  // Avval bizni o'ldirgan botni kuzatamiz; zona o'ldirgan bo'lsa — tasodifiy bot
  spectating = (killerBot && enemies.includes(killerBot)) ? killerBot : pickSpectateTarget();
  specThird = true;
  gun.visible = false;        // qo'ldagi qurol ko'rinmaydi
  playerBody.visible = false; // o'lgan tanamiz yashiriladi
  camera.fov = 75;
  camera.updateProjectionMatrix();
  hud.root.classList.add('dead');      // sog'liq/o'q/nishon kabi HUD yashiriladi
  hud.overlay.classList.add('hidden'); // "o'yin tamom" ekrani chiqmaydi
  hud.specbar.classList.remove('hidden');
  updateSpecHud();
  if (!spectating) finishSpectate(); // kuzatadigan bot qolmadi
}

// Boshqa botga o'tish (B tugmasi)
function nextSpectate() {
  if (!enemies.length) return;
  const i = enemies.indexOf(spectating);
  spectating = enemies[(i + 1) % enemies.length];
  updateSpecHud();
}

// Kuzatish tugadi (botlar qolmadi) — endi oddiy "o'yin tamom" ekrani
function finishSpectate() {
  mode = 'over';
  spectating = null;
  gun.visible = false; // kuzatish tugadi — 1-shaxs quroli yashiriladi
  hud.specbar.classList.add('hidden');
  hud.title.textContent = 'O\'YIN TAMOM';
  hud.tip.textContent = 'Sen o\'yindan chiqdingiz. Ball: ' + score;
  hud.start.textContent = 'Yana o\'ynash';
  hud.overlay.classList.remove('hidden');
}

// Kuzatish kamerasi: botning orqasidan (3-shaxs) yoki ko'zidan (1-shaxs)
function updateSpectateCamera() {
  const e = spectating;
  if (!e) return;
  const yaw = e.rotation.y;                      // bot qaragan yo'nalish
  const fx = Math.sin(yaw), fz = Math.cos(yaw);  // oldinga vektor
  const eyeY = e.position.y + 1.58;
  // 1-shaxsda o'zimiz o'ynayotgandek ko'rinish: bot tanasi yashiriladi (xuddi o'z tanamiz kabi),
  // ekranda esa 1-shaxs quroli turadi.
  const fp = !specThird;
  for (const o of enemies) o.visible = !(fp && o === e);
  gun.visible = fp;
  if (specThird) {
    // kamera bot orqasida; devor bo'lsa masofani qisqartiramiz
    let dist = 4.2;
    for (let d = 0.4; d <= 4.2; d += 0.2) {
      const px = e.position.x - fx * d, pz = e.position.z - fz * d, py = eyeY + 0.7;
      let blocked = py < 0.4;
      if (!blocked) {
        for (const b of camBoxes) {
          if (px > b.min.x && px < b.max.x && pz > b.min.z && pz < b.max.z && py > b.min.y && py < b.max.y) { blocked = true; break; }
        }
      }
      if (blocked) { dist = Math.max(0.4, d - 0.2); break; }
      dist = d;
    }
    camera.position.set(e.position.x - fx * dist, eyeY + 0.7, e.position.z - fz * dist);
    camera.lookAt(e.position.x + fx * 4, eyeY - 0.15, e.position.z + fz * 4);
  } else {
    // 1-shaxs: kamera bot ko'zida (o'yinchining ko'z balandligi 1.7 kabi)
    camera.position.set(e.position.x, e.position.y + 1.7, e.position.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.set(-0.04, yaw + Math.PI, 0); // bot qaragan tomonga
    // Qurolni o'yinchidagidek joyiga qo'yamiz: yurishda tebranadi, otganda orqaga tepadi
    const g = gun.userData;
    g.recoil = Math.min(1, e.userData.kick / 0.22);
    const bob = Math.sin(performance.now() / 1000 * 9) * 0.012;
    gun.position.set(
      g.base.x + bob * 0.6,
      g.base.y + Math.abs(bob),
      g.base.z + g.recoil * 0.07
    );
    gun.rotation.set(g.recoil * 0.14, 0, 0);
    g.flash.visible = g.recoil > 0.8; // bot o'q otganda o'q olovi ko'rinadi
  }
}

// ---------- Boshqaruv: boshlash, tanaffus, tugash ----------
function reset() {
  hud.root.classList.remove('dead');   // kuzatish rejimidan chiqamiz: HUD qaytadi
  hud.specbar.classList.add('hidden');
  spectating = null;
  for (const e of enemies) scene.remove(e);
  enemies.length = 0;
  for (const b of bullets) scene.remove(b);
  bullets.length = 0;
  score = 0;
  hp = 100;
  spawnTimer = 0.5;
  botsKilled = 0;
  botSpawned = 0;
  usedNames.clear();               // ismlar qaytadan beriladi
  hud.killfeed.innerHTML = '';     // eski killfeed yozuvlari o'chadi
  hud.alive.textContent = TOTAL_PLAYERS;
  hud.zonewarn.classList.remove('show');
  resetZone();
  player.yaw = 0;
  stance = 'stand'; eyeH = EYE.stand; lean = 0; crouchAmt = 0; proneAmt = 0;
  startDrop(); // o'yin samolyotdan tushish bilan boshlanadi
  hud.score.textContent = '0';
  hud.hpbar.style.width = '100%';
  ammo = MAG_SIZE;
  reserve = 60;
  reloading = false;
  firing = false;
  ads = false; adsAmt = 0;
  updateAmmoHud();
  gun.userData.recoil = 0;
  gun.userData.flashTime = 0;
  gun.userData.flash.visible = false;
  gun.position.copy(gun.userData.base);
}

// O'yinni boshlash / qaytadan boshlash / tanaffusdan davom etish
function startGame() {
  sfx.init(); // brauzer ovozga ruxsatni shu bosishdan keyin beradi
  if (mode !== 'pause') reset(); // menu, over yoki dead — yangi o'yin (samolyotdan tushamiz)
  mode = 'play';
  hud.overlay.classList.add('hidden');
  if (canvas.requestPointerLock) {
    const p = canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {}); // ba'zi brauzerlarda ruxsat berilmasligi mumkin
  }
}
hud.start.addEventListener('click', startGame);
hud.specbtn.addEventListener('click', startGame); // kuzatish panelidagi "Yana o'ynash"

window.game = { player, enemies, bullets, scene, shoot, gun, camera, zone, killBot, outsideZone, playerBody, plane, get stance() { return stance; }, get thirdPerson() { return thirdPerson; }, get mode() { return mode; }, get spectating() { return spectating; }, startSpectate, get specThird() { return specThird; }, dropInfo: () => ({ inPlane, dropping, chuteOpen, dropSpeed }) }; // konsolda sinab ko'rish uchun

// Sichqoncha "qulflangan" (pointer lock) holatdan chiqsa — tanaffus
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== canvas && mode === 'play') {
    mode = 'pause';
    firing = false;
    hud.title.textContent = 'TANAFFUS';
    hud.tip.textContent = 'Davom etish uchun tugmani bosing.';
    hud.start.textContent = 'Davom etish';
    hud.overlay.classList.remove('hidden');
  }
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ---------- Asosiy sikl ----------
// FPS hisoblagichi: har 0.5 sekundda chizilgan kadrlar sonini ekranga yozamiz
let fpsFrames = 0, fpsTime = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  fpsFrames++;
  fpsTime += dt;
  if (fpsTime >= 0.5) {
    hud.fps.textContent = 'FPS: ' + Math.round(fpsFrames / fpsTime);
    fpsFrames = 0;
    fpsTime = 0;
  }
  // Kuzatish rejimi (o'yinchi o'lgan): o'yin davom etadi, kamera botni kuzatadi
  if (mode === 'dead') {
    update(dt);            // botlar, o'qlar va zona ishlashda davom etadi
    updateSpectateCamera();
    sky.position.copy(camera.position);
    drawMinimap();
    renderer.render(scene, camera);
    return;
  }
  // Kamera avval yangilanadi, shuning uchun shoot() ichidagi raycaster
  // eng so'nggi sichqoncha burilishiga (nishonga) mos keladi — o'q aniq tegadi.
  // 1-shaxs: kamera ko'zda. 3-shaxs: kamera orqada (pitch hisobga olinadi),
  // devor bo'lsa masofa qisqaradi — kamera devor ichiga kirmaydi.
  const targetDist = thirdPerson ? 4.2 : 0;
  camDist += (targetDist - camDist) * Math.min(1, dt * 8); // yumshoq o'tish
  // O'ng vektor (o'yinchi qaragan tomonga nisbatan o'ng): yelka surilishi va peek uchun
  const rightV = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
  // 3-shaxsda kamera yonga surilmaydi: kamera biroz yuqorida bo'ladi,
  // shuning uchun tana markazdan pastda ko'rinadi (PUBG uslubi)
  const anchor = player.pos.clone().addScaledVector(rightV, lean * 0.55);
  const upOffset = camDist > 0.05 ? (camDist / 4.2) * 0.7 : 0; // kamera 0.7 balandda -> tana pastda
  if (camDist > 0.05) {
    const cp = Math.cos(player.pitch), sp = Math.sin(player.pitch);
    const back = new THREE.Vector3(
      Math.sin(player.yaw) * cp, -sp, Math.cos(player.yaw) * cp
    ); // ko'zdan orqaga yo'nalish
    let dist = camDist;
    // devor tekshiruvi: kamerani eng yaqin to'siqgacha qisqartiramiz.
    // MUHIM: eng uzoq nuqtani emas, eng yaqin to'siqni topamiz — aks holda
    // kamera devor orqali tashqariga sakrab ketadi (devor ortidagi ochiq joy ham "bo'sh" bo'ladi).
    for (let d = 0.4; d <= camDist; d += 0.2) {
      const px = anchor.x + back.x * d;
      const pz = anchor.z + back.z * d;
      const py = anchor.y + back.y * d + upOffset;
      let blocked = py < 0.4; // yer ostiga kirmasin
      if (!blocked) {
        for (const b of camBoxes) {
          if (px > b.min.x && px < b.max.x && pz > b.min.z && pz < b.max.z && py > b.min.y && py < b.max.y) { blocked = true; break; }
        }
      }
      if (blocked) { dist = Math.max(0.4, d - 0.2); break; }
      dist = d;
    }
    camera.position.set(
      anchor.x + back.x * dist,
      anchor.y + back.y * dist + upOffset,
      anchor.z + back.z * dist
    );
  } else {
    camera.position.copy(anchor);
  }
  camera.rotation.order = 'YXZ'; // avval yaw, keyin pitch — yon tomonga qaraganda ham pitch to'g'ri ishlaydi
  camera.rotation.set(player.pitch, player.yaw, lean * 0.18); // peekda kamera ham ozgina egiladi
  sky.position.copy(camera.position); // osmon gumbazi kamerani kuzatadi — quyosh "uchib" yurgandek ko'rinmaydi
  // Tana: o'yinchi qaragan tomonga buriladi, oyoqlar yurishda qimirlaydi
  { // tana har doim yangilanadi (1-shaxsda ham soyasi to'g'ri chiqishi uchun)
    // Holat pozalari yumshoq o'zgaradi: crouchAmt/proneAmt 0..1
    crouchAmt += ((stance === 'crouch' ? 1 : 0) - crouchAmt) * Math.min(1, dt * 10);
    proneAmt += ((stance === 'prone' ? 1 : 0) - proneAmt) * Math.min(1, dt * 8);
    // Tana yerga nisbatan: ko'z balandligi eyeH, tana oyog'i yerdan (pos.y - eyeH)
    // O'tirganda tana pastga tushadi (0.38) — bir oyoq bukilgan, biri tizzada bo'lsa, ikkalasi ham yerga tegadi
    playerBody.position.set(player.pos.x, player.pos.y - eyeH - crouchAmt * 0.38 + proneAmt * 0.26, player.pos.z); // yotganda tana yerga botib ketmasligi uchun biroz ko'taramiz
    playerBody.rotation.y = player.yaw + Math.PI;
    // Yotish: tana oldinga yotadi (bosh oldinda). O'tirish: tana biroz oldinga egiladi.
    // Aylanish tartibi YXZ — avval burilish, keyin egilish, shuning uchun yo'nalish to'g'ri bo'ladi.
    playerBody.rotation.order = 'YXZ';
    playerBody.rotation.x = proneAmt * Math.PI / 2 + crouchAmt * 0.18;
    playerBody.rotation.z = lean * 0.22 * (1 - proneAmt); // peek: yon tomonga egilish (yotganda yo'q)
    const limbs = playerBody.userData.limbs;
    const movingNow = keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD;
    // Oyoqlar ikki bo'lakli: son (legL/legR) + boldir (shinL/shinR, tizza bo'g'ini).
    // O'tirish (tizzada): chap oyoq bukilgan — son oldinga (-1.35), boldir pastga (+1.35), oyoq yerga bosilgan.
    // O'ng oyoq tizzada — son pastga (-0.3), boldir orqaga (+1.7) yerga yotgan.
    // Yotish: son biroz orqaga, boldir deyarli to'g'ri cho'ziladi.
    const thighLBase = crouchAmt * -1.35 + proneAmt * 0.15;
    const shinLBase = crouchAmt * 1.35 + proneAmt * 0.08;
    const thighRBase = crouchAmt * -0.3 + proneAmt * 0.15;
    const shinRBase = crouchAmt * 1.7 + proneAmt * 0.08;
    if (movingNow && player.onGround && !dropping) {
      playerBody.userData.walkPhase = (playerBody.userData.walkPhase || 0) + dt * 11;
      const ph = playerBody.userData.walkPhase;
      const swing = Math.sin(ph) * 0.55 * (1 - proneAmt) * (1 - crouchAmt * 0.6);
      limbs.legL.rotation.x = swing + thighLBase;
      limbs.legR.rotation.x = -swing + thighRBase;
      // Boldir: oyoq oldinga ko'tarilayotganda tizzadan bukiladi (yurishdagi tabiiy harakat)
      const bendScale = (1 - proneAmt) * (1 - crouchAmt * 0.7);
      limbs.shinL.rotation.x = shinLBase + Math.max(0, -Math.cos(ph)) * 0.6 * bendScale;
      limbs.shinR.rotation.x = shinRBase + Math.max(0, Math.cos(ph)) * 0.6 * bendScale;
    } else {
      limbs.legL.rotation.x = limbs.legL.rotation.x * 0.85 + thighLBase * 0.15;
      limbs.legR.rotation.x = limbs.legR.rotation.x * 0.85 + thighRBase * 0.15;
      limbs.shinL.rotation.x = limbs.shinL.rotation.x * 0.85 + shinLBase * 0.15;
      limbs.shinR.rotation.x = limbs.shinR.rotation.x * 0.85 + shinRBase * 0.15;
    }
    // Qo'llar: yelka oldinga, tirsak (bilak) avtomatni ushlash uchun bukilgan.
    // Yotganda tirsaklar yerga tayanadi — bilak biroz ko'proq bukiladi.
    const foreLBase = -0.35 - proneAmt * 0.25;
    const foreRBase = -1.42 - proneAmt * 0.25;
    limbs.foreL.rotation.x = limbs.foreL.rotation.x * 0.85 + foreLBase * 0.15;
    limbs.foreR.rotation.x = limbs.foreR.rotation.x * 0.85 + foreRBase * 0.15;
  }
  // ADS yumshoq o'tishi: FOV 75 -> 50, crosshair kichrayadi
  const adsTarget = (ads && !thirdPerson && !dropping && !inPlane) ? 1 : 0;
  adsAmt += (adsTarget - adsAmt) * Math.min(1, dt * 12);
  if (Math.abs(adsTarget - adsAmt) < 0.001) adsAmt = adsTarget;
  camera.fov = 75 - adsAmt * 25;
  camera.updateProjectionMatrix();
  hud.cross.classList.toggle('ads', adsAmt > 0.5);
  if (mode === 'play') update(dt);
  drawMinimap();
  renderer.render(scene, camera);
}
animate();
