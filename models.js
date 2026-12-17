// 3D shakllar: dushman (odam) va qurol (birinchi shaxs ko'rinishi)
// Bu fayl faqat shakl yasaydi; o'yin qoidalari game.js da.

// Teksturalar bir marta yasaladi va hamma joyda qayta ishlatiladi (xotira tejaladi)
let _camoTex = null, _woodTex = null, _barkTex = null, _leafTex = null, _corrTex = null, _chuteTex = null;
function camoTex() { if (!_camoTex) _camoTex = makeCamoTexture(); return _camoTex; }
function woodTex() { if (!_woodTex) _woodTex = makeWoodTexture(); return _woodTex; }
function barkTex() { if (!_barkTex) _barkTex = makeBarkTexture(); return _barkTex; }
function leafTex() { if (!_leafTex) _leafTex = makeLeafTexture(); return _leafTex; }
function corrTex() { if (!_corrTex) _corrTex = makeCorrugatedTexture(); return _corrTex; }
function chuteTex() { if (!_chuteTex) _chuteTex = makeChuteTexture(); return _chuteTex; }

// ---------- Odam ----------
// CapsuleGeometry — ikki uchi yumaloq "kolbasa" shakl. Odam a'zolari uchun qulay.
function createHuman() {
  const g = new THREE.Group();

  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.8 });
  const shirt = new THREE.MeshStandardMaterial({ map: camoTex(), roughness: 0.85 }); // harbiy kamo ko'ylak
  const pants = new THREE.MeshStandardMaterial({ map: camoTex(), color: 0x8f8f7f, roughness: 0.9 }); // kamo shim (to'qroq tus)
  const boot = new THREE.MeshStandardMaterial({ color: 0x1a1d24 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x16181c });

  // Tana (ko'krak qismi)
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.4, 4, 12), shirt);
  torso.position.y = 1.25;
  torso.userData.hitbox = 'body'; // faqat tana/bosh hit deb hisoblaladi
  g.add(torso);

  // Bosh va soch
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin);
  head.position.y = 1.86;
  head.userData.hitbox = 'head'; // faqat tana/bosh hit deb hisoblaladi
  g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.178, 16, 12), dark);
  hair.scale.y = 0.6;
  hair.position.y = 1.94;
  g.add(hair);

  // Ko'zlar (odam oldi +z tomonga qaraydi)
  for (const sx of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), dark);
    eye.position.set(sx, 1.88, 0.155);
    g.add(eye);
  }

  // Qo'l va oyoqlar: har biri "pivot" (bo'g'in) guruhi ichida,
  // shuning uchun rotation.x bilan bo'g'indan aylanadi (yurish/yugurish).
  function limb(x, y, r, len, mat, childY, extraY) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat);
    mesh.position.y = childY;
    pivot.add(mesh);
    if (extraY) { // poyabzal
      const b = new THREE.Mesh(new THREE.BoxGeometry(r * 2.2, 0.12, 0.3), boot);
      b.position.set(0, extraY, 0.05);
      pivot.add(b);
    }
    g.add(pivot);
    return pivot;
  }

  // Oyoq ikki bo'lakli: son (thigh) + boldir (shin), tizza bo'g'ini bilan.
  // Shuning uchun o'tirganda tizza tabiiy bukiladi, yurishda boldir orqaga bukiladi.
  function makeLeg(x) {
    const thigh = new THREE.Group();
    thigh.position.set(x, 0.88, 0);
    const thighMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 4, 10), pants);
    thighMesh.position.y = -0.22;
    thigh.add(thighMesh);
    const shin = new THREE.Group();
    shin.position.y = -0.45; // tizza bo'g'ini
    thigh.add(shin);
    const shinMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.3, 4, 10), pants);
    shinMesh.position.y = -0.2;
    shin.add(shinMesh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.3), boot);
    shoe.position.set(0, -0.38, 0.05);
    shin.add(shoe);
    g.add(thigh);
    return { thigh, shin };
  }
  const legObjL = makeLeg(-0.14);
  const legObjR = makeLeg(0.14);
  const legL = legObjL.thigh, shinL = legObjL.shin;
  const legR = legObjR.thigh, shinR = legObjR.shin;
  // Qo'l ikki bo'lakli: yelka (yuqori qo'l) + bilak (fore), tirsak bo'g'ini bilan.
  // Shuning uchun tirsak tabiiy bukiladi — avtomatni ushlaganda bilak oldinga egiladi.
  function makeArm(x) {
    const upper = new THREE.Group();
    upper.position.set(x, 1.52, 0);
    const upperMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 4, 10), shirt);
    upperMesh.position.y = -0.16;
    upper.add(upperMesh);
    const fore = new THREE.Group();
    fore.position.y = -0.32; // tirsak bo'g'ini
    upper.add(fore);
    const foreMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 4, 10), shirt);
    foreMesh.position.y = -0.15;
    fore.add(foreMesh);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), skin);
    hand.position.y = -0.34;
    fore.add(hand);
    g.add(upper);
    return { upper, fore };
  }
  const armObjL = makeArm(-0.27);
  const armObjR = makeArm(0.27);
  const armL = armObjL.upper, foreL = armObjL.fore;
  const armR = armObjR.upper, foreR = armObjR.fore;
  // Qo'llar avtomat ushlab oldinga cho'zilgan (mushtakka o'xshash turish)
  // Chap qo'l avtomat old qismiga (o'qdon ustiga) yetadi, o'ng qo'l tutqichda.
  armL.rotation.set(-1.0, 0, 0.5);   // chap yelka: oldinga + o'rtaga
  armR.rotation.set(-0.15, 0, -0.3); // o'ng yelka: pastda, tanaga yaqin
  foreL.rotation.set(-0.35, 0, -0.15); // chap tirsak: bilak oldinga
  foreR.rotation.x = -1.42; // o'ng tirsak: bilak oldinga — avtomat tutqichga yetadi

  // Qo'lda AK-47: 1-shaxsdagi batafsil model, o'ng bilakka (foreR) biriktirilgan,
  // shuning uchun qo'l bilan birga aylanadi.
  const rifle = createAK47();
  rifle.scale.setScalar(0.8);          // odam bo'yiga mos kichikroq
  rifle.position.set(0, -0.30, 0.02);  // kaft (qo'l) turgan joyda
  rifle.rotation.order = 'YXZ';
  // Stvol oldinga (bilak yo'nalishiga), nishonlar tepaga qaraydi
  rifle.rotation.set(-Math.PI / 2, Math.PI, 0);
  foreR.add(rifle);

  g.userData.limbs = { legL, legR, shinL, shinR, armL, armR, foreL, foreR };
  g.userData.rifle = rifle;
  return g;
}

// ---------- Qurol (birinchi shaxs) ----------
// Qurol kameraga bola sifatida qo'shiladi, shuning uchun u doim ekranda ko'rinadi.
// AK-47 modeli: faqat qurolning o'zi (qo'llar va yenglar yo'q).
// 1-shaxs qurolida ham, 3-shaxsda qo'ldagi qurolda ham shu model ishlatiladi.
function createAK47() {
  const gun = new THREE.Group();

  // AK-47: qora metall + jigarrang yog'och qismlar
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f36, metalness: 0.7, roughness: 0.35 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1c1f24, metalness: 0.5, roughness: 0.5 });
  const wood = new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.75 });

  function box(w, h, d, x, y, z, mat, rx) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    gun.add(m);
    return m;
  }

  // Asosiy korpus (qabul qismi)
  box(0.07, 0.1, 0.4, 0, 0, -0.02, metal);
  // Qopqoq (yuqori metall qism)
  box(0.06, 0.035, 0.24, 0, 0.065, 0.02, darkMetal);

  // Stvol (barrel): oldinga chiqib turadi
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 12), metal);
  barrel.rotation.x = Math.PI / 2; // silindrni y o'qidan z o'qiga yotqizamiz
  barrel.position.set(0, 0.02, -0.46);
  gun.add(barrel);
  // Gaz trubkasi — stvolning ustida, parallel
  const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 10), darkMetal);
  gasTube.rotation.x = Math.PI / 2;
  gasTube.position.set(0, 0.075, -0.36);
  gun.add(gasTube);
  // Gaz bloki (stvol va trubkani bog'lovchi qism)
  box(0.04, 0.09, 0.05, 0, 0.05, -0.5, metal);

  // Yog'och o'qdon (handguard) — stvolni pastdan va yonlardan o'raydi
  box(0.075, 0.075, 0.24, 0, -0.01, -0.28, wood);
  // Oldingi nishon (mushka) — stvol uchida
  box(0.015, 0.075, 0.02, 0, 0.075, -0.62, darkMetal);
  // Orqa nishon (qulflar)
  box(0.04, 0.02, 0.05, 0, 0.085, -0.16, darkMetal);
  // Qizil nuqta nishoni (red dot): kichik korpus + qizil nuqta — ADS da markazga keladi
  box(0.055, 0.07, 0.09, 0, 0.135, -0.14, darkMetal);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  dot.position.set(0, 0.15, -0.14);
  gun.add(dot);

  // Yog'och yelka qismi (stock) — orqaga, biroz pastga qiyalangan
  box(0.055, 0.13, 0.38, 0, -0.04, 0.34, wood, 0.16);
  // Yog'och tutqich (grip)
  box(0.05, 0.15, 0.07, 0, -0.13, 0.14, wood, -0.3);

  // Qiyshiq o'q qutisi (magazine): 3 ta qismdan "banan" shakli yasaladi
  box(0.045, 0.1, 0.085, 0, -0.09, -0.11, darkMetal, 0.15);
  box(0.045, 0.1, 0.085, 0, -0.17, -0.13, darkMetal, 0.35);
  box(0.045, 0.09, 0.085, 0, -0.24, -0.17, darkMetal, 0.55);

  return gun;
}

// 1-shaxs quroli: AK-47 + qo'llar, yenglar va o'q olovi
function createGun() {
  const gun = createAK47();
  const hand = new THREE.MeshStandardMaterial({ color: 0xd9a066, roughness: 0.8 });
  const sleeve = new THREE.MeshStandardMaterial({ map: camoTex(), roughness: 0.85 });

  // Ikki nuqta orasida silindr (yeng) yasaydigan yordamchi funksiya
  function tube(p1, p2, r, mat) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, 10), mat);
    // kapsulaning o'qi y bo'ylab; uni p1->p2 yo'nalishiga buramiz
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    gun.add(m);
    return m;
  }

  // O'ng qo'l: tutqichni qamrab oladi (tutqich burchagiga mos qiyshiq)
  const handR = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.08, 4, 12), hand);
  handR.position.set(0.01, -0.14, 0.145);
  handR.rotation.x = -0.3;
  handR.scale.set(1, 1, 1.15);
  gun.add(handR);
  // Bosh barmoq
  const thumbR = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.05, 4, 8), hand);
  thumbR.position.set(-0.045, -0.11, 0.1);
  thumbR.rotation.x = -0.5;
  gun.add(thumbR);

  // Chap qo'l: yog'och o'qdonni pastdan ushlab turadi (o'qi z bo'ylab)
  const handL = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.1, 4, 12), hand);
  handL.rotation.x = Math.PI / 2;
  handL.position.set(0, -0.045, -0.29);
  gun.add(handL);

  // Yenglar: qo'ldan boshlanib, pastga-orqaga (kameraga) qarab ketadi
  tube(new THREE.Vector3(0.02, -0.18, 0.18), new THREE.Vector3(0.11, -0.5, 0.55), 0.052, sleeve);
  tube(new THREE.Vector3(-0.02, -0.09, -0.27), new THREE.Vector3(-0.3, -0.52, 0.02), 0.05, sleeve);

  // O'q chiqishida porlash (muzzle flash) — odatda yashirin
  const flash = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xffdd66, transparent: true, opacity: 0.9 })
  );
  flash.position.set(0, 0.02, -0.58);
  flash.visible = false;
  gun.add(flash);

  gun.userData = { flash, flashTime: 0, recoil: 0, base: new THREE.Vector3(0.24, -0.22, -0.42) };
  gun.position.copy(gun.userData.base);
  return gun;
}

// ---------- Dushman o'qi ----------
// Kichik, yorqin shar. MeshBasicMaterial — yorug'likka bog'liq emas, doim yorqin ko'rinadi.
function createBullet() {
  // Uzunchoq kapsula = uchayotgan o'q izi (tracer) — o'yinchi o'qidek uzun yorqin chiziq
  const geo = new THREE.CapsuleGeometry(0.035, 1.6, 4, 8);
  geo.rotateX(Math.PI / 2); // uzun o'qi z yo'nalishiga (old-orqa) yotadi
  return new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: 0xffd24a })
  );
}

// ---------- Daraxt (Erangel o'rmonlari uchun) ----------
function createTree() {
  const g = new THREE.Group();

  // Tana (shox): silindr
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 3, 8),
    new THREE.MeshStandardMaterial({ map: barkTex(), bumpMap: barkTex(), bumpScale: 0.6, roughness: 0.95 })
  );
  trunk.position.y = 1.5;
  g.add(trunk);

  // Barglar: 3 ta konus (uchli "qalpoq"), ustma-ust
  const leafMat = new THREE.MeshStandardMaterial({ map: leafTex(), bumpMap: leafTex(), bumpScale: 0.5, roughness: 0.9 });
  const sizes = [[2.6, 3.0, 4.0], [2.0, 2.6, 5.4], [1.3, 2.2, 6.6]];
  for (const [r, h, y] of sizes) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), leafMat);
    cone.position.y = y;
    g.add(cone);
  }
  return g;
}

// ---------- Samolyot (osmondan uchib o'tadi) ----------
function createPlane() {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ map: corrTex(), color: 0xe8ecf2, roughness: 0.5, metalness: 0.3 });
  const blue = new THREE.MeshStandardMaterial({ color: 0x2b5fa8, roughness: 0.6 });

  // Fyuzelyaj (korpus) — silindr, uchayotgan tomonga (+x) qaratilgan
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.8, 12, 12), body);
  fuselage.rotation.z = Math.PI / 2;
  g.add(fuselage);

  // Qanotlar
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.25, 14), blue);
  g.add(wing);

  // Dum qanoti
  const tail = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 5), blue);
  tail.position.x = -5.4;
  g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.2, 0.2), blue);
  fin.position.set(-5.4, 1.1, 0);
  g.add(fin);

  return g;
}

// ---------- Parashyut (gumbaz + arqonlar) ----------
// Guruhning markazi — o'yinchining ko'zi (kamera) balandligi
function createChute() {
  const g = new THREE.Group();

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: chuteTex(), roughness: 0.85, side: THREE.DoubleSide })
  );
  dome.scale.y = 0.62;      // gumbazni yassilatamiz
  dome.position.y = 3.0;
  g.add(dome);

  // Arqonlar: gumbaz chetidan yelkalargacha
  const ropeMat = new THREE.LineBasicMaterial({ color: 0x222222 });
  const pts = [[-1.8, 3.0, 0.6], [1.8, 3.0, 0.6], [-1.8, 3.0, -0.6], [1.8, 3.0, -0.6]];
  for (const [x, y, z] of pts) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, y, z),
        new THREE.Vector3(x * 0.2, 0.1, z * 0.2),
      ]),
      ropeMat
    );
    g.add(line);
  }
  return g;
}
