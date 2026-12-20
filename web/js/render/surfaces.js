// Surfaces: procedurally generated, tileable textures for the playing field
// of the board (2D and 3D) and the table top (3D).

function hash(n) { const s = Math.sin(n * 91.345 + 7.13) * 47453.5453; return s - Math.floor(s); }

function noiseCanvas(size, base, paint) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, size, size);
  paint(g, size);
  return c;
}

function felt(base, light, dark) {
  return (size) => noiseCanvas(size, base, (g, s) => {
    const img = g.getImageData(0, 0, s, s);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (hash(i * 0.25) - 0.5) * 26;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    g.putImageData(img, 0, 0);
    g.globalAlpha = 0.08;
    for (let i = 0; i < 300; i++) {
      g.strokeStyle = i % 2 ? light : dark;
      const x = hash(i) * s, y = hash(i + 99) * s, a = hash(i + 7) * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.stroke();
    }
  });
}

function wood(base, line) {
  return (size) => noiseCanvas(size, base, (g, s) => {
    for (let i = 0; i < 70; i++) {
      g.globalAlpha = 0.05 + hash(i) * 0.12;
      g.strokeStyle = i % 4 ? line : '#ffffff';
      g.lineWidth = 0.5 + hash(i + 3) * 2.5;
      const y0 = hash(i + 11) * s;
      g.beginPath();
      for (let x = 0; x <= s; x += 8) {
        const y = y0 + Math.sin((x / s) * Math.PI * 2 + i) * 3 + Math.sin((x / s) * Math.PI * 6 + i * 2) * 1.2;
        if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    }
    // plank seams
    g.globalAlpha = 0.35;
    g.strokeStyle = '#1a0a02';
    g.lineWidth = 1.5;
    for (const y of [0, s / 2]) { g.beginPath(); g.moveTo(0, y + 0.75); g.lineTo(s, y + 0.75); g.stroke(); }
  });
}

function marble(base, vein) {
  return (size) => noiseCanvas(size, base, (g, s) => {
    g.strokeStyle = vein;
    for (let i = 0; i < 18; i++) {
      g.globalAlpha = 0.08 + hash(i) * 0.25;
      g.lineWidth = 0.4 + hash(i + 2) * 2;
      let x = hash(i + 5) * s, y = 0;
      g.beginPath(); g.moveTo(x, y);
      while (y < s) { y += 10; x += (hash(i * 31 + y) - 0.5) * 24; g.lineTo(x, y); }
      g.stroke();
    }
  });
}

function leather(base, light, dark) {
  return (size) => noiseCanvas(size, base, (g, s) => {
    const img = g.getImageData(0, 0, s, s);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (hash(i * 0.37) - 0.5) * 18;
      d[i] += n; d[i + 1] += n * 0.8; d[i + 2] += n * 0.6;
    }
    g.putImageData(img, 0, 0);
    // pebbled grain and soft creases
    for (let i = 0; i < 900; i++) {
      g.globalAlpha = 0.06 + hash(i + 3) * 0.06;
      g.fillStyle = i % 3 ? dark : light;
      g.beginPath(); g.arc(hash(i) * s, hash(i + 50) * s, 1 + hash(i + 9) * 2.2, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = dark;
    for (let i = 0; i < 14; i++) {
      g.globalAlpha = 0.08;
      g.lineWidth = 1;
      let x = hash(i + 70) * s, y = hash(i + 90) * s;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (hash(i * 7 + k) - 0.5) * 40; y += (hash(i * 13 + k) - 0.5) * 40; g.lineTo(x, y); }
      g.stroke();
    }
  });
}

function neonGrid(base, line) {
  return (size) => noiseCanvas(size, base, (g, s) => {
    g.strokeStyle = line;
    g.globalAlpha = 0.16;
    g.lineWidth = 1;
    const n = 8;
    for (let i = 0; i <= n; i++) {
      const v = (i / n) * s + 0.5;
      g.beginPath(); g.moveTo(v, 0); g.lineTo(v, s); g.stroke();
      g.beginPath(); g.moveTo(0, v); g.lineTo(s, v); g.stroke();
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 40; i++) { g.fillStyle = '#ffffff'; g.fillRect(hash(i) * s, hash(i + 4) * s, 1, 1); }
  });
}

export const SURFACES = {
  felt_green: { name: { en: 'Green felt', sv: 'Grön filt' }, rim: '#3b2414', stud: '#d6b25c', tex: felt('#1f6b45', '#4fae7c', '#0b3a22') },
  felt_red: { name: { en: 'Red felt', sv: 'Röd filt' }, rim: '#2a1208', stud: '#e0c070', tex: felt('#8e1f25', '#d0545a', '#4a0a0e') },
  felt_blue: { name: { en: 'Blue felt', sv: 'Blå filt' }, rim: '#1a1a22', stud: '#c0c8d8', tex: felt('#1d4f86', '#5a8ccc', '#0b2848') },
  wood_oak: { name: { en: 'Oak table', sv: 'Ekbord' }, rim: '#3a2210', stud: '#e8c66a', tex: wood('#a06a3a', '#4a2a10') },
  wood_dark: { name: { en: 'Dark walnut', sv: 'Mörk valnöt' }, rim: '#140904', stud: '#c9a24a', tex: wood('#4e2c16', '#1a0a03') },
  marble: { name: { en: 'White marble', sv: 'Vit marmor' }, rim: '#5a5048', stud: '#c9a24a', tex: marble('#e9e4dc', '#6f6a66') },
  leather: { name: { en: 'Leather', sv: 'Läder' }, rim: '#2b1a12', stud: '#e0b860', tex: leather('#6a3e22', '#a87048', '#2a140a') },
  neon: { name: { en: 'Neon grid', sv: 'Neonrutnät' }, rim: '#120a24', stud: '#ff3fb4', tex: neonGrid('#0b0618', '#7a3cff') },
};

export const SURFACE_IDS = Object.keys(SURFACES);

const texCache = new Map();
export function surfaceCanvas(id, size = 256) {
  const key = id + ':' + size;
  if (!texCache.has(key)) texCache.set(key, (SURFACES[id] || SURFACES.felt_green).tex(size));
  return texCache.get(key);
}

// 2D pattern helper used by board2d.js
for (const [id, s] of Object.entries(SURFACES)) {
  s.pattern = (ctx, size) => ctx.createPattern(surfaceCanvas(id, size), 'repeat');
}
