// Effektlar: tekstura yordamchisi va ovozlar
// Tekstura — rasm; u obyektning yuzasiga "yopishadi" va sirtni haqiqiyroq qiladi.
// Asosiy teksturalar textures.js va textures2.js fayllarida.

function canvasTexture(size, draw, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; // naqsh chetlarida takrorlanadi
  t.repeat.set(repeatX || 1, repeatY || 1);  // necha marta takrorlanishi
  t.encoding = THREE.sRGBEncoding;           // ranglar to'g'ri chiqishi uchun
  t.anisotropy = 8;                           // uzoqdan ham aniq ko'rinishi uchun
  return t;
}

// ---------- Ovozlar (Web Audio) ----------
// Brauzer ovoz chiqarishga ruxsatni birinchi bosishdan keyin beradi.
const sfx = {
  ctx: null,
  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    return this.ctx;
  },

  // Shovqin portlashi: o'q ovozi uchun (filtr baland tovushlarni kesadi)
  burst({ dur = 0.14, vol = 0.35, cutoff = 1400, thump = 130 }) {
    const c = this.init();
    if (!c) return;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start();
    if (thump) { // past "gumbur" — tanani his qildiradi
      const o = c.createOscillator();
      const og = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(thump, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(40, c.currentTime + 0.12);
      og.gain.setValueAtTime(vol * 0.8, c.currentTime);
      og.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.15);
      o.connect(og); og.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.16);
    }
  },

  tone({ freq = 880, to = freq, dur = 0.08, vol = 0.12, type = 'triangle' }) {
    const c = this.init();
    if (!c) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, to), c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  },

  shot() { this.burst({ dur: 0.16, vol: 0.4, cutoff: 1800, thump: 150 }); },
  enemyShot() { this.burst({ dur: 0.1, vol: 0.16, cutoff: 1100, thump: 90 }); },
  hit() { this.tone({ freq: 1400, to: 600, dur: 0.09, vol: 0.16, type: 'square' }); },
  hurt() { this.tone({ freq: 220, to: 70, dur: 0.22, vol: 0.22, type: 'sawtooth' }); },
  pickup() { this.tone({ freq: 700, to: 1100, dur: 0.12, vol: 0.14, type: 'triangle' }); },
};
