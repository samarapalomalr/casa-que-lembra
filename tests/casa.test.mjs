import test from "node:test";
import assert from "node:assert/strict";
import { FLOORS, DOORS, STAIRS, ROOMS, cellAt, isDoorChar, isSolidChar, buildFloor, blockedAt, moveWithCollision, CELL } from "../js/house.js";
import { PROPS, buildProps } from "../js/props.js";
import { CHAPTERS, LEMBRANCAS } from "../js/story.js";

const walk = (ch) => !!ROOMS[ch] || isDoorChar(ch) || ch === "S";

/** Células alcançáveis a partir de uma posição, passando por portas e escadas. */
function reachable(floor, x, z) {
  const seen = new Set(), q = [[floor, Math.floor(x / CELL), Math.floor(z / CELL)]];
  seen.add(q[0].join());
  while (q.length) {
    const [f, cx, cy] = q.shift();
    const next = [[f, cx + 1, cy], [f, cx - 1, cy], [f, cx, cy + 1], [f, cx, cy - 1]];
    if (cellAt(f, cx, cy) === "S") { const s = STAIRS.find((s) => s.floor === f && s.x === cx && s.y === cy); next.push([s.to.floor, s.to.x, s.to.y]); }
    for (const n of next) {
      const k = n.join();
      if (seen.has(k) || !walk(cellAt(...n))) continue;
      seen.add(k); q.push(n);
    }
  }
  return seen;
}

test("plantas retangulares e fechadas por paredes", () => {
  for (const rows of FLOORS) {
    rows.forEach((r) => assert.equal(r.length, rows[0].length));
    rows[0].split("").concat(rows.at(-1).split("")).forEach((c) => assert.ok(isSolidChar(c), "borda aberta"));
    rows.forEach((r) => { assert.ok(isSolidChar(r[0])); assert.ok(isSolidChar(r.at(-1))); });
  }
});

test("portas com nome ficam em células de porta e escadas levam a pisos", () => {
  for (const d of DOORS) assert.ok(isDoorChar(cellAt(d.floor, d.x, d.y)), d.name);
  assert.equal(new Set(DOORS.map((d) => d.name)).size, DOORS.length);
  for (const s of STAIRS) { assert.equal(cellAt(s.floor, s.x, s.y), "S"); assert.ok(ROOMS[cellAt(s.to.floor, s.to.x, s.to.y)]); }
});

test("geometria gerada para os dois andares e para as duas épocas", () => {
  for (const f of [0, 1]) {
    assert.ok(buildFloor(f).count > 1000);
    assert.ok(buildProps(f, "1996").count > 100 && buildProps(f, "2026").count > 100);
  }
  for (const p of PROPS) assert.ok(p.x1 > p.x0 && p.z1 > p.z0 && p.y1 > p.y0);
});

test("colisão: parede bloqueia, porta fechada bloqueia, porta aberta deixa passar", () => {
  assert.ok(blockedAt(0, 0.5, 0.5, () => false));
  const d = DOORS.find((d) => d.name === "sala");     // porta no eixo x, em (4,6)
  const cx = d.x * 2 + 1, cz = d.y * 2 + 1;
  assert.ok(blockedAt(0, cx, cz, () => false));
  assert.ok(!blockedAt(0, cx, cz, () => true));
  let p = { x: cx, z: cz + 1.5 };
  for (let i = 0; i < 60; i++) p = moveWithCollision(0, p, 0, -0.05, 0.24, () => true, []);
  assert.ok(p.z < cz - 0.5, "atravessou a porta aberta");
  p = { x: cx, z: cz + 1.5 };
  for (let i = 0; i < 60; i++) p = moveWithCollision(0, p, 0, -0.05, 0.24, () => false, []);
  assert.ok(p.z > cz, "parou na porta fechada");
});

for (const ch of CHAPTERS) {
  test(`capítulo ${ch.who}: início, objetos e gatilhos em lugares alcançáveis`, () => {
    const r = reachable(ch.start.floor, ch.start.x, ch.start.z);
    const cellKey = (f, x, z) => [f, Math.floor(x / CELL), Math.floor(z / CELL)].join();
    assert.ok(ROOMS[cellAt(ch.start.floor, Math.floor(ch.start.x / 2), Math.floor(ch.start.z / 2))]);
    assert.ok(!blockedAt(ch.start.floor, ch.start.x, ch.start.z, () => true, PROPS), "começa dentro de um móvel");
    for (const it of ch.items) assert.ok(r.has(cellKey(it.floor, it.x, it.z)), `${ch.id}/${it.id}`);
    for (const t of ch.triggers) {
      const [x0, z0, x1, z1] = t.rect;
      assert.ok(r.has(cellKey(t.floor, (x0 + x1) / 2, (z0 + z1) / 2)), `${ch.id}/${t.id}`);
    }
    for (const name of Object.keys(ch.doors)) assert.ok(DOORS.find((d) => d.name === name), name);
  });
}

// ------------------------------------------------------------ partida simulada
function fakeGame(ch) {
  const st = { flags: new Set(), counters: {}, timers: [], now: 0, hidden: new Set(), ended: null, doors: {}, says: [], objective: "", ghosts: [], figures: [] };
  for (const [k, v] of Object.entries(ch.doors)) st.doors[k] = { locked: v === "locked", open: v === "open" };
  const g = {
    say: (t, w) => st.says.push(`${w || ""}: ${t}`), objective: (t) => { st.objective = t; },
    note: (_t, _b, cb) => cb && cb(),
    door: (n, a) => { const d = st.doors[n]; if (a === "unlock") d.locked = false; if (a === "creak" || a === "open") { d.locked = false; d.open = true; } if (a === "slam" || a === "close") d.open = false; },
    ghost: (o) => { st.ghosts.push(o); if (o.onGone) g.after(o.dur || 1, o.onGone); },
    figure: (o) => st.figures.push(o), chapterId: () => ch.id, who: () => ch.who, floorNow: () => 0,
    flicker() {}, flashOff() {}, sound() {}, musicBox() {}, stopMusicBox() {}, phone() {}, stopPhone() {}, timeSlip() {}, dawn() {}, teleportBy() {},
    after: (s, fn) => st.timers.push({ at: st.now + s, fn }),
    flag: (n) => st.flags.add(n), has: (n) => st.flags.has(n),
    counter: (n, a = 0) => (st.counters[n] = (st.counters[n] || 0) + a),
    count: () => LEMBRANCAS.filter((k) => st.flags.has(k)).length,
    hideItem: (id) => st.hidden.add(id), pos: (f, x, z, y = 1) => [x, y, z],
    end: (lines, final) => { st.ended = { lines, final }; }
  };
  const run = (sec = 30) => { const until = st.now + sec; while (true) { st.timers.sort((a, b) => a.at - b.at); const t = st.timers[0]; if (!t || t.at > until) break; st.timers.shift(); st.now = t.at; t.fn(); } st.now = until; };
  const use = (id) => {
    const it = ch.items.find((i) => i.id === id);
    assert.ok(it, id); assert.ok(!st.hidden.has(id), `${id} já foi usado`);
    assert.ok(!it.when || it.when(g), `${id} ainda não está disponível`);
    it.use(g); run();
  };
  const enter = (id) => { const t = ch.triggers.find((t) => t.id === id); if (!t.when || t.when(g)) t.run(g); run(); };
  return { st, g, use, enter, run };
}

test("capítulo do Tomás pode ser terminado", () => {
  const ch = CHAPTERS[0], s = fakeGame(ch);
  ch.begin(s.g); s.run();
  s.enter("corredor");
  assert.equal(s.st.figures[0].who, "nina", "a Nina passa correndo no corredor");
  assert.throws(() => s.use("desenho2"));
  s.use("desenho1");
  assert.equal(s.st.doors.pais.open, false, "a porta dos pais bateu depois do desenho");
  s.enter("desceu"); s.use("desenho2");
  assert.ok(s.st.doors.sala.open);
  s.use("desenho3");
  assert.ok(s.st.doors.escritorio.open && !s.st.doors.escritorio.locked);
  s.use("caixinha");
  assert.ok(s.st.ended && !s.st.ended.final);
});

test("capítulo da Lúcia pode ser terminado", () => {
  const ch = CHAPTERS[1], s = fakeGame(ch);
  ch.begin(s.g); s.run();
  assert.ok(s.st.doors.escritorio.locked);
  s.use("chave");
  assert.ok(!s.st.doors.escritorio.locked);
  s.enter("jantar");
  s.use("documentos"); s.use("carta2"); s.enter("quarto-criancas"); s.use("carta3");
  assert.ok(s.g.has("tocando"));
  s.use("telefone");
  assert.ok(s.st.doors.azul.open);
  s.enter("final");
  assert.ok(s.st.ended);
});

test("capítulo da Nina: o corredor repete duas vezes e o final acontece com as três lembranças", () => {
  const ch = CHAPTERS[2], s = fakeGame(ch);
  ch.begin(s.g); s.run();
  const laco = ch.triggers.find((t) => t.id === "laco");
  let loops = 0;
  for (let i = 0; i < 5; i++) if (laco.when(s.g)) { laco.run(s.g); loops++; }
  assert.equal(loops, 2);
  assert.ok(!ch.items.find((i) => i.id === "cama-azul").when(s.g));
  s.use("chave-azul"); s.enter("terreo"); s.use("fotografia"); s.use("caixinha");
  assert.equal(s.g.count(), 3);
  s.use("cama-azul");
  assert.ok(s.st.ended && s.st.ended.final);
});

test("dicas existem em todas as etapas e ficam mais claras no segundo nível", () => {
  for (const ch of CHAPTERS) {
    const s = fakeGame(ch);
    ch.begin(s.g); s.run();
    const steps = { tomas: ["d1", "d2", "d3"], lucia: ["chave", "carta1", "carta2", "carta3", "tocando", "atendeu"], nina: ["chave-azul", "fotografia", "caixinha"] }[ch.id];
    const seen = new Set();
    for (let i = 0; i <= steps.length; i++) {
      const h = ch.hint(s.g);
      assert.equal(h.length, 2, ch.id);
      assert.ok(h.every((t) => typeof t === "string" && t.length > 10), `${ch.id}: dica vazia`);
      assert.notEqual(h[0], h[1]);
      seen.add(h[1]);
      if (i < steps.length) s.g.flag(steps[i]);
    }
    assert.ok(seen.size >= 3, `${ch.id}: as dicas mudam conforme o progresso`);
  }
});

test("objetos para examinar respondem em todos os capítulos", () => {
  for (const ch of CHAPTERS) {
    const s = fakeGame(ch);
    for (const it of ch.items.filter((i) => i.flavor)) { it.use(s.g); }
    assert.ok(s.st.says.length >= 9, `${ch.id}: poucas falas`);
  }
});
