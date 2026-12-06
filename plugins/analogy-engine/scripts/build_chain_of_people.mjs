// Builds drawings/chain-of-people.html: an office with five desks in a row, a clerk behind each with their own
// notepad, and a board on the wall that shows how many desks there are, drawn with the anatomy skill's kit (14b E2).
//
//   node plugins/analogy-engine/scripts/build_chain_of_people.mjs
//
// The model, timing and result line are the 08e/08f scene's (scripts/chain-of-people-live.js): a job slip hops down
// the desks, getting smaller, then the answers hop back, last clerk first; a job bigger than the office is called off.
// Only the picture, the parts layer and the notepads are new.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, growing to the left on screen, z up) ----
const W = 600;
const H = 300;
const FLOOR = { x: -52, y: -100, w: 48, d: 204, r: 3 };
const WALL_H = 42;
const BACK = { x: -52, y: -100, w: 8, d: 204, r: 1 }; // its face is x = -44
const SIDE = { x: -52, y: -100, w: 48, d: 8, r: 1 }; // its face is y = -92
const BX = BACK.x + BACK.w;
const SY = SIDE.y + SIDE.d;
const DESKS = 5;
const STATIONS = Array.from({ length: DESKS + 1 }, (_, i) => 74 - i * 30); // y of each desk; the sixth has no desk
const DESK = { x: -22, w: 14, d: 20 };
const DESK_Z = 10;
const CLERK_X = -37;
const PAD = { x: -19, w: 6, d: 7 }; // the notepad, on the left of each desk top
const HOP_X = -13; // the slip travels over the desk tops along this line
const BOARD = { y0: -12, y1: 30, z0: 26, z1: 38 };

const P = k.fitProjection(
  [...k.boxCorners(FLOOR, -6, 0), [BACK.x, BACK.y + BACK.d, WALL_H], [SIDE.x + SIDE.w, SIDE.y, WALL_H], [BACK.x, BACK.y, WALL_H]],
  W,
  H,
  { pad: 6, azimuth: 25, elevation: 36 },
);
const { cam, at, poly, solid, line, dots, person, consts: baseConsts } = drawWith(P);
const deskPlan = (y) => ({ x: DESK.x, y: y - DESK.d / 2, w: DESK.w, d: DESK.d, r: 1.2 });

// ---- Room: a wooden floor and two plain walls with a skirting board ----
function room() {
  let s = solid(k.slabOf(FLOOR, -6, 6, P, 4, 0.6), { tone: "mid" });
  let boards = "";
  for (let x = FLOOR.x + 17; x < FLOOR.x + FLOOR.w - 2; x += 9) boards += k.lineOnTop([x, FLOOR.y + 9], [x, FLOOR.y + FLOOR.d - 1], 0, P);
  s += line(boards, "faint");
  s += solid(k.slabOf(SIDE, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf(BACK, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf({ x: BX, y: SY, w: 2, d: FLOOR.y + FLOOR.d - SY - 1, r: 0.3 }, 0, 4, P, 2), { tone: "lo" });
  s += solid(k.slabOf({ x: BX, y: SY, w: FLOOR.x + FLOOR.w - BX - 1, d: 2, r: 0.3 }, 0, 4, P, 2), { tone: "lo" });
  return s;
}

// ---- The board on the back wall: one small desk mark for each desk in the office ----
function board() {
  const fx = BX + 2;
  const face = (y, z, dx = 0.05) => [fx + dx, y, z];
  let s = solid(k.slabOf({ x: BX, y: BOARD.y0, w: 2, d: BOARD.y1 - BOARD.y0, r: 0.6 }, BOARD.z0, BOARD.z1 - BOARD.z0, P, 3, 0.3), { tone: "mid" });
  s += `<path class="kv" d="${poly([face(BOARD.y1 - 1.5, BOARD.z0 + 1.5), face(BOARD.y0 + 1.5, BOARD.z0 + 1.5), face(BOARD.y0 + 1.5, BOARD.z1 - 1.5), face(BOARD.y1 - 1.5, BOARD.z1 - 1.5)])}"/>`;
  const step = (BOARD.y1 - BOARD.y0 - 6) / DESKS;
  let marks = "";
  for (let i = 0; i < DESKS; i++) {
    const y1 = BOARD.y1 - 3 - i * step - 1;
    const y0 = y1 - step + 3.2;
    const z0 = BOARD.z0 + 4;
    // A desk: its top and two legs, in chalk.
    marks += poly([face(y1, z0 + 5), face(y0, z0 + 5)], false) + poly([face(y1 - 0.6, z0 + 5), face(y1 - 0.6, z0)], false) + poly([face(y0 + 0.6, z0 + 5), face(y0 + 0.6, z0)], false);
  }
  return s + `<path class="ch" stroke-width="${(0.9 * cam.k).toFixed(1)}" d="${marks}"/>`;
}

// ---- The desks: a top on a closed front panel, a tray at the back corner; the sixth place is only an outline ----
function desks() {
  let s = "";
  for (let i = 0; i < DESKS; i++) {
    const pl = deskPlan(STATIONS[i]);
    s += `<path class="kh0" d="${k.haloOf(k.insetPlan(pl, -1.5), 0, 0.2, P)}"/>`;
    s += solid(k.slabOf(pl, 0, DESK_Z - 1.4, P, 3, 0.4), { tone: "mid", crease: "faint" });
    s += line(k.segment([pl.x + pl.w + 0.05, pl.y + 3, 2.5], [pl.x + pl.w + 0.05, pl.y + pl.d - 3, 2.5], P), "faint");
    s += solid(k.slabOf(k.insetPlan(pl, -1), DESK_Z - 1.4, 1.4, P, 3, 0.3), { tone: "mid" });
    s += solid(k.slabOf({ x: pl.x + 2, y: pl.y + 1.5, w: 5, d: 5, r: 0.5 }, DESK_Z, 1.6, P, 2, 0.2), { tone: "lo", top: "k2" });
  }
  const gap = deskPlan(STATIONS[DESKS]);
  return s + `<path id="cop-gap" class="gp" style="display:none" d="${k.planOutline(gap, 0.3, P, 3)}"/>`;
}

// ---- The notepads: one on each desk, written on while its clerk waits, ticked once the answer comes back ----
function notepads() {
  let s = "";
  for (let i = 0; i < DESKS; i++) {
    const y = STATIONS[i] + 2;
    const pl = { x: PAD.x, y, w: PAD.w, d: PAD.d, r: 0.4 };
    s += solid(k.slabOf(pl, DESK_Z, 0.5, P, 2, 0.1), { tone: "lo", top: "kt" });
    s += line(k.lineOnTop([PAD.x + 0.8, y + 0.6], [PAD.x + 0.8, y + PAD.d - 0.6], DESK_Z + 0.55, P), "lo");
    let writing = "";
    for (let r = 0; r < 3; r++) writing += k.lineOnTop([PAD.x + 2 + r * 1.3, y + PAD.d - 1.2], [PAD.x + 2 + r * 1.3, y + 1.4 + r * 0.9], DESK_Z + 0.6, P);
    const tick = k.onTop([[PAD.x + 3.4, y + 4.6], [PAD.x + 4.8, y + 3.6], [PAD.x + 1.8, y + 1.8]], DESK_Z + 0.6, P);
    s += `<path id="cop-w${i}" class="nw" stroke-width="${(0.7 * cam.k).toFixed(1)}" style="display:none" d="${writing}"/>`;
    s += `<path id="cop-k${i}" class="nk" stroke-width="${(0.9 * cam.k).toFixed(1)}" style="display:none" d="${tick}"/>`;
  }
  return s;
}

// ---- Page ----
const p = "cop";
const part = (id, name, inner) => partOf(p, id, name, inner);
// The clerks, far to near (the sixth, with no desk, is the farthest): shown only while the job needs them.
const clerks = STATIONS.map((y, i) => [y, i]).reverse().map(([y, i]) => person([CLERK_X, y], { id: `cop-c${i}`, cls: "cp" })).join("");

const back = [
  `<g class="ks">${room()}</g>`,
  part("board", "Desk board", board()),
  part("clerk", "Clerks", clerks),
  part("desks", "Desks", desks()),
  part("notepad", "Notepads", notepads()),
  part("slip", "Job slip", `<path id="cop-slip" class="sl" d=""/>`),
  part("answer", "Answer", `<path id="cop-ans" class="an" d=""/>`),
].join("\n");

const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));
// On a phone the view keeps every desk (the slip has to be seen going all the way) but drops the empty floor.
const narrow = (() => {
  const ends = [STATIONS[0] + 14, STATIONS[DESKS] - 14];
  const pts = ends.flatMap((y) => [[BX, y, BOARD.z1 + 3], [DESK.x + DESK.w + 2, y, 0], [CLERK_X, y, 26]]).map(at);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 6;
  const y = Math.max(0, Math.min(...ys) - pad);
  const h = Math.min(H, Math.max(...ys) + pad) - y;
  const x = Math.max(0, Math.min(...xs) - pad);
  const w = Math.min(W - x, Math.max(...xs) - Math.min(...xs) + pad * 2);
  return [x, y, w, h].map((v) => +v.toFixed(1));
})();

const consts = {
  ...baseConsts(W, H),
  DESKS,
  ST: STATIONS,
  HX: HOP_X,
  DZ: DESK_Z,
  NARROW: narrow,
  TAG: tags({
    board: [[BX + 2, BOARD.y0 + 2, BOARD.z1 - 2], "r"],
    clerk: [[CLERK_X, STATIONS[1], 23], "l"],
    desks: [[DESK.x + DESK.w, STATIONS[3] - 8, 5], "b"],
    notepad: [[PAD.x + 3, STATIONS[2] + 5, DESK_Z + 0.5], "l"],
    slip: [[HOP_X, (STATIONS[0] + STATIONS[1]) / 2, DESK_Z + 7], "r"],
    answer: [[HOP_X + 3, (STATIONS[3] + STATIONS[4]) / 2, DESK_Z + 3], "b"],
  }),
};

const UNDER = `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 0;font-size:13px;color:var(--muted)">
<span id="cop-vals" style="color:var(--text)"></span><span id="cop-sizes"></span></div>
`;

writeScene({
  id: "chain-of-people",
  prefix: p,
  label: "An office with five desks in a row, a clerk behind each with a notepad; a job slip is passed along the desks, smaller each time, and answers come back",
  back,
  under: UNDER,
  parts: [["clerk", "Clerks"], ["notepad", "Notepads"], ["slip", "Job slip"], ["answer", "Answer"], ["desks", "Desks"], ["board", "Desk board"]],
  sliders: [{ id: "n", label: "Size of the job", min: 1, max: 7, value: 4 }],
  buttons: [["play", "Play"]],
  consts,
  live: "chain-of-people-live.js",
  css: "chain-of-people-style.css",
});
