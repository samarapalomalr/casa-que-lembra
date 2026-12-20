// Texturas pintadas por código em canvas (256×256 cada). A ordem segue TEX em house.js.
const S = 256;

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function canvas() { const c = document.createElement("canvas"); c.width = c.height = S; return c; }

/** Sujeira, manchas e granulado, para nada parecer limpo demais. */
function grime(g, r, amount = 1, dark = true) {
  for (let i = 0; i < 60 * amount; i++) {
    const x = r() * S, y = r() * S, rad = 4 + r() * 40;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.05 + r() * 0.08 * amount;
    grd.addColorStop(0, dark ? `rgba(20,12,6,${a})` : `rgba(255,250,235,${a})`);
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 18 * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

/** Manchas de umidade escorrendo do teto. */
function damp(g, r, n = 4) {
  for (let i = 0; i < n; i++) {
    const x = r() * S, w = 10 + r() * 30, h = 40 + r() * 140;
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, "rgba(40,30,15,0.28)"); grd.addColorStop(1, "rgba(40,30,15,0)");
    g.fillStyle = grd; g.beginPath(); g.ellipse(x, 0, w, h, 0, 0, Math.PI * 2); g.fill();
  }
}

function wood(g, r, base = [92, 58, 34], plank = 32, vertical = false) {
  for (let i = 0; i < S / plank; i++) {
    const k = 0.8 + r() * 0.35;
    g.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`;
    if (vertical) g.fillRect(i * plank, 0, plank, S); else g.fillRect(0, i * plank, S, plank);
    for (let j = 0; j < 40; j++) {
      g.strokeStyle = `rgba(30,15,5,${0.06 + r() * 0.1})`; g.lineWidth = 1;
      g.beginPath();
      if (vertical) { const x = i * plank + r() * plank; g.moveTo(x, 0); g.bezierCurveTo(x + r() * 4 - 2, S / 3, x + r() * 4 - 2, (2 * S) / 3, x, S); }
      else { const y = i * plank + r() * plank; g.moveTo(0, y); g.bezierCurveTo(S / 3, y + r() * 4 - 2, (2 * S) / 3, y + r() * 4 - 2, S, y); }
      g.stroke();
    }
    g.fillStyle = "rgba(10,5,2,0.6)";
    if (vertical) g.fillRect(i * plank, 0, 2, S); else g.fillRect(0, i * plank, S, 2);
    // juntas entre tábuas
    const cut = r() * S;
    if (vertical) g.fillRect(i * plank, cut, plank, 2); else g.fillRect(cut, i * plank, 2, plank);
  }
}

/** Papel de parede: fundo, padrão repetido e rodapé de madeira. */
function wallpaper(g, r, bg, fg, pattern) {
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.fillStyle = fg; g.strokeStyle = fg;
  pattern(g, r);
  g.globalCompositeOperation = "destination-over"; g.fillStyle = bg; g.fillRect(0, 0, S, S); g.globalCompositeOperation = "source-over";
  grime(g, r, 1.2);
  damp(g, r, 3);
  // rodapé
  g.fillStyle = "#2b1a0e"; g.fillRect(0, S - 22, S, 22);
  g.fillStyle = "#3d2614"; g.fillRect(0, S - 22, S, 4);
  // descascado
  for (let i = 0; i < 3; i++) {
    const x = r() * S, y = 30 + r() * 150;
    g.fillStyle = "rgba(200,190,160,0.55)";
    g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x + (r() - 0.3) * 26, y + (r() - 0.3) * 26); g.fill();
  }
}

function damask(g, r) {
  for (let y = -32; y < S + 32; y += 64) for (let x = 0; x <= S; x += 64) {
    const ox = (y / 64) % 2 ? 32 : 0;
    g.save(); g.translate(x + ox, y + 32);
    g.beginPath();
    g.moveTo(0, -22); g.bezierCurveTo(14, -12, 14, 6, 0, 22); g.bezierCurveTo(-14, 6, -14, -12, 0, -22);
    g.fill();
    g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.globalCompositeOperation = "destination-out"; g.fill(); g.globalCompositeOperation = "source-over";
    g.restore();
  }
}
const stripes = (w, gap) => (g) => { for (let x = 0; x < S; x += gap) g.fillRect(x, 0, w, S); };
function stars(g, r) {
  for (let i = 0; i < 40; i++) {
    const x = (i * 53) % S, y = (i * 97) % S, s = 5 + (i % 3) * 2;
    g.save(); g.translate(x, y); g.beginPath();
    for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5, rr = k % 2 ? s / 2.4 : s; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    g.fill(); g.restore();
  }
}
function flowers(g, r) {
  for (let i = 0; i < 26; i++) {
    const x = (i * 71) % S, y = (i * 113) % S;
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 5, 3, a, 0, Math.PI * 2); g.fill(); }
  }
}

/** Figura humana vista de frente, sem rosto detalhado (de longe, no escuro, é uma silhueta). */
function person(g, r, o) {
  g.clearRect(0, 0, S, S);
  const cx = 128, w = o.broad ? 30 : 25;
  // pernas
  g.fillStyle = o.pants || o.skin;
  if (!o.gown) { g.fillRect(cx - 16, 160, 13, 90); g.fillRect(cx + 3, 160, 13, 90); }
  else { g.fillStyle = o.skin; g.fillRect(cx - 12, 226, 9, 26); g.fillRect(cx + 3, 226, 9, 26); }
  // tronco
  g.fillStyle = o.dress;
  g.beginPath();
  if (o.gown) { g.moveTo(cx - w, 70); g.lineTo(cx + w, 70); g.lineTo(cx + 40, 230); g.lineTo(cx - 40, 230); }
  else if (o.coat) { g.moveTo(cx - w, 70); g.lineTo(cx + w, 70); g.lineTo(cx + 32, 190); g.lineTo(cx - 32, 190); }
  else { g.moveTo(cx - w, 70); g.lineTo(cx + w, 70); g.lineTo(cx + w - 4, 165); g.lineTo(cx - w + 4, 165); }
  g.closePath(); g.fill();
  if (o.stripes) { g.fillStyle = o.dress2; for (let y = 76; y < 250; y += 12) { g.fillRect(cx - 34, y, 68, 4); } g.globalCompositeOperation = "destination-in"; g.fillStyle = "#000"; g.beginPath(); g.moveTo(cx - w, 70); g.lineTo(cx + w, 70); g.lineTo(cx + w - 4, 165); g.lineTo(cx - w + 4, 165); g.closePath(); g.rect(cx - 16, 160, 32, 90); g.fill(); g.globalCompositeOperation = "source-over"; g.fillStyle = o.dress; g.fillRect(cx - 16, 160, 13, 90); g.fillRect(cx + 3, 160, 13, 90); g.fillStyle = o.dress2; for (let y = 166; y < 250; y += 12) { g.fillRect(cx - 16, y, 13, 4); g.fillRect(cx + 3, y, 13, 4); } }
  else { g.fillStyle = o.dress2; g.fillRect(cx - 2, 76, 4, o.gown ? 150 : 90); }
  // braços
  g.fillStyle = o.dress; g.beginPath(); g.ellipse(cx - w - 4, 112, 7, 42, 0.1, 0, Math.PI * 2); g.ellipse(cx + w + 4, 112, 7, 42, -0.1, 0, Math.PI * 2); g.fill();
  g.fillStyle = o.skin; g.beginPath(); g.ellipse(cx - w - 8, 156, 5, 8, 0, 0, Math.PI * 2); g.ellipse(cx + w + 8, 156, 5, 8, 0, 0, Math.PI * 2); g.fill();
  // pescoço e cabeça
  g.fillStyle = o.skin; g.fillRect(cx - 6, 56, 12, 16);
  if (o.longHair) { g.fillStyle = o.hair; g.beginPath(); g.ellipse(cx, 52, 25, 30, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 25, 46, 50, 46); }
  g.fillStyle = o.skin; g.beginPath(); g.ellipse(cx, 40, 18, 22, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = o.hair; g.beginPath(); g.ellipse(cx, 30, 20, 15, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 20, 26, 40, 8);
  g.fillStyle = "rgba(20,12,8,0.55)"; g.fillRect(cx - 9, 38, 5, 3); g.fillRect(cx + 4, 38, 5, 3);
  // sombra de baixo para cima e granulado
  const sh = g.createLinearGradient(0, 0, 0, S); sh.addColorStop(0, "rgba(0,0,0,0)"); sh.addColorStop(1, "rgba(0,0,0,0.35)");
  g.globalCompositeOperation = "source-atop"; g.fillStyle = sh; g.fillRect(0, 0, S, S); g.globalCompositeOperation = "source-over";
}

const painters = [
  // 0 piso de madeira
  (g, r) => { wood(g, r, [96, 60, 34], 32); grime(g, r, 1); },
  // 1 piso de ladrilho xadrez
  (g, r) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#2a2624" : "#cfc6b0"; g.fillRect(x * 64, y * 64, 64, 64); }
    g.strokeStyle = "rgba(0,0,0,0.5)"; for (let i = 0; i <= 4; i++) { g.strokeRect(0, i * 64, S, 0); g.strokeRect(i * 64, 0, 0, S); }
    for (let i = 0; i < 8; i++) { g.strokeStyle = "rgba(0,0,0,0.4)"; g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30; y += (r() - 0.5) * 30; g.lineTo(x, y); } g.stroke(); }
    grime(g, r, 1.3);
  },
  // 2 teto de estuque
  (g, r) => { g.fillStyle = "#b8b0a0"; g.fillRect(0, 0, S, S); grime(g, r, 1.6); damp(g, r, 5); g.strokeStyle = "rgba(60,50,40,0.35)"; for (let i = 0; i < 5; i++) { g.beginPath(); let x = r() * S, y = r() * S; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 40; y += (r() - 0.5) * 40; g.lineTo(x, y); } g.stroke(); } },
  // 3 hall: damasco verde
  (g, r) => wallpaper(g, r, "#3b4a36", "#4d5f45", damask),
  // 4 sala: damasco vinho
  (g, r) => wallpaper(g, r, "#5a2424", "#6e2f2c", damask),
  // 5 jantar: listras bege
  (g, r) => wallpaper(g, r, "#a89470", "#968260", stripes(10, 32)),
  // 6 azulejo branco (cozinha e banheiro)
  (g, r) => {
    g.fillStyle = "#cfd0c6"; g.fillRect(0, 0, S, S);
    g.fillStyle = "#e3e3d8"; for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) g.fillRect(x + 2, y + 2, 28, 28);
    g.fillStyle = "#2f5a6e"; g.fillRect(0, 120, S, 10);
    grime(g, r, 1.6); damp(g, r, 3);
  },
  // 7 escritório: lambri de madeira escura
  (g, r) => { wood(g, r, [60, 36, 20], 42, true); g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 150, S, 6); grime(g, r, 1); },
  // 8 corredor: listras cinza
  (g, r) => wallpaper(g, r, "#5a5a56", "#4a4a47", stripes(18, 40)),
  // 9 quarto das crianças: estrelas sobre amarelo
  (g, r) => wallpaper(g, r, "#b49a52", "#d8c27a", stars),
  // 10 quarto da Lúcia: flores sobre rosa
  (g, r) => wallpaper(g, r, "#9c6c6c", "#b88480", flowers),
  // 11 quarto dos pais: azul acinzentado
  (g, r) => wallpaper(g, r, "#4e5a66", "#5c6a77", damask),
  // 12 quarto azul: azul fundo com rabiscos infantis
  (g, r) => {
    wallpaper(g, r, "#1f3352", "#253c5e", stars);
    g.strokeStyle = "rgba(230,230,240,0.55)"; g.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const x = 30 + r() * 180, y = 60 + r() * 90;
      g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.moveTo(x, y + 8); g.lineTo(x, y + 30); g.moveTo(x - 10, y + 16); g.lineTo(x + 10, y + 16); g.moveTo(x, y + 30); g.lineTo(x - 7, y + 44); g.moveTo(x, y + 30); g.lineTo(x + 7, y + 44); g.stroke();
    }
    g.font = "16px serif"; g.fillStyle = "rgba(230,230,240,0.5)"; g.fillText("NINA", 150, 70);
  },
  // 13 janela com lua
  (g, r) => {
    wallpaper(g, r, "#46413a", "#504a42", stripes(2, 64));
    g.fillStyle = "#1a120a"; g.fillRect(58, 36, 140, 168);
    const sky = g.createLinearGradient(0, 40, 0, 200); sky.addColorStop(0, "#1c2a44"); sky.addColorStop(1, "#3b4a60");
    g.fillStyle = sky; g.fillRect(66, 44, 124, 152);
    g.fillStyle = "#e9ecf2"; g.beginPath(); g.arc(150, 80, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#0e1420"; g.beginPath(); g.moveTo(66, 196); for (let x = 66; x <= 190; x += 8) g.lineTo(x, 160 - Math.sin(x * 0.2) * 10 - r() * 18); g.lineTo(190, 196); g.fill();
    g.fillStyle = "#1a120a"; g.fillRect(125, 44, 6, 152); g.fillRect(66, 116, 124, 6);
    g.fillStyle = "rgba(200,210,230,0.08)"; g.fillRect(66, 44, 124, 152);
    // cortinas
    g.fillStyle = "#4a1e1e"; g.fillRect(40, 30, 28, 180); g.fillRect(188, 30, 28, 180);
    g.fillStyle = "rgba(0,0,0,0.3)"; for (let i = 0; i < 4; i++) { g.fillRect(44 + i * 7, 30, 2, 180); g.fillRect(192 + i * 7, 30, 2, 180); }
  },
  // 14 lareira
  (g, r) => {
    wallpaper(g, r, "#5a2424", "#6e2f2c", damask);
    g.fillStyle = "#5c5750"; g.fillRect(40, 90, 176, 144);
    for (let y = 90; y < 234; y += 16) for (let x = 40 + ((y / 16) % 2) * 12; x < 216; x += 24) { g.fillStyle = `rgba(0,0,0,${0.15 + r() * 0.2})`; g.fillRect(x, y, 22, 14); }
    g.fillStyle = "#3a2414"; g.fillRect(30, 80, 196, 14);
    g.fillStyle = "#0a0705"; g.beginPath(); g.moveTo(80, 234); g.lineTo(80, 140); g.quadraticCurveTo(128, 110, 176, 140); g.lineTo(176, 234); g.fill();
    g.fillStyle = "#2a1a10"; g.fillRect(96, 214, 64, 10);
  },
  // 15 porta de madeira com almofadas
  (g, r) => {
    wood(g, r, [74, 44, 24], 256, true);
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 4; g.strokeRect(30, 24, 196, 90); g.strokeRect(30, 136, 196, 100);
    g.strokeStyle = "rgba(255,220,180,0.08)"; g.lineWidth = 2; g.strokeRect(36, 30, 184, 78); g.strokeRect(36, 142, 184, 88);
    grime(g, r, 1);
  },
  // 16 tapete
  (g, r) => {
    g.fillStyle = "#5b3a2e"; g.fillRect(0, 0, S, S);
    g.strokeStyle = "#8a6a3e"; g.lineWidth = 6; g.strokeRect(18, 18, 220, 220);
    g.strokeStyle = "#3a2520"; g.lineWidth = 3; g.strokeRect(36, 36, 184, 184);
    g.fillStyle = "#7a5034"; for (let i = 0; i < 6; i++) { g.save(); g.translate(128, 128); g.rotate((i / 6) * Math.PI * 2); g.beginPath(); g.ellipse(0, 46, 14, 30, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    grime(g, r, 1.4);
  },
  // 17 madeira de móvel
  (g, r) => { wood(g, r, [70, 42, 24], 64, true); grime(g, r, 0.8); },
  // 18 lençol cobrindo móveis
  (g, r) => {
    g.fillStyle = "#cdc8bc"; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 18; i++) { const x = r() * S; const grd = g.createLinearGradient(x - 20, 0, x + 20, 0); grd.addColorStop(0, "rgba(0,0,0,0)"); grd.addColorStop(0.5, `rgba(60,55,45,${0.1 + r() * 0.15})`); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(x - 20, 0, 40, S); }
    grime(g, r, 1.8);
  },
  // 19 fantasma: moça de vestido cinza, rosto pálido sem traços, bordas que se desfazem
  (g, r) => {
    g.clearRect(0, 0, S, S);
    const body = g.createLinearGradient(0, 60, 0, 256);
    body.addColorStop(0, "rgba(138,138,144,0.96)"); body.addColorStop(0.7, "rgba(108,108,116,0.82)"); body.addColorStop(1, "rgba(80,80,90,0)");
    g.fillStyle = body;
    g.beginPath(); g.moveTo(112, 74); g.quadraticCurveTo(92, 130, 86, 256); g.lineTo(170, 256); g.quadraticCurveTo(164, 130, 144, 74); g.closePath(); g.fill();
    // braços finos caídos
    g.fillStyle = "rgba(118,118,124,0.9)"; g.beginPath(); g.ellipse(104, 128, 6, 50, 0.08, 0, Math.PI * 2); g.ellipse(152, 128, 6, 50, -0.08, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(170,165,158,0.9)"; g.beginPath(); g.ellipse(101, 178, 4, 10, 0.1, 0, Math.PI * 2); g.ellipse(155, 178, 4, 10, -0.1, 0, Math.PI * 2); g.fill();
    // rosto pálido, inclinado, meio coberto pelo cabelo
    g.fillStyle = "rgba(222,218,210,0.97)"; g.beginPath(); g.ellipse(129, 50, 12, 17, 0.08, 0, Math.PI * 2); g.fill();
    const hollow = g.createRadialGradient(129, 48, 2, 129, 48, 14); hollow.addColorStop(0, "rgba(30,26,24,0.45)"); hollow.addColorStop(1, "rgba(30,26,24,0)");
    g.fillStyle = hollow; g.beginPath(); g.ellipse(129, 49, 11, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "rgba(14,11,10,0.97)";
    g.beginPath(); g.moveTo(104, 40); g.quadraticCurveTo(112, 18, 130, 22); g.quadraticCurveTo(152, 22, 154, 46); g.lineTo(156, 118); g.lineTo(141, 104); g.lineTo(138, 52); g.quadraticCurveTo(128, 30, 118, 50); g.lineTo(116, 110); g.lineTo(101, 120); g.closePath(); g.fill();
    for (let i = 0; i < 30; i++) { g.strokeStyle = "rgba(14,11,10,0.6)"; g.lineWidth = 1; const x = 104 + r() * 52; g.beginPath(); g.moveTo(x, 30); g.lineTo(x + (r() - 0.5) * 6, 90 + r() * 40); g.stroke(); }
    // bordas que se desfazem e estrias verticais
    const img = g.getImageData(0, 0, S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4; if (!d[i + 3]) continue;
      const streak = 0.86 + 0.14 * Math.sin(x * 0.31 + Math.sin(y * 0.04) * 3);
      d[i + 3] = Math.max(0, d[i + 3] * streak - r() * 40);
    }
    g.putImageData(img, 0, 0);
  },
  // 20 papel
  (g, r) => { g.fillStyle = "#d9cfb4"; g.fillRect(0, 0, S, S); g.strokeStyle = "rgba(60,60,90,0.4)"; for (let y = 40; y < S; y += 18) { g.beginPath(); g.moveTo(20, y); for (let x = 20; x < 236; x += 8) g.lineTo(x, y + (r() - 0.5) * 2); g.stroke(); } grime(g, r, 1.2); },
  // 21 fotografia antiga em moldura
  (g, r) => {
    g.fillStyle = "#3a2414"; g.fillRect(0, 0, S, S);
    g.fillStyle = "#c9b98f"; g.fillRect(20, 20, 216, 216);
    const sep = g.createLinearGradient(0, 30, 0, 226); sep.addColorStop(0, "#8a7458"); sep.addColorStop(1, "#5a4630"); g.fillStyle = sep; g.fillRect(30, 30, 196, 196);
    g.fillStyle = "#3a2c1e";
    [[60, 1.0], [95, 0.95], [140, 0.8], [168, 0.7], [196, 0.6]].forEach(([x, s]) => { g.beginPath(); g.arc(x, 200 - 110 * s, 12 * s + 3, 0, Math.PI * 2); g.fill(); g.fillRect(x - 12 * s, 212 - 96 * s, 24 * s, 96 * s + 6); });
    g.fillStyle = "rgba(220,210,190,0.35)"; g.beginPath(); g.arc(214, 92, 10, 0, Math.PI * 2); g.fill(); g.fillRect(206, 102, 16, 90);
    grime(g, r, 1.4);
  },
  // 22 latão
  (g, r) => { const gr = g.createLinearGradient(0, 0, S, S); gr.addColorStop(0, "#8a6a2a"); gr.addColorStop(0.5, "#c9a450"); gr.addColorStop(1, "#6a4e1c"); g.fillStyle = gr; g.fillRect(0, 0, S, S); grime(g, r, 1); },
  // 23 tecido de cama
  (g, r) => { g.fillStyle = "#7a7064"; g.fillRect(0, 0, S, S); g.strokeStyle = "rgba(255,255,255,0.08)"; for (let i = 0; i < S; i += 16) { g.strokeRect(i, 0, 0, S); g.strokeRect(0, i, S, 0); } grime(g, r, 1.3); },
  // 24 porta da rua
  (g, r) => {
    wallpaper(g, r, "#3b4a36", "#4d5f45", damask);
    g.save(); g.beginPath(); g.rect(64, 20, 128, 236); g.clip(); wood(g, r, [62, 36, 18], 64, true); g.restore();
    g.strokeStyle = "rgba(0,0,0,0.6)"; g.lineWidth = 4; g.strokeRect(64, 20, 128, 236); g.strokeRect(80, 40, 96, 80); g.strokeRect(80, 140, 96, 96);
    g.fillStyle = "#b08d40"; g.beginPath(); g.arc(170, 150, 5, 0, Math.PI * 2); g.fill();
  },
  // 25 escuro (vãos, interior de móveis)
  (g) => { g.fillStyle = "#0b0907"; g.fillRect(0, 0, S, S); },
  // 26 Nina criança: camisola branca, cabelo escuro comprido, descalça
  (g, r) => person(g, r, { dress: "#d9d4c8", dress2: "#b8b2a4", hair: "#1a120c", longHair: true, skin: "#c99a78", gown: true }),
  // 27 Tomás criança: pijama listrado azul
  (g, r) => person(g, r, { dress: "#4a5f80", dress2: "#7f93b3", hair: "#2a1a10", skin: "#b88762", stripes: true }),
  // 28 Lúcia adulta: casaco bege, calça escura
  (g, r) => person(g, r, { dress: "#9a8366", dress2: "#7c6a52", hair: "#3a2416", longHair: true, skin: "#a97a58", coat: true, pants: "#2a2a30" }),
  // 29 Tomás adulto: camisa escura
  (g, r) => person(g, r, { dress: "#3a3f46", dress2: "#2c3036", hair: "#1c140e", skin: "#b88762", pants: "#262a2f", broad: true }),
  // 30 retrato da vó Benedita
  (g, r) => {
    g.fillStyle = "#4a2e16"; g.fillRect(0, 0, S, S);
    g.fillStyle = "#7a5a2a"; g.fillRect(10, 10, 236, 236);
    const bg = g.createRadialGradient(128, 100, 10, 128, 128, 150); bg.addColorStop(0, "#6b5a44"); bg.addColorStop(1, "#2a2016");
    g.fillStyle = bg; g.fillRect(22, 22, 212, 212);
    g.fillStyle = "#3e3e44"; g.beginPath(); g.moveTo(70, 234); g.quadraticCurveTo(80, 150, 128, 146); g.quadraticCurveTo(176, 150, 186, 234); g.fill();
    g.fillStyle = "#cfc0a6"; g.beginPath(); g.ellipse(128, 106, 30, 38, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#cfcac0"; g.beginPath(); g.ellipse(128, 76, 34, 22, 0, Math.PI, 0); g.fill(); g.beginPath(); g.arc(128, 62, 14, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2a2018"; g.fillRect(112, 100, 10, 4); g.fillRect(134, 100, 10, 4); g.fillRect(120, 126, 16, 3);
    grime(g, r, 1.6);
  },
  // 31 lombadas de livros
  (g, r) => {
    g.fillStyle = "#1a120c"; g.fillRect(0, 0, S, S);
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = 4; const y0 = shelf * 64 + 6;
      while (x < S - 6) { const w = 8 + r() * 14, h = 40 + r() * 16; const hue = [[90, 30, 26], [40, 50, 70], [70, 60, 30], [40, 60, 40], [80, 70, 60]][Math.floor(r() * 5)]; g.fillStyle = `rgb(${hue.join(",")})`; g.fillRect(x, y0 + 56 - h, w, h); g.fillStyle = "rgba(220,200,150,0.35)"; g.fillRect(x + 2, y0 + 56 - h + 8, w - 4, 2); x += w + 1; }
      g.fillStyle = "#3a2414"; g.fillRect(0, y0 + 56, S, 8);
    }
    grime(g, r, 1);
  },
  // 32 mostrador do relógio de pêndulo
  (g, r) => {
    wood(g, r, [60, 34, 18], 256, true);
    g.fillStyle = "#d8cdb0"; g.beginPath(); g.arc(128, 70, 48, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#2a1a0e"; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#2a1a0e"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(128 + Math.sin(a) * 40 - 2, 70 - Math.cos(a) * 40 - 2, 4, 4); }
    g.lineWidth = 3; g.beginPath(); g.moveTo(128, 70); g.lineTo(128 + Math.sin(0.5) * 24, 70 - Math.cos(0.5) * 24); g.moveTo(128, 70); g.lineTo(128 + Math.sin(1.95) * 34, 70 - Math.cos(1.95) * 34); g.stroke();
    g.fillStyle = "#0a0705"; g.fillRect(96, 140, 64, 100);
    g.fillStyle = "#b08d40"; g.beginPath(); g.arc(128, 214, 14, 0, Math.PI * 2); g.fill(); g.fillRect(126, 140, 4, 74);
  }
];

export const LAYERS = painters.length;

/** Pinta todas as camadas e devolve uma lista de canvases. */
export function paintAll() {
  return painters.map((p, i) => { const c = canvas(); const g = c.getContext("2d"); p(g, rng(1000 + i * 77)); return c; });
}
