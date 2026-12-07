// Builds drawings/queue.html: a service room with a door people come in by, a line waiting along a rope barrier,
// and a counter with a clerk behind it under a "now serving" sign, drawn with the anatomy skill's kit (14b E2).
//
//   node plugins/analogy-engine/scripts/build_queue.mjs
//
// The model and the result line are the 08e scene's (scripts/queue-live.js); only the picture, the parts layer and
// the empty start are new. The line is a fixed row of drawn people that the page shows or hides, so the drawing order
// (far to near) is set here once; past the last place the count is written under the picture.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, growing to the left on screen, z up) ----
const W = 600;
const H = 400;
const FLOOR = { x: -66, y: -96, w: 58, d: 186, r: 3 };
const WALL_H = 60;
const BACK = { x: -66, y: -96, w: 8, d: 186, r: 1 }; // its face is x = -58
const SIDE = { x: -66, y: -96, w: 58, d: 8, r: 1 }; // its face is y = -88
const BX = BACK.x + BACK.w;
const SY = SIDE.y + SIDE.d;
const DESK = { x: -42, y: -84, w: 12, d: 34, r: 1.5 }; // the counter, its customer side at x = -30
const DESK_Z = 13;
const CLERK = [-50, -67];
const CUST = [-21, -67]; // where the person being served stands
const LANE_X = -14;
const SLOTS = Array.from({ length: 10 }, (_, i) => [LANE_X, -46 + i * 11.5]);
const ROPE_X = -25;
const POSTS = [-44, -12, 20, 52];
const DOOR = { y0: 62, y1: 82, z1: 44 };
const SIGN = { y0: -82, y1: -52, z0: 32, z1: 45 };

const P = k.fitProjection(
  [...k.boxCorners(FLOOR, -6, 0), [BACK.x, BACK.y + BACK.d, WALL_H], [SIDE.x + SIDE.w, SIDE.y, WALL_H], [BACK.x, BACK.y, WALL_H]],
  W,
  H,
  { pad: 6, azimuth: 25, elevation: 36 },
);
const { cam, at, poly, solid, line, dots, frustum, person, consts: baseConsts } = drawWith(P);

// ---- Room: a tiled floor and two plain walls with a skirting board ----
function floor() {
  let s = solid(k.slabOf(FLOOR, -6, 6, P, 4, 0.6), { tone: "mid" });
  let tiles = "";
  for (let x = FLOOR.x + 16; x < FLOOR.x + FLOOR.w - 2; x += 16) tiles += k.lineOnTop([x, FLOOR.y + 9], [x, FLOOR.y + FLOOR.d - 1], 0, P);
  for (let y = FLOOR.y + 24; y < FLOOR.y + FLOOR.d - 2; y += 16) tiles += k.lineOnTop([FLOOR.x + 9, y], [FLOOR.x + FLOOR.w - 1, y], 0, P);
  s += line(tiles, "faint");
  // A mat inside the door.
  const mat = { x: BX + 3, y: DOOR.y0 - 2, w: 14, d: DOOR.y1 - DOOR.y0 + 4, r: 1.5 };
  s += solid(k.slabOf(mat, 0, 0.6, P, 3, 0.2), { tone: "lo", crease: "faint", top: "k3" });
  return s;
}
function walls() {
  let s = solid(k.slabOf(SIDE, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf(BACK, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf({ x: BX, y: SY, w: 2, d: DOOR.y0 - SY - 2, r: 0.3 }, 0, 5, P, 2), { tone: "lo" });
  s += solid(k.slabOf({ x: BX, y: SY, w: FLOOR.x + FLOOR.w - BX - 1, d: 2, r: 0.3 }, 0, 5, P, 2), { tone: "lo" });
  return s;
}

// ---- The door on the back wall: frame, a panelled leaf, a handle and a lamp that lights when someone comes in ----
function door() {
  const face = (y, z, dx = 0.1) => [BX + dx, y, z];
  let s = solid(k.slabOf({ x: BX, y: DOOR.y0 - 2, w: 2.4, d: DOOR.y1 - DOOR.y0 + 4, r: 0.4 }, 0, DOOR.z1 + 2, P, 2, 0.3), { tone: "mid" });
  s += solid(k.slabOf({ x: BX, y: DOOR.y0, w: 1.2, d: DOOR.y1 - DOOR.y0, r: 0.3 }, 0, DOOR.z1, P, 2, 0.2), { tone: "lo", top: "k2" });
  let panels = "";
  for (const [z0, z1] of [[6, 24], [28, 46]]) panels += poly([face(DOOR.y0 + 3, z0, 1.3), face(DOOR.y1 - 3, z0, 1.3), face(DOOR.y1 - 3, z1, 1.3), face(DOOR.y0 + 3, z1, 1.3)]);
  s += line(panels, "lo");
  s += solid(k.cylinder(BX + 2.2, DOOR.y0 + 3.5, 1, 25, 2.2, P, 12), { tone: "mid", crease: "none" });
  const lamp = at(face((DOOR.y0 + DOOR.y1) / 2, DOOR.z1 + 7, 1));
  s += solid(k.slabOf({ x: BX, y: (DOOR.y0 + DOOR.y1) / 2 - 3, w: 1.6, d: 6, r: 0.8 }, DOOR.z1 + 4.5, 5, P, 3, 0.3), { tone: "mid" });
  return s + `<circle id="q-lamp" class="lp" r="${(1.6 * cam.k).toFixed(1)}" cx="${lamp[0].toFixed(1)}" cy="${lamp[1].toFixed(1)}"/>`;
}

// ---- The counter: a long box with a top that overhangs, a front panel and a little bell ----
function desk() {
  let s = `<path class="kh0" d="${k.haloOf(k.insetPlan(DESK, -1.5), 0, 0.2, P)}"/>`;
  s += solid(k.slabOf(DESK, 0, DESK_Z - 1.6, P, 3, 0.4), { tone: "mid", crease: "faint" });
  s += line(k.segment([DESK.x + DESK.w + 0.05, DESK.y + 4, 3], [DESK.x + DESK.w + 0.05, DESK.y + DESK.d - 4, 3], P), "faint");
  s += solid(k.slabOf(k.insetPlan(DESK, -1.4), DESK_Z - 1.6, 1.6, P, 3, 0.3), { tone: "mid" });
  s += solid(k.cylinder(DESK.x + 7, DESK.y + 8, 1.6, DESK_Z, 1.4, P, 20, 0.3), { tone: "mid", crease: "lo" });
  s += dots([at([DESK.x + 7, DESK.y + 8, DESK_Z + 1.8])], 0.7, "kd");
  return s;
}

// ---- The sign on the back wall over the counter: a box with "now serving" bars and a bar that fills as the person
// at the counter is served (the 08e progress bar, drawn live along its face) ----
function sign() {
  const fx = BX + 3;
  const face = (y, z) => [fx + 0.05, y, z];
  let s = solid(k.slabOf({ x: BX, y: SIGN.y0, w: 3, d: SIGN.y1 - SIGN.y0, r: 0.8 }, SIGN.z0, SIGN.z1 - SIGN.z0, P, 3, 0.3), { tone: "mid" });
  s += `<path class="kv" d="${poly([face(SIGN.y1 - 2, SIGN.z0 + 2), face(SIGN.y0 + 2, SIGN.z0 + 2), face(SIGN.y0 + 2, SIGN.z1 - 2), face(SIGN.y1 - 2, SIGN.z1 - 2)])}"/>`;
  // The track the bar fills.
  s += `<path class="sb" stroke-width="${(2.2 * cam.k).toFixed(1)}" d="${poly([face(SIGN.y1 - 5, SIGN.z0 + 5), face(SIGN.y0 + 5, SIGN.z0 + 5)], false)}"/>`;
  // Two lines of "text" on the sign, drawn as short strokes (scaled SVG text would be under 12px on a phone).
  let words = "";
  for (const [z, n] of [[SIGN.z1 - 5, 3], [SIGN.z1 - 8.5, 2]]) {
    let y = SIGN.y1 - 5;
    for (let i = 0; i < n; i++) { const len = 6 - i * 1.2; words += poly([face(y, z), face(y - len, z)], false); y -= len + 2.4; }
  }
  s += `<path class="sw" stroke-width="${(1.1 * cam.k).toFixed(1)}" d="${words}"/>`;
  return s + `<path id="q-bar" class="br" stroke-width="${(2.2 * cam.k).toFixed(1)}" d=""/>`;
}

// ---- The rope barrier: brass posts on round feet with a rope sagging between them ----
function rope() {
  let s = "";
  const ropeZ = 14;
  for (const y of POSTS) {
    s += `<path class="kh0" d="${k.haloOf({ x: ROPE_X - 3.5, y: y - 3.5, w: 7, d: 7, r: 3.5 }, 0, 0.2, P)}"/>`;
    s += solid(k.cylinder(ROPE_X, y, 3, 0, 1.2, P, 24, 0.3), { tone: "mid", crease: "lo" });
    s += solid(k.cylinder(ROPE_X, y, 0.8, 1.2, ropeZ + 1, P, 12), { tone: "mid", crease: "none" });
    s += solid(k.cylinder(ROPE_X, y, 1.4, ropeZ + 1, 1.6, P, 16, 0.3), { tone: "mid", crease: "none" });
  }
  let cord = "";
  for (let i = 1; i < POSTS.length; i++) {
    const pts = [];
    for (let t = 0; t <= 1.0001; t += 0.1) pts.push([ROPE_X, POSTS[i - 1] + (POSTS[i] - POSTS[i - 1]) * t, ropeZ - 4 * Math.sin(Math.PI * t)]);
    cord += poly(pts, false);
  }
  const w = 1.2 * cam.k;
  return s + `<path class="pE" stroke-width="${(w + 1).toFixed(1)}" d="${cord}"/><path class="rp" stroke-width="${w.toFixed(1)}" d="${cord}"/>`;
}

// ---- A plant in a pot by the side wall, for the room's sake ----
function plant() {
  const c = [-14, -82];
  let s = `<path class="kh0" d="${k.haloOf({ x: c[0] - 6, y: c[1] - 6, w: 12, d: 12, r: 6 }, 0, 0.2, P)}"/>`;
  s += solid(frustum(c[0], c[1], 3.6, 0, 5, 10, 32), { tone: "mid" });
  let leaves = "";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    leaves += poly([[c[0], c[1], 10], [c[0] + 5 * Math.cos(a), c[1] + 5 * Math.sin(a), 18 + (i % 3) * 3], [c[0] + 7 * Math.cos(a + 0.2), c[1] + 7 * Math.sin(a + 0.2), 15 + (i % 2) * 3]], false);
  }
  return s + `<path class="lf" stroke-width="${(1.6 * cam.k).toFixed(1)}" d="${leaves}"/>`;
}

// ---- Page ----
const p = "q";
const part = (id, name, inner) => partOf(p, id, name, inner);
// The line, far to near: the first in line (smallest y) is the farthest.
const lineMarkup = SLOTS.map((s, i) => person(s, { id: `q-s${i}` })).join("");

const back = [
  `<g class="ks">${floor()}</g>`,
  `<g class="ks">${walls()}</g>`,
  part("door", "Door", door()),
  part("sign", "Now serving sign", sign()),
  part("clerk", "Clerk", person(CLERK, { tone: "w" })),
  part("desk", "Counter", desk() + person(CUST, { id: "q-cust" })),
  part("rope", "Rope barrier", rope()),
  part("line", "Waiting line", lineMarkup),
  `<g class="ks">${plant()}</g>`,
].join("\n");

const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));
// On a phone the view closes in on the counter, the clerk, the sign and the line, as far as the door.
const narrow = (() => {
  const pts = [[BX, SIGN.y0 - 4, SIGN.z1 + 4], [BX, SIGN.y1 + 4, SIGN.z1 + 4], [CUST[0] + 6, CUST[1] - 6, 0], [DESK.x + DESK.w + 2, DESK.y - 3, 0], [DESK.x + DESK.w + 2, DESK.y - 3, DESK_Z + 2], [LANE_X + 6, SLOTS[4][1] + 6, 0], [BX, SLOTS[4][1] + 6, 30], [BX + 2.4, DOOR.y1 + 2, 0], [BX + 2.4, DOOR.y1 + 2, DOOR.z1 + 10]].map(at);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 8;
  const y = Math.max(0, Math.min(...ys) - pad);
  const h = Math.min(H, Math.max(...ys) + pad) - y;
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const w = Math.min(W, Math.max(Math.max(...xs) - Math.min(...xs) + pad * 2, h / 1.1));
  const x = Math.max(0, Math.min(W - w, cx - w / 2));
  return [x, y, w, h].map((v) => +v.toFixed(1));
})();

const consts = {
  ...baseConsts(W, H),
  SLOTS: SLOTS.length,
  BAR: [BX + 3.1, SIGN.y1 - 5, SIGN.y0 + 5, SIGN.z0 + 5],
  NARROW: narrow,
  TAG: tags({
    door: [[BX + 1, DOOR.y0 + 2, 38], "r"],
    sign: [[BX + 3, SIGN.y0 + 2, SIGN.z1 - 2], "r"],
    clerk: [[CLERK[0], CLERK[1] + 3, 20], "l"],
    desk: [[DESK.x + DESK.w, DESK.y + 4, DESK_Z - 4], "r"],
    rope: [[ROPE_X, POSTS[2], 14], "l"],
    line: [[LANE_X, SLOTS[3][1], 24], "b"],
  }),
};

const UNDER = `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 0;font-size:13px;color:var(--muted)">
<span id="q-vals" style="color:var(--text)"></span><span id="q-clock"></span></div>
`;

writeScene({
  id: "queue",
  prefix: p,
  label: "A service room: people come in by a door, wait in a line along a rope barrier, and are served one at a time at a counter under a now serving sign",
  back,
  under: UNDER,
  parts: [["door", "Door"], ["line", "Waiting line"], ["rope", "Rope barrier"], ["desk", "Counter"], ["clerk", "Clerk"], ["sign", "Now serving sign"]],
  sliders: [
    { id: "arr", label: "Arrivals a minute", min: 1, max: 12, value: 6 },
    { id: "srv", label: "Served a minute", min: 1, max: 12, value: 8 },
  ],
  buttons: [["play", "Play"]],
  consts,
  live: "queue-live.js",
  css: "queue-style.css",
});
