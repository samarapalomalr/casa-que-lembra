// A Casa que Lembra: laço principal, controles, portas, objetos, aparições e interface.
import { createRenderer, mat4, forward } from "./gl.js";
import { buildFloor, doorLeaf, doorPose, DOORS, STAIRS, FLOORS, MeshData, TEX, cellAt, cellOf, roomAt, moveWithCollision, doorAt, blockedAt } from "./house.js";
import { buildProps, propsFor } from "./props.js";
import { CHAPTERS, LEMBRANCAS, AMBIENT } from "./story.js";
import { initAudio, bed, sfx, setListener, startMusicBox, startPhone, stopLoop, stopAllLoops, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
const canvas = $("view");
let R;
try { R = createRenderer(canvas); } catch (e) { $("nogl").hidden = false; throw e; }

const SAVE_KEY = "casa-que-lembra:capitulo";
const FLOOR_H = 3.2;
const BEDS = ["chuva", "vento", "zumbido", "relogio", "manha"];

// ------------------------------------------------------------ malhas
const houseMesh = [0, 1].map((f) => R.upload(buildFloor(f)));
const propMesh = { "1996": [0, 1].map((f) => R.upload(buildProps(f, "1996"))), "2026": [0, 1].map((f) => R.upload(buildProps(f, "2026"))) };
const leafMesh = R.upload(doorLeaf());
const itemMesh = {
  note: (() => { const m = new MeshData(); m.box(-0.14, 0, -0.1, 0.14, 0.006, 0.1, TEX.paper); return R.upload(m); })(),
  musicbox: (() => { const m = new MeshData(); m.box(-0.12, 0, -0.08, 0.12, 0.12, 0.08, TEX.furniture); m.box(-0.125, 0.12, -0.085, 0.125, 0.15, 0.085, TEX.brass); return R.upload(m); })(),
  key: (() => { const m = new MeshData(); m.box(-0.07, 0, -0.015, 0.05, 0.012, 0.015, TEX.brass); m.box(0.05, 0, -0.03, 0.09, 0.012, 0.03, TEX.brass); return R.upload(m); })(),
  photo: (() => { const m = new MeshData(); m.box(-0.015, 0, -0.16, 0.015, 0.25, 0.16, TEX.photo); return R.upload(m); })()
};
const quad = (layer) => { const m = new MeshData(); m.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 2.0, 0], [-0.5, 2.0, 0], [0, 0, 1], layer, 1, 1); return R.upload(m); };
const PEOPLE = {
  nina: { mesh: quad(TEX.nina), scale: 0.62 },
  tomas: { mesh: quad(TEX.tomas), scale: 0.68 },
  lucia: { mesh: quad(TEX.lucia), scale: 0.9 },
  tomasAdulto: { mesh: quad(TEX.tomasAdulto), scale: 0.96 }
};
const ghostMesh = (() => { const m = new MeshData(); m.quad([-0.5, 0, 0], [0.5, 0, 0], [0.5, 2.0, 0], [-0.5, 2.0, 0], [0, 0, 1], TEX.ghost, 1, 1); return R.upload(m); })();

// ------------------------------------------------------------ estado
const S = {
  mode: "title", ch: 0, chapter: null, floor: 0, era: "1996",
  p: { x: 0, z: 0, yaw: 0, pitch: 0, eye: 1.6, step: 0, bob: 0 },
  doors: {}, items: [], flags: new Set(), counters: {}, timers: [], fired: new Set(), inside: new Set(),
  env: null, envTarget: null, lights: [], flashOn: true, flashOffT: 0, flickerT: 0, lightningT: 8, lightningFlash: 0,
  slipT: 0, ghost: null, figures: [], hintLevel: 0, hintT: 0, objT: 0, nudged: false, ambientT: 40, subs: [], subT: 0, noteCb: null, fade: 0, fadeTarget: 0, stairT: 0, time: 0, objective: ""
};

// ------------------------------------------------------------ interface com a história
const g = {
  say(text, who = null, dur) { S.subs.push({ text, who, dur: dur || Math.max(2.6, 1.6 + text.length * 0.055) }); },
  objective(text) { S.objective = text; S.objT = 0; S.nudged = false; S.hintLevel = 0; const el = $("objective"); el.textContent = text; el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); },
  note(title, body, cb) { sfx.papel(); S.noteCb = cb || null; $("note-title").textContent = title; $("note-body").textContent = body; $("note").hidden = false; S.mode = "note"; },
  door(name, action) {
    const d = S.doors[name]; if (!d) return;
    const pos = doorWorld(d.def);
    if (action === "unlock") d.locked = false;
    else if (action === "lock") d.locked = true;
    else if (action === "open") { d.target = 1; d.speed = 2.2; }
    else if (action === "close") { d.target = 0; d.speed = 2.2; }
    else if (action === "creak") { d.locked = false; d.target = 1; d.speed = 0.35; d.sign = d.sign || 1; sfx.porta(pos); }
    else if (action === "slam") { d.target = 0; d.speed = 9; sfx.batida(pos); }
  },
  ghost(o) {
    const floor = o.floor ?? S.floor;
    let { x, z } = o;
    if (o.mode === "behind") {
      // atrás do jogador, sem atravessar parede; sem espaço atrás, aparece na frente
      const f = forward(S.p.yaw, 0);
      const spots = [];
      for (const k of [1.7, 1.3]) for (const a of [0, 0.5, -0.5, 1.1, -1.1, 1.6, -1.6]) {
        const c = Math.cos(a), sn = Math.sin(a);
        spots.push({ x: S.p.x - (f[0] * c - f[2] * sn) * k, z: S.p.z - (f[2] * c + f[0] * sn) * k });
      }
      const spot = spots.find((p) => !moveBlocked(floor, p.x, p.z)) || { x: S.p.x - f[0] * 0.8, z: S.p.z - f[2] * 0.8 };
      if (spot) ({ x, z } = spot);
    }
    S.ghost = { ...o, floor, x, z, t: 0, alpha: 0, lit: 0, gone: false };
  },
  figure(o) {
    const p = PEOPLE[o.who];
    S.figures.push({ ...o, mesh: p.mesh, scale: p.scale, path: (o.to || []).slice(), t: 0, a: 0, alpha: o.alpha ?? 0.95, speed: o.speed || 1.4, step: 0, gone: false });
  },
  chapterId() { return S.chapter.id; },
  who() { return S.chapter.who; },
  floorNow() { return S.floor; },
  flicker(sec) { S.flickerT = Math.max(S.flickerT, sec); },
  flashOff(sec) { S.flashOffT = sec; },
  sound(name, pos, arg) { const POS = ["rangido", "porta", "batida", "toque", "passosLonge", "sussurro", "piano", "pingo", "passoLeve"]; if (POS.includes(name)) sfx[name](pos, arg); else sfx[name](arg); },
  musicBox(pos, gain) { startMusicBox(pos || listenerPos(), gain ?? 0.6); },
  stopMusicBox() { stopLoop("caixinha"); },
  phone(pos) { startPhone(pos); },
  stopPhone() { stopLoop("telefone"); },
  after(sec, fn) { S.timers.push({ t: sec, fn }); },
  flag(name) { S.flags.add(name); },
  has(name) { return S.flags.has(name); },
  counter(name, add = 0) { S.counters[name] = (S.counters[name] || 0) + add; return S.counters[name]; },
  count() { return LEMBRANCAS.filter((k) => S.flags.has(k)).length; },
  hideItem(id) { const it = S.items.find((i) => i.id === id); if (it) it.hidden = true; },
  timeSlip(sec) { S.slipT = sec; sfx.susto(); },
  teleportBy(dx, dz) { S.p.x += dx; S.p.z += dz; },
  pos(floor, x, z, y = 1) { return [x, floor * FLOOR_H + y, z]; },
  dawn() {
    S.envTarget = { ...S.envTarget, ambient: [0.42, 0.36, 0.3], fog: 0.035, fogColor: [0.32, 0.28, 0.24], warm: 0.35, flash: 0, age: 0.2 };
    for (const b of BEDS) bed(b, b === "manha" ? 0.7 : 0);
  },
  end(lines, final = false) { endChapter(lines, final); }
};

function moveBlocked(floor, x, z) {
  return [[0, 0], [0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]].some(([dx, dz]) => blockedAt(floor, x + dx, z + dz, doorOpen, propsFor(S.era)));
}
function listenerPos() { return [S.p.x, S.floor * FLOOR_H + S.p.eye, S.p.z]; }
function doorWorld(d) { return [d.x * 2 + 1, d.floor * FLOOR_H + 1.2, d.y * 2 + 1]; }
const doorOpen = (name) => S.doors[name] && S.doors[name].open > 0.6;

// ------------------------------------------------------------ capítulos
function loadChapter(i) {
  stopAllLoops();
  const ch = CHAPTERS[i];
  Object.assign(S, { ch: i, chapter: ch, era: ch.era, flags: new Set(), counters: {}, timers: [], fired: new Set(), inside: new Set(), subs: [], subT: 0, ghost: null, figures: [], hintLevel: 0, hintT: 0, objT: 0, nudged: false, ambientT: 35 + Math.random() * 20, slipT: 0, flickerT: 0, flashOffT: 0, flashOn: true, lightningT: 6 + Math.random() * 6 });
  S.env = JSON.parse(JSON.stringify(ch.env)); S.envTarget = JSON.parse(JSON.stringify(ch.env));
  S.lights = ch.lights.map((l) => ({ ...l }));
  S.doors = {};
  for (const d of DOORS) {
    const st = ch.doors[d.name] || "closed";
    S.doors[d.name] = { def: d, open: st === "open" ? 1 : 0, target: st === "open" ? 1 : 0, speed: 2, locked: st === "locked", sign: 1 };
  }
  S.items = ch.items.map((it) => ({ ...it, hidden: false }));
  S.items.push({ id: "porta-rua", floor: 0, x: 21, y: 1.2, z: 25.95, kind: "none", prompt: "Abrir a porta da rua", use: (gg) => { sfx.trancada(); gg.say(ch.frontDoor, ch.who); } });
  S.floor = ch.start.floor;
  Object.assign(S.p, { x: ch.start.x, z: ch.start.z, yaw: ch.start.yaw, pitch: 0, eye: ch.eye || 1.6 });
  for (const b of BEDS) bed(b, ch.env.beds[b] || 0);
  $("objective").textContent = ""; $("subs").innerHTML = ""; $("hint").hidden = true; $("nudge").hidden = true;
  $("hand").setAttribute("class", `hand hand-${ch.id}`);
  try { localStorage.setItem(SAVE_KEY, String(Math.max(i, Number(localStorage.getItem(SAVE_KEY) || 0)))); } catch {}
  ch.begin(g);
}

function showCard(i) {
  S.mode = "card";
  const ch = CHAPTERS[i];
  $("card-title").textContent = ch.title;
  $("card-year").textContent = ch.year;
  $("card-lines").innerHTML = ch.card.map((l, k) => `<p style="animation-delay:${0.8 + k * 1.1}s">${l}</p>`).join("");
  $("card-go").style.animationDelay = `${1.2 + ch.card.length * 1.1}s`;
  show("card");
  loadChapter(i);
  S.mode = "card";
}

function endChapter(lines, final) {
  S.mode = "ending";
  document.exitPointerLock?.();
  S.fadeTarget = 1;
  setTimeout(() => {
    stopAllLoops();
    $("end-lines").innerHTML = lines.map((l, k) => `<p style="animation-delay:${0.5 + k * 1.6}s">${l}</p>`).join("");
    $("end-go").textContent = final ? "Créditos" : "Próximo capítulo";
    $("end-go").style.animationDelay = `${1 + lines.length * 1.6}s`;
    $("end-go").onclick = () => {
      if (final) { show("credits"); S.mode = "credits"; for (const b of BEDS) bed(b, b === "manha" ? 0.5 : 0); return; }
      S.fade = 1; S.fadeTarget = 0;
      showCard(S.ch + 1);
    };
    show("end");
  }, 1600);
}

// ------------------------------------------------------------ telas
const SCREENS = ["title", "card", "end", "credits", "pause"];
function show(name) { for (const s of SCREENS) $(s).hidden = s !== name; $("hud").hidden = name !== null && name !== "hud"; }
function startPlay() {
  show("hud"); $("hud").hidden = false; S.mode = "play"; S.fade = 1; S.fadeTarget = 0;
  if (!touch) canvas.requestPointerLock?.();
}

function refreshTitle() {
  let saved = 0; try { saved = Number(localStorage.getItem(SAVE_KEY) || 0); } catch {}
  const box = $("chapters");
  box.innerHTML = "";
  CHAPTERS.forEach((ch, i) => {
    const b = document.createElement("button");
    b.textContent = ch.title; b.disabled = i > saved;
    b.title = i > saved ? "Termine o capítulo anterior" : ch.year;
    b.onclick = () => { initAudio(); showCard(i); };
    box.appendChild(b);
  });
}
$("play").onclick = () => { initAudio(); showCard(0); };
$("card-go").onclick = () => startPlay();
$("resume").onclick = () => startPlay();
$("to-title").onclick = () => { stopAllLoops(); for (const b of BEDS) bed(b, 0); S.mode = "title"; refreshTitle(); show("title"); };
$("credits-go").onclick = () => { for (const b of BEDS) bed(b, 0); S.mode = "title"; refreshTitle(); show("title"); };
$("note-close").onclick = () => closeNote();
$("mute").onclick = () => { setMuted(!isMuted()); $("mute").textContent = isMuted() ? "Som: desligado" : "Som: ligado"; };
refreshTitle();

function closeNote() {
  $("note").hidden = true; S.mode = "play";
  const cb = S.noteCb; S.noteCb = null; cb && cb();
}

// ------------------------------------------------------------ controles
const keys = new Set();
const touch = matchMedia("(pointer: coarse)").matches;
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  keys.add(e.code);
  if (S.mode === "note" && (e.code === "KeyE" || e.code === "Escape" || e.code === "Space" || e.code === "Enter")) { closeNote(); return; }
  if (S.mode === "card" && (e.code === "Enter" || e.code === "Space")) { startPlay(); return; }
  if (S.mode !== "play") return;
  if (e.code === "KeyE") interact();
  if (e.code === "KeyF") toggleFlash();
  if (e.code === "KeyH") showHint();
  if (e.code === "KeyM") $("mute").click();
});
addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
canvas.addEventListener("click", () => { if (S.mode === "play" && !touch && document.pointerLockElement !== canvas) canvas.requestPointerLock?.(); });
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement !== canvas && S.mode === "play" && !touch) { S.mode = "pause"; show("pause"); }
});
addEventListener("mousemove", (e) => {
  if (S.mode !== "play" || document.pointerLockElement !== canvas) return;
  look(e.movementX * 0.0022, e.movementY * 0.0022);
});
function look(dx, dy) {
  S.p.yaw -= dx;
  S.p.pitch = Math.max(-1.2, Math.min(1.2, S.p.pitch - dy));
}
function toggleFlash() { S.flashOn = !S.flashOn; sfx.lanterna(); }

// toque: metade esquerda anda, metade direita olha
const stick = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 }, lookT = { id: null, x: 0, y: 0 };
if (touch) {
  document.body.classList.add("touch");
  canvas.addEventListener("touchstart", (e) => {
    for (const t of e.changedTouches) {
      if (t.clientX < innerWidth / 2 && stick.id === null) Object.assign(stick, { id: t.identifier, x0: t.clientX, y0: t.clientY, dx: 0, dy: 0 });
      else if (lookT.id === null) Object.assign(lookT, { id: t.identifier, x: t.clientX, y: t.clientY });
    }
    e.preventDefault();
  }, { passive: false });
  canvas.addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stick.id) { stick.dx = Math.max(-1, Math.min(1, (t.clientX - stick.x0) / 50)); stick.dy = Math.max(-1, Math.min(1, (t.clientY - stick.y0) / 50)); }
      if (t.identifier === lookT.id) { look((t.clientX - lookT.x) * 0.006, (t.clientY - lookT.y) * 0.006); lookT.x = t.clientX; lookT.y = t.clientY; }
    }
    e.preventDefault();
  }, { passive: false });
  const endT = (e) => { for (const t of e.changedTouches) { if (t.identifier === stick.id) Object.assign(stick, { id: null, dx: 0, dy: 0 }); if (t.identifier === lookT.id) lookT.id = null; } };
  canvas.addEventListener("touchend", endT); canvas.addEventListener("touchcancel", endT);
  $("t-use").addEventListener("touchstart", (e) => { e.preventDefault(); if (S.mode === "play") interact(); else if (S.mode === "note") closeNote(); });
  $("t-hint").addEventListener("touchstart", (e) => { e.preventDefault(); if (S.mode === "play") showHint(); });
  $("t-flash").addEventListener("touchstart", (e) => { e.preventDefault(); if (S.mode === "play") toggleFlash(); });
  $("t-pause").addEventListener("touchstart", (e) => { e.preventDefault(); if (S.mode === "play") { S.mode = "pause"; show("pause"); } });
}

// ------------------------------------------------------------ dicas
function showHint() {
  const tips = S.chapter.hint ? S.chapter.hint(g) : null;
  if (!tips) return;
  // apertar de novo com a dica aberta mostra o nível mais claro
  S.hintLevel = !$("hint").hidden ? Math.min(1, S.hintLevel + 1) : S.hintLevel;
  $("hint-text").textContent = tips[S.hintLevel];
  $("hint-more").textContent = S.hintLevel === 0 ? `${touch ? "Toque em Dica" : "Aperte H"} de novo para uma pista mais clara.` : "";
  $("hint-who").textContent = S.hintLevel === 0 ? `${S.chapter.who} pensa` : "Pista";
  $("hint").hidden = false; $("nudge").hidden = true;
  S.hintT = 9;
  sfx.papel();
}

// ------------------------------------------------------------ interação
function target() {
  const eye = [S.p.x, S.p.eye, S.p.z], f = forward(S.p.yaw, S.p.pitch);
  let best = null;
  const consider = (px, py, pz, reach, cone, obj) => {
    const v = [px - eye[0], py - eye[1], pz - eye[2]], d = Math.hypot(...v);
    if (d > reach) return;
    const dot = (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / d;
    if (dot < cone) return;
    const score = d * (1.6 - dot);
    if (!best || score < best.score) best = { ...obj, score };
  };
  for (const it of S.items) {
    if (it.hidden || it.floor !== S.floor || (it.when && !it.when(g))) continue;
    consider(it.x, it.y, it.z, it.kind === "none" ? 2.4 : 2.2, it.kind === "none" ? 0.82 : 0.9, { type: "item", it });
  }
  for (const [name, d] of Object.entries(S.doors)) {
    if (d.def.floor !== S.floor) continue;
    consider(d.def.x * 2 + 1, 1.1, d.def.y * 2 + 1, 2.3, 0.78, { type: "door", name });
  }
  return best;
}

function interact() {
  const t = target();
  if (!t) return;
  if (t.type === "item") { t.it.use(g); return; }
  const d = S.doors[t.name];
  if (d.locked) { sfx.trancada(); g.say(S.chapter.lockedText[t.name] || "Trancada.", S.chapter.who); return; }
  const opening = d.target < 0.5;
  // abre para o lado oposto ao jogador
  const pose = doorPose(d.def);
  const side = pose.base === 0 ? Math.sign(S.p.z - (d.def.y * 2 + 1)) : Math.sign(S.p.x - (d.def.x * 2 + 1));
  if (opening) d.sign = pose.base === 0 ? (side >= 0 ? 1 : -1) : (side >= 0 ? -1 : 1);
  d.target = opening ? 1 : 0; d.speed = 2.2;
  sfx.porta(doorWorld(d.def));
}

// ------------------------------------------------------------ atualização
function update(dt) {
  S.time += dt;
  S.fade += (S.fadeTarget - S.fade) * Math.min(1, dt * 3);
  $("fade").style.opacity = S.fade.toFixed(3);
  if (!S.chapter) return;
  const playing = S.mode === "play" || S.mode === "ending";
  if (!playing && S.mode !== "note") return;

  // temporizadores da história (continuam rodando com uma nota aberta? não: pausam)
  if (S.mode !== "note") {
    for (const t of S.timers) t.t -= dt;
    const due = S.timers.filter((t) => t.t <= 0);
    S.timers = S.timers.filter((t) => t.t > 0);
    due.forEach((t) => t.fn());
  }

  // portas
  for (const d of Object.values(S.doors)) {
    const k = Math.min(1, dt * d.speed);
    d.open += Math.sign(d.target - d.open) * Math.min(Math.abs(d.target - d.open), k);
  }

  // ambiente
  const e = S.env, t = S.envTarget, k = Math.min(1, dt * 0.35);
  for (const key of ["fog", "age", "warm", "flash"]) e[key] += (t[key] - e[key]) * k;
  for (const key of ["ambient", "fogColor"]) e[key] = e[key].map((v, i) => v + (t[key][i] - v) * k);
  S.flashOffT = Math.max(0, S.flashOffT - dt);
  S.flickerT = Math.max(0, S.flickerT - dt);
  S.slipT = Math.max(0, S.slipT - dt);
  S.era = S.slipT > 0 ? "1996" : S.chapter.era;
  if (e.storm || S.chapter.env.storm) {
    S.lightningT -= dt;
    if (S.lightningT <= 0) { S.lightningT = 14 + Math.random() * 16; S.lightningFlash = 0.35; setTimeout(() => sfx.trovao(), 900 + Math.random() * 1400); }
  }
  S.lightningFlash = Math.max(0, S.lightningFlash - dt);

  if (S.mode !== "play") { updateSubs(dt); return; }

  // movimento
  let mx = 0, mz = 0;
  if (keys.has("KeyW") || keys.has("ArrowUp")) mz += 1;
  if (keys.has("KeyS") || keys.has("ArrowDown")) mz -= 1;
  if (keys.has("KeyA")) mx -= 1;
  if (keys.has("KeyD")) mx += 1;
  if (keys.has("ArrowLeft")) S.p.yaw += dt * 2;
  if (keys.has("ArrowRight")) S.p.yaw -= dt * 2;
  if (touch) { mx += stick.dx; mz -= stick.dy; }
  const len = Math.hypot(mx, mz);
  if (len > 0.05) {
    const sp = (keys.has("ShiftLeft") ? 2.6 : 1.7) * Math.min(1, len) * dt;
    const fx = -Math.sin(S.p.yaw), fz = -Math.cos(S.p.yaw), rx = Math.cos(S.p.yaw), rz = -Math.sin(S.p.yaw);
    const dx = ((fx * mz + rx * mx) / len) * sp, dz = ((fz * mz + rz * mx) / len) * sp;
    const before = { x: S.p.x, z: S.p.z };
    const n = moveWithCollision(S.floor, S.p, dx, dz, 0.24, doorOpen, propsFor(S.era));
    S.p.x = n.x; S.p.z = n.z;
    const moved = Math.hypot(n.x - before.x, n.z - before.z);
    S.p.step += moved;
    S.p.bob += moved * 5.2;
    if (S.p.step > 0.62) { S.p.step = 0; const room = roomAt(S.floor, ...cellOf(S.p.x, S.p.z)); sfx.passo(room ? room.floor : "wood", keys.has("ShiftLeft")); }
  }

  // escada
  const [cx, cy] = cellOf(S.p.x, S.p.z);
  if (cellAt(S.floor, cx, cy) === "S" && S.stairT <= 0) {
    const st = STAIRS.find((s) => s.floor === S.floor && s.x === cx && s.y === cy);
    S.stairT = 1.4; S.fadeTarget = 1; sfx.escada();
    setTimeout(() => { S.floor = st.to.floor; S.p.x = st.to.x * 2 + 1; S.p.z = st.to.y * 2 + 1; S.p.yaw = st.to.yaw; S.fadeTarget = 0; }, 450);
  }
  S.stairT = Math.max(0, S.stairT - dt);

  // gatilhos
  for (const tr of S.chapter.triggers) {
    const [x0, z0, x1, z1] = tr.rect;
    const inside = tr.floor === S.floor && S.p.x >= x0 && S.p.x <= x1 && S.p.z >= z0 && S.p.z <= z1;
    const was = S.inside.has(tr.id);
    if (inside && !was) {
      S.inside.add(tr.id);
      if ((tr.repeat || !S.fired.has(tr.id)) && (!tr.when || tr.when(g))) { S.fired.add(tr.id); tr.run(g); }
    } else if (!inside && was) S.inside.delete(tr.id);
  }

  updateGhost(dt);
  updateFigures(dt);
  updateSubs(dt);

  if (S.hintT > 0) { S.hintT -= dt; if (S.hintT <= 0) { $("hint").hidden = true; S.hintLevel = 0; } }
  S.objT += dt;
  if (S.objT > 90 && !S.nudged) { S.nudged = true; $("nudge").hidden = false; setTimeout(() => { $("nudge").hidden = true; }, 7000); }
  S.ambientT -= dt;
  if (S.ambientT <= 0) { S.ambientT = 30 + Math.random() * 30; AMBIENT[Math.floor(Math.random() * AMBIENT.length)](g); }

  // aviso de interação
  const tg = target();
  const pr = $("prompt");
  if (tg) {
    const label = tg.type === "item" ? tg.it.prompt : S.doors[tg.name].target > 0.5 ? "Fechar a porta" : "Abrir a porta";
    pr.innerHTML = `<kbd>${touch ? "Usar" : "E"}</kbd> ${label}`; pr.hidden = false;
  } else pr.hidden = true;
  S.target = tg;

  const hand = $("hand");
  const fl = flashLevel();
  hand.style.transform = `translate(${Math.cos(S.p.bob * 0.5) * 6}px, ${Math.abs(Math.sin(S.p.bob)) * 8 + S.p.pitch * 18}px)`;
  hand.style.setProperty("--lit", fl > 0.2 ? "1" : "0");

  const f = forward(S.p.yaw, S.p.pitch);
  const [lx, ly, lz] = listenerPos();
  setListener(lx, ly, lz, f[0], f[1], f[2]);
}

function updateGhost(dt) {
  const gh = S.ghost;
  if (!gh) return;
  gh.t += dt;
  const fadeIn = Math.min(1, gh.t / 0.5);
  if (!gh.gone && gh.floor === S.floor && gh.mode !== "stay" && gh.mode !== "behind") {
    const v = [gh.x - S.p.x, 1.4 - S.p.eye, gh.z - S.p.z], d = Math.hypot(...v), f = forward(S.p.yaw, S.p.pitch);
    const dot = (v[0] * f[0] + v[1] * f[1] + v[2] * f[2]) / d;
    if (dot > 0.95 && d < 11 && flashLevel() > 0.3) gh.lit += dt; else gh.lit = Math.max(0, gh.lit - dt * 0.5);
    if (gh.lit > (gh.mode === "stare" ? 0.9 : 0.35)) vanish(gh, true);
  }
  if (!gh.gone && gh.t > gh.dur) vanish(gh, false);
  if (gh.gone) { gh.alpha -= dt * 3; if (gh.alpha <= 0) S.ghost = null; }
  else gh.alpha = fadeIn;
}
function updateFigures(dt) {
  for (const f of S.figures) {
    f.t += dt;
    if (f.path.length) {
      const n = f.path[0], dx = n.x - f.x, dz = n.z - f.z, d = Math.hypot(dx, dz), st = f.speed * dt;
      if (d <= st) { f.x = n.x; f.z = n.z; f.path.shift(); if (!f.path.length) f.gone = true; }
      else { f.x += (dx / d) * st; f.z += (dz / d) * st; }
      f.step += st;
      if (f.sound && f.step > 0.45) { f.step = 0; sfx.passoLeve(g.pos(f.floor, f.x, f.z, 0.1)); }
    }
    if (f.dur && f.t > f.dur) f.gone = true;
    if (f.fadeNear && f.floor === S.floor && Math.hypot(f.x - S.p.x, f.z - S.p.z) < f.fadeNear) f.gone = true;
    f.a = f.gone ? Math.max(0, f.a - dt * 2.5) : Math.min(f.alpha, f.a + dt * 2.5);
  }
  S.figures = S.figures.filter((f) => !(f.gone && f.a <= 0));
}

function vanish(gh, lit) {
  gh.gone = true;
  if (lit) { sfx.sussurro(g.pos(gh.floor, gh.x, gh.z, 1.6), 1.2); S.flickerT = Math.max(S.flickerT, 0.5); }
  gh.onGone && gh.onGone();
}

function updateSubs(dt) {
  const box = $("subs");
  if (!S.subs.length) { if (box.childElementCount) box.innerHTML = ""; return; }
  const cur = S.subs[0];
  if (S.subT === 0) box.innerHTML = cur.who ? `<span class="who">${cur.who}</span>${cur.text}` : `<span class="hint">${cur.text}</span>`;
  S.subT += dt;
  if (S.subT > cur.dur) { S.subs.shift(); S.subT = 0; box.innerHTML = ""; }
}

function flashLevel() {
  if (!S.flashOn || S.flashOffT > 0) return 0;
  let f = S.env.flash;
  if (S.flickerT > 0) f *= Math.random() < 0.45 ? 0.05 : 1;
  return f * (0.96 + Math.sin(S.time * 23) * 0.02 + Math.sin(S.time * 3.1) * 0.02);
}

// ------------------------------------------------------------ desenho
function render() {
  if (!S.chapter) return;
  const e = S.env;
  const bobY = Math.sin(S.p.bob) * 0.028, bobX = Math.cos(S.p.bob * 0.5) * 0.015;
  const cam = { x: S.p.x + Math.cos(S.p.yaw) * bobX, y: S.p.eye + bobY, z: S.p.z - Math.sin(S.p.yaw) * bobX, yaw: S.p.yaw, pitch: S.p.pitch, fov: 1.18 };
  const flick = S.flickerT > 0 ? (Math.random() < 0.5 ? 0.1 : 1) : 1;
  const lights = S.lights.filter((l) => l.floor === S.floor).map((l) => ({
    ...l, color: l.color.map((c) => c * flick * (l.flicker ? 1 - l.flicker * 0.5 * (Math.sin(S.time * 17 + l.x) > 0.7 ? 1 : Math.random() * 0.3) : 1))
  }));
  if (S.slipT > 0) lights.push({ x: S.p.x, y: 2.4, z: S.p.z, r: 9, color: [0.9, 0.62, 0.32] });
  const amb = e.ambient.map((a) => a + S.lightningFlash * (S.lightningFlash > 0.2 ? 0.9 : 0.4));
  R.begin(cam, { ...e, ambient: amb, flash: flashLevel(), age: S.slipT > 0 ? 0 : e.age, warm: S.slipT > 0 ? 0.8 : e.warm }, lights, S.time);
  R.draw(houseMesh[S.floor]);
  R.draw(propMesh[S.era][S.floor]);
  for (const d of Object.values(S.doors)) {
    if (d.def.floor !== S.floor) continue;
    const p = doorPose(d.def);
    R.draw(leafMesh, mat4.trs(p.hx, 0, p.hz, p.base + d.sign * d.open * Math.PI * 0.5 * 0.92));
  }
  const pulse = 0.08 + 0.06 * Math.sin(S.time * 3);
  for (const it of S.items) {
    if (it.hidden || it.floor !== S.floor || it.kind === "none" || (it.when && !it.when(g))) continue;
    const glow = S.target && S.target.it === it ? 0.45 : pulse;
    R.draw(itemMesh[it.kind], mat4.trs(it.x, it.y, it.z, it.kind === "photo" ? 0 : 0.4), { glow });
  }
  const figs = S.figures.filter((f) => f.floor === S.floor && f.a > 0)
    .sort((a, b) => Math.hypot(b.x - S.p.x, b.z - S.p.z) - Math.hypot(a.x - S.p.x, a.z - S.p.z));
  if (figs.length) {
    R.blend(true);
    for (const f of figs) R.draw(f.mesh, mat4.trs(f.x, 0, f.z, Math.atan2(S.p.x - f.x, S.p.z - f.z), f.scale), { alpha: f.a, glow: 0.3 });
    R.blend(false);
  }
  const gh = S.ghost;
  if (gh && gh.floor === S.floor && gh.alpha > 0) {
    const ang = Math.atan2(S.p.x - gh.x, S.p.z - gh.z);
    const near = Math.min(1, Math.hypot(S.p.x - gh.x, S.p.z - gh.z) / 6);
    const jit = (Math.random() - 0.5) * 0.02;
    R.blend(true);
    R.draw(ghostMesh, mat4.trs(gh.x + jit, 0, gh.z, ang, 1.0), { alpha: gh.alpha * (0.72 + Math.random() * 0.14), glow: 0.12 + near * 1.3 });
    R.blend(false);
  }
}

// ------------------------------------------------------------ laço
let last = performance.now(), manual = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!manual) { update(dt); render(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// fundo do título: a casa no primeiro capítulo, girando devagar
loadChapter(0); S.timers = []; S.subs = []; stopAllLoops(); S.mode = "title";
S.p.x = 9; S.p.z = 9; S.floor = 0;
(function titleSpin() {
  if (S.mode === "title") { S.p.yaw += 0.0015; S.env.flash = 0.8; }
  requestAnimationFrame(titleSpin);
})();

// ganchos para testes automáticos
window.__casa = { S, g, loadChapter, showCard, startPlay, interact, CHAPTERS, show,
  manual(on) { manual = on; }, step(dt) { update(dt); render(); } };
