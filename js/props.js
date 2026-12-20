// Móveis do casarão, em metros. cover: em 2026 a peça aparece coberta por um lençol.
// era: "1996" ou "2026" mostra a peça só naquela época; sem era, aparece sempre.
import { MeshData, TEX } from "./house.js";

const B = (floor, x0, x1, y0, y1, z0, z1, tex, o = {}) => ({ floor, x0, x1, y0, y1, z0, z1, tex, collide: true, ...o });
const flat = (floor, x0, x1, z0, z1, tex, o = {}) => B(floor, x0, x1, 0.005, 0.02, z0, z1, tex, { collide: false, ...o });

/** Mesa com tampo e quatro pés. */
function table(floor, x0, x1, z0, z1, h, tex = TEX.furniture, o = {}) {
  const t = 0.07, l = 0.08;
  return [
    B(floor, x0, x1, h - t, h, z0, z1, tex, o),
    ...[[x0, z0], [x1 - l, z0], [x0, z1 - l], [x1 - l, z1 - l]].map(([x, z]) => B(floor, x, x + l, 0, h - t, z, z + l, tex, { ...o, collide: false }))
  ];
}
function chair(floor, x, z, face, o = {}) {
  const s = 0.45, out = [...table(floor, x, x + s, z, z + s, 0.46, TEX.furniture, o)];
  const back = { n: [x, x + s, z, z + 0.06], s: [x, x + s, z + s - 0.06, z + s], w: [x, x + 0.06, z, z + s], e: [x + s - 0.06, x + s, z, z + s] }[face];
  out.push(B(floor, back[0], back[1], 0.46, 1.0, back[2], back[3], TEX.furniture, { ...o, collide: false }));
  return out;
}
function bed(floor, x0, x1, z0, z1, head, o = {}) {
  const out = [B(floor, x0, x1, 0, 0.32, z0, z1, TEX.furniture, o), B(floor, x0 + 0.04, x1 - 0.04, 0.32, 0.52, z0 + 0.04, z1 - 0.04, TEX.fabric, { ...o, collide: false, cover: true })];
  const hb = { n: [x0, x1, z0, z0 + 0.08], s: [x0, x1, z1 - 0.08, z1], w: [x0, x0 + 0.08, z0, z1], e: [x1 - 0.08, x1, z0, z1] }[head];
  out.push(B(floor, hb[0], hb[1], 0, 1.05, hb[2], hb[3], TEX.furniture, { ...o, collide: false }));
  return out;
}

export const PROPS = [
  // ---------------- térreo
  // sala de estar
  flat(0, 4, 10, 5, 9, TEX.carpet),
  B(0, 5, 8.5, 0, 0.45, 9.6, 10.6, TEX.fabric, { cover: true }), B(0, 5, 8.5, 0.45, 0.95, 10.3, 10.6, TEX.fabric, { cover: true, collide: false }),
  B(0, 3, 4, 0, 0.45, 6, 7, TEX.fabric, { cover: true }), B(0, 3, 3.2, 0.45, 0.95, 6, 7, TEX.fabric, { cover: true, collide: false }),
  ...table(0, 6, 7.6, 7, 7.8, 0.45),
  B(0, 9, 11, 0, 1.3, 2, 2.7, TEX.furniture, { cover: true }), B(0, 9.05, 10.95, 0.78, 0.82, 2.7, 2.95, TEX.paper, { collide: false }),
  B(0, 15, 15.6, 0, 2.1, 2.2, 2.7, TEX.clock),
  B(0, 12, 13.4, 1.3, 2.3, 2.0, 2.05, TEX.photo, { collide: false }), // quadro da sala
  B(0, 2, 2.35, 1.25, 1.33, 5.4, 8.6, TEX.furniture, { collide: false }), // consolo da lareira
  // sala de jantar
  ...table(0, 19.5, 24.5, 5, 8, 0.78, TEX.furniture, { cover: true }),
  ...chair(0, 20.2, 4.3, "n"), ...chair(0, 22.6, 4.3, "n"), ...chair(0, 20.2, 8.25, "s"), ...chair(0, 22.6, 8.25, "s"),
  B(0, 25.4, 26, 0, 1.9, 3, 5, TEX.furniture, { cover: true }),
  // mesa posta de 1996 (só aparece no lapso de tempo)
  B(0, 20, 24, 0.78, 0.8, 5.3, 7.7, TEX.paper, { era: "1996", collide: false }),
  // cozinha
  B(0, 33.3, 34, 0, 0.9, 2, 8, TEX.furniture), B(0, 33.25, 34, 0.9, 0.96, 2, 8, TEX.tile, { collide: false }),
  B(0, 28.2, 29, 0, 0.9, 2.2, 3.2, TEX.dark), B(0, 28.2, 29, 0.9, 0.95, 2.2, 3.2, TEX.brass, { collide: false }),
  ...table(0, 30, 31.4, 8, 9.2, 0.76),
  // corredor do térreo
  B(0, 20, 21.5, 0, 0.8, 14.1, 14.6, TEX.furniture),
  // escritório do vô
  flat(0, 5, 11, 21, 25.5, TEX.carpet),
  B(0, 6, 9, 0, 0.78, 22.5, 23.8, TEX.furniture),
  ...chair(0, 7.2, 24.1, "s"),
  B(0, 2, 2.5, 0, 2.4, 20.5, 25.5, TEX.furniture), B(0, 2.45, 2.5, 0.2, 2.3, 20.6, 25.4, TEX.books, { collide: false }),
  B(0, 13.5, 14.2, 1.2, 1.55, 20.1, 20.45, TEX.dark, { collide: false }), // rádio
  B(0, 13, 15.5, 0, 1.2, 20, 20.6, TEX.furniture, { cover: true }),
  // hall de entrada
  flat(0, 20, 30, 21.5, 24.5, TEX.carpet),
  B(0, 21, 22, 0, 0.8, 20.2, 20.8, TEX.furniture),
  B(0, 21.3, 21.7, 0.8, 0.95, 20.3, 20.6, TEX.dark, { collide: false }), // telefone
  B(0, 31, 31.12, 0, 1.8, 25, 25.12, TEX.furniture),
  B(0, 27, 28.2, 1.2, 2.45, 20.0, 20.05, TEX.portrait, { collide: false }), // retrato da vó

  // ---------------- andar de cima
  // quarto das crianças
  flat(1, 4.5, 9, 4.5, 8.5, TEX.carpet),
  ...bed(1, 2.1, 3.3, 3, 5.2, "w"),
  ...bed(1, 2.1, 3.3, 8, 10.2, "w"),
  B(1, 10, 11.4, 0, 0.6, 2.2, 3, TEX.furniture, { cover: true }),
  B(1, 11.4, 12, 0, 2, 6, 8, TEX.furniture),
  ...table(1, 6, 7.5, 6, 7.2, 0.5),
  B(1, 6.2, 6.5, 0.5, 0.62, 6.3, 6.6, TEX.brass, { era: "1996", collide: false }),
  // banheiro
  B(1, 14.2, 15.8, 0, 0.6, 2.2, 5, TEX.tile),
  B(1, 19.4, 20, 0, 0.9, 6, 7, TEX.tile),
  // quarto da Lúcia
  ...bed(1, 31, 33.7, 3, 5.2, "e"),
  ...table(1, 22.2, 23, 8, 10, 0.75),
  B(1, 26, 28.5, 0, 2, 2, 2.6, TEX.furniture, { cover: true }),
  // quarto dos pais
  flat(1, 4, 11, 21, 25.8, TEX.carpet),
  ...bed(1, 6, 9, 23, 26, "s"),
  B(1, 2, 2.6, 0, 2.1, 20.5, 23, TEX.furniture, { cover: true }),
  B(1, 12, 14.5, 0, 1, 20, 20.6, TEX.furniture, { cover: true }),
  // quarto azul
  flat(1, 19, 25, 21, 25.5, TEX.carpet),
  ...bed(1, 23, 24.2, 22, 25, "e"),
  B(1, 19, 19.8, 0, 0.5, 24, 24.8, TEX.furniture), B(1, 19, 19.1, 0.5, 1.1, 24, 24.8, TEX.furniture, { collide: false }),
  B(1, 20.5, 20.9, 0, 0.35, 21, 21.4, TEX.cloth, { collide: false }),
  // decoração extra
  B(1, 17, 18.2, 1.3, 2.2, 14.0, 14.05, TEX.photo, { collide: false }),       // fotografia no corredor de cima
  B(1, 8.35, 8.65, 0, 0.3, 9.35, 9.6, TEX.fabric, { collide: false }),        // boneca da Nina
  B(1, 7.8, 8.1, 0, 0.3, 4.2, 4.5, TEX.brass, { collide: false }), B(1, 8.2, 8.5, 0, 0.3, 4.3, 4.6, TEX.furniture, { collide: false }), // blocos
  B(1, 22.4, 22.8, 0.75, 0.8, 8.8, 9.3, TEX.furniture, { collide: false }),   // diário da Lúcia
  B(0, 21.7, 21.85, 0.8, 1.15, 7.1, 7.25, TEX.brass, { era: "1996", collide: false }), B(0, 22.7, 22.85, 0.8, 1.15, 5.7, 5.85, TEX.brass, { era: "1996", collide: false }) // castiçais
];

/** Peças visíveis na época atual. */
export function propsFor(era) {
  return PROPS.filter((p) => !p.era || p.era === era);
}

/** Gera a malha de um andar para a época (em 2026 as peças com cover ficam com lençol). */
export function buildProps(floor, era, extra = []) {
  const m = new MeshData();
  for (const p of propsFor(era).concat(extra)) {
    if (p.floor !== floor) continue;
    const covered = era === "2026" && p.cover;
    const tex = covered ? TEX.cloth : p.tex;
    const pad = covered ? 0.03 : 0;
    m.box(p.x0 - pad, p.y0, p.z0 - pad, p.x1 + pad, p.y1 + pad, p.z1 + pad, tex, { top: tex, scale: 1 });
  }
  return m;
}
