// O casarão dos Andrade: plantas dos dois andares e a geometria gerada a partir delas.
// Cada célula da grade mede CELL metros. Tudo aqui é puro (sem WebGL) para poder ser testado no Node.

export const CELL = 2;
export const WALL_H = 2.8;

// Letras minúsculas são pisos (o tipo do cômodo define piso e papel de parede).
// X/# parede · W janela · P lareira · F porta da rua · D porta · L porta trancada · A porta do quarto azul · S escada
export const FLOORS = [
  [ // térreo
    "XXXWWXXXXXWWXXXWXX",
    "Xsssssss#jjjj#cccX",
    "Xsssssss#jjjj#cccX",
    "PsssssssDjjjjDcccX",
    "Xsssssss#jjjj#cccW",
    "Xsssssss#jjjj#cccX",
    "X###D#####D####D#X",
    "XkkkkkkkkkkkkkkkkX",
    "WkkkkkkkkkkkkkkkkX",
    "X###L####hhh#####X",
    "Xeeeeeee#hhhhhhhSX",
    "Weeeeeee#hhhhhhhhX",
    "Xeeeeeee#hhhhhhhhX",
    "XXXXXXXXXXFXXXXXXX"
  ],
  [ // andar de cima
    "XXWWXXXXWXXXXWWXXX",
    "Xqqqqq#bbb#llllllX",
    "Xqqqqq#bbb#llllllX",
    "Wqqqqq#bbb#llllllW",
    "Xqqqqq#bbb#llllllX",
    "Xqqqqq#bbb#llllllX",
    "X##D####D####D###X",
    "XkkkkkkkkkkkkkkkkX",
    "XkkkkkkkkkkkkkkkkW",
    "X###D#####A###kkkX",
    "Xppppppp#aaaa#kkSX",
    "Xppppppp#aaaa#kkkX",
    "Xppppppp#aaaa#kkkX",
    "XXXWXXXXXXWXXXXXXX"
  ]
];

export const ROOMS = {
  s: { name: "sala de estar", floor: "wood", wall: "sala" },
  j: { name: "sala de jantar", floor: "wood", wall: "jantar" },
  c: { name: "cozinha", floor: "tile", wall: "kitchen" },
  k: { name: "corredor", floor: "wood", wall: "corridor" },
  h: { name: "hall de entrada", floor: "wood", wall: "hall" },
  e: { name: "escritório do vô", floor: "wood", wall: "office" },
  q: { name: "quarto das crianças", floor: "carpet", wall: "kids" },
  b: { name: "banheiro", floor: "tile", wall: "kitchen" },
  l: { name: "quarto da Lúcia", floor: "wood", wall: "lucia" },
  p: { name: "quarto dos pais", floor: "wood", wall: "parents" },
  a: { name: "quarto azul", floor: "carpet", wall: "blue" }
};

// Camadas da textura (a ordem precisa bater com textures.js).
export const TEX = {
  wood: 0, tile: 1, ceiling: 2, hall: 3, sala: 4, jantar: 5, kitchen: 6, office: 7, corridor: 8,
  kids: 9, lucia: 10, parents: 11, blue: 12, window: 13, fireplace: 14, door: 15, carpet: 16,
  furniture: 17, cloth: 18, ghost: 19, paper: 20, photo: 21, brass: 22, fabric: 23, frontdoor: 24, dark: 25,
  nina: 26, tomas: 27, lucia: 28, tomasAdulto: 29, portrait: 30, books: 31, clock: 32
};

// Portas com nome, para a história conseguir abrir, fechar ou trancar.
export const DOORS = [
  { name: "sala", floor: 0, x: 4, y: 6 },
  { name: "jantar", floor: 0, x: 10, y: 6 },
  { name: "cozinha", floor: 0, x: 15, y: 6 },
  { name: "sala-jantar", floor: 0, x: 8, y: 3 },
  { name: "jantar-cozinha", floor: 0, x: 13, y: 3 },
  { name: "escritorio", floor: 0, x: 4, y: 9 },
  { name: "criancas", floor: 1, x: 3, y: 6 },
  { name: "banheiro", floor: 1, x: 8, y: 6 },
  { name: "lucia", floor: 1, x: 13, y: 6 },
  { name: "pais", floor: 1, x: 4, y: 9 },
  { name: "azul", floor: 1, x: 10, y: 9 }
];

// Escadas: pisar na célula S leva ao outro andar.
export const STAIRS = [
  { floor: 0, x: 16, y: 10, to: { floor: 1, x: 15, y: 10, yaw: Math.PI / 2 } },
  { floor: 1, x: 16, y: 10, to: { floor: 0, x: 15, y: 10, yaw: Math.PI / 2 } }
];

const SOLID = new Set(["X", "#", "W", "P", "F"]);
const DOORCH = new Set(["D", "L", "A"]);

export function cellAt(floor, x, y) {
  const row = FLOORS[floor][y];
  return row === undefined || x < 0 || x >= row.length ? "X" : row[x];
}
export const isSolidChar = (ch) => SOLID.has(ch);
export const isDoorChar = (ch) => DOORCH.has(ch);
export const isFloorChar = (ch) => !!ROOMS[ch];
export const doorAt = (floor, x, y) => DOORS.find((d) => d.floor === floor && d.x === x && d.y === y);
export const roomAt = (floor, x, y) => ROOMS[cellAt(floor, x, y)] || null;

/** A porta corre no eixo x (paredes a leste e oeste) ou no eixo z? */
export function doorAxis(floor, x, y) {
  return isSolidChar(cellAt(floor, x - 1, y)) && isSolidChar(cellAt(floor, x + 1, y)) ? "x" : "z";
}

/** Cômodo que fica de cada lado da porta (usado para escolher o papel de parede do batente). */
function doorRoom(floor, x, y) {
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
    const ch = cellAt(floor, x + dx, y + dy);
    if (ROOMS[ch]) return ROOMS[ch];
  }
  return ROOMS.k;
}

// ------------------------------------------------------------------ geometria
// Vértice: posição(3) normal(3) uv(2) camada(1) = 9 floats.
export class MeshData {
  constructor() { this.v = []; }
  quad(p0, p1, p2, p3, n, layer, uw = 1, uh = 1) {
    const uv = [[0, uh], [uw, uh], [uw, 0], [0, 0]];
    const ps = [p0, p1, p2, p3];
    for (const i of [0, 1, 2, 0, 2, 3]) this.v.push(...ps[i], ...n, ...uv[i], layer);
  }
  /** Caixa alinhada aos eixos, de (x0,y0,z0) até (x1,y1,z1). sides permite pular faces. */
  box(x0, y0, z0, x1, y1, z1, layer, { top = layer, scale = 1, skip = "" } = {}) {
    const sx = (x1 - x0) / scale, sy = (y1 - y0) / scale, sz = (z1 - z0) / scale;
    if (!skip.includes("t")) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], top, sx, sz);
    if (!skip.includes("b")) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], layer, sx, sz);
    if (!skip.includes("n")) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], layer, sx, sy);
    if (!skip.includes("s")) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], layer, sx, sy);
    if (!skip.includes("w")) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], layer, sz, sy);
    if (!skip.includes("e")) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], layer, sz, sy);
  }
  array() { return new Float32Array(this.v); }
  get count() { return this.v.length / 9; }
}

/** Gera paredes, pisos, tetos e batentes de um andar. */
export function buildFloor(floor) {
  const m = new MeshData();
  const rows = FLOORS[floor];
  const C = CELL, H = WALL_H;
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const ch = rows[y][x];
      const walk = isFloorChar(ch) || isDoorChar(ch) || ch === "S";
      if (!walk) continue;
      const room = ROOMS[ch] || doorRoom(floor, x, y);
      const x0 = x * C, x1 = x0 + C, z0 = y * C, z1 = z0 + C;
      const fl = ch === "S" ? TEX.wood : TEX[room.floor];
      m.quad([x0, 0, z1], [x1, 0, z1], [x1, 0, z0], [x0, 0, z0], [0, 1, 0], fl, 1, 1);
      m.quad([x0, H, z0], [x1, H, z0], [x1, H, z1], [x0, H, z1], [0, -1, 0], TEX.ceiling, 1, 1);
      // paredes voltadas para esta célula
      const faces = [
        [0, -1, [x1, 0, z0], [x0, 0, z0], [x0, H, z0], [x1, H, z0], [0, 0, 1]],
        [0, 1, [x0, 0, z1], [x1, 0, z1], [x1, H, z1], [x0, H, z1], [0, 0, -1]],
        [-1, 0, [x0, 0, z0], [x0, 0, z1], [x0, H, z1], [x0, H, z0], [1, 0, 0]],
        [1, 0, [x1, 0, z1], [x1, 0, z0], [x1, H, z0], [x1, H, z1], [-1, 0, 0]]
      ];
      for (const [dx, dy, a, b, c, d, n] of faces) {
        const nb = cellAt(floor, x + dx, y + dy);
        if (!isSolidChar(nb)) continue;
        let layer = TEX[room.wall];
        if (nb === "W") layer = TEX.window;
        else if (nb === "P") layer = TEX.fireplace;
        else if (nb === "F") layer = TEX.frontdoor;
        // a face da parede vista de dentro: inverter a ordem para a normal apontar para a célula
        m.quad(b, a, d, c, n, layer, 1, 1);
      }
      if (ch === "S") addStairs(m, x0, z0);
      if (isDoorChar(ch)) addDoorFrame(m, floor, x, y, room);
    }
  }
  return m;
}

function addStairs(m, x0, z0) {
  // degraus subindo para o leste, só como cenário: a troca de andar é um gatilho
  for (let i = 0; i < 6; i++) {
    const h = (i + 1) * 0.3;
    m.box(x0 + i * 0.33, 0, z0 + 0.1, x0 + (i + 1) * 0.33, h, z0 + 1.9, TEX.furniture, { top: TEX.wood, scale: 0.5 });
  }
}

/** Batentes e verga dentro da célula da porta: o vão fica com 1 m de largura. */
function addDoorFrame(m, floor, x, y, room) {
  const C = CELL, H = WALL_H, layer = TEX[room.wall];
  const x0 = x * C, z0 = y * C;
  const t = 0.12; // espessura da parede ao redor do vão
  if (doorAxis(floor, x, y) === "x") {
    const zc = z0 + C / 2;
    m.box(x0, 0, zc - t, x0 + 0.5, H, zc + t, layer, { top: layer });
    m.box(x0 + 1.5, 0, zc - t, x0 + C, H, zc + t, layer, { top: layer });
    m.box(x0 + 0.5, 2.15, zc - t, x0 + 1.5, H, zc + t, layer, { top: layer });
  } else {
    const xc = x0 + C / 2;
    m.box(xc - t, 0, z0, xc + t, H, z0 + 0.5, layer, { top: layer });
    m.box(xc - t, 0, z0 + 1.5, xc + t, H, z0 + C, layer, { top: layer });
    m.box(xc - t, 2.15, z0 + 0.5, xc + t, H, z0 + 1.5, layer, { top: layer });
  }
}

/** Folha da porta (1 m × 2,15 m) no espaço local da dobradiça; a rotação é aplicada no desenho. */
export function doorLeaf() {
  const m = new MeshData();
  m.box(0, 0, -0.04, 1, 2.15, 0.04, TEX.door, { top: TEX.furniture });
  return m;
}

/** Posição da dobradiça e rotação base de uma porta. */
export function doorPose(d) {
  const C = CELL;
  if (doorAxis(d.floor, d.x, d.y) === "x") return { hx: d.x * C + 0.5, hz: d.y * C + C / 2, base: 0 };
  return { hx: d.x * C + C / 2, hz: d.y * C + 0.5, base: -Math.PI / 2 };
}

// ------------------------------------------------------------------ colisão
export function cellOf(px, pz) { return [Math.floor(px / CELL), Math.floor(pz / CELL)]; }

/** O ponto (px,pz) está bloqueado? doorOpen(name) diz se uma porta está aberta. */
export function blockedAt(floor, px, pz, doorOpen, props = []) {
  const [cx, cy] = cellOf(px, pz);
  const ch = cellAt(floor, cx, cy);
  if (isSolidChar(ch)) return true;
  if (isDoorChar(ch)) {
    const d = doorAt(floor, cx, cy);
    const lx = px - cx * CELL, lz = pz - cy * CELL;
    const axis = doorAxis(floor, cx, cy);
    const along = axis === "x" ? lx : lz;      // posição ao longo da parede
    const across = axis === "x" ? lz : lx;     // posição atravessando a parede
    if (Math.abs(across - CELL / 2) < 0.22) {
      if (along < 0.55 || along > 1.45) return true;     // batentes
      if (!d || !doorOpen(d.name)) return true;           // folha fechada
    }
    return false;
  }
  for (const p of props) {
    if (!p.collide || p.floor !== floor) continue;
    if (px > p.x0 && px < p.x1 && pz > p.z0 && pz < p.z1) return true;
  }
  return false;
}

/** Move um círculo de raio r tentando cada eixo separadamente (desliza nas paredes). */
export function moveWithCollision(floor, pos, dx, dz, r, doorOpen, props) {
  const free = (x, z) => {
    for (const [ox, oz] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) {
      if (blockedAt(floor, x + ox, z + oz, doorOpen, props)) return false;
    }
    return true;
  };
  let { x, z } = pos;
  if (free(x + dx, z)) x += dx;
  if (free(x, z + dz)) z += dz;
  return { x, z };
}

/** Centro da célula em metros. */
export const center = (cx, cy) => ({ x: cx * CELL + CELL / 2, z: cy * CELL + CELL / 2 });
