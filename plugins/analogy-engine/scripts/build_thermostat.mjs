// Builds drawings/thermostat.html: the corner of a room on a cold day, with a window that lets heat out, a radiator
// under it, and a round wall thermostat wired to the radiator, drawn with the anatomy skill's kit (14b E2).
//
//   node plugins/analogy-engine/scripts/build_thermostat.mjs
//
// The model and the result line are the 08e scene's (scripts/thermostat-live.js); only the picture, the parts layer
// and the cold start are new. The wire carries the heater's on/off message: its length is the delay, drawn.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, z up) ----
const W = 600;
const H = 392;
const FLOOR = { x: -60, y: -70, w: 104, d: 150, r: 3 };
const WALL_H = 108;
const BACK = { x: -60, y: -70, w: 8, d: 150, r: 1 }; // its face is x = -52
const SIDE = { x: -60, y: -70, w: 104, d: 8, r: 1 }; // its face is y = -62
const BX = BACK.x + BACK.w;
const SY = SIDE.y + SIDE.d;
const T = { x: BX, y: -30, z: 62 }; // the thermostat's centre on the back wall, right of the window
const RAD = { x: BX + 1, y: 8, w: 6, d: 54 }; // radiator footprint
const RAD_Z = [7, 37];
const WIN = { y0: 14, y1: 58, z0: 48, z1: 96 };

const P = k.fitProjection(
  [...k.boxCorners(FLOOR, -6, 0), [BACK.x, BACK.y + BACK.d, WALL_H], [SIDE.x + SIDE.w, SIDE.y, WALL_H], [BACK.x, BACK.y, WALL_H]],
  W,
  H,
  { pad: 6, azimuth: 25, elevation: 40 },
);
const { cam, at, poly, solid, line, dots, ellipseD, consts: baseConsts } = drawWith(P);

// ---- Room: floorboards, a rug, two plastered walls with a skirting board ----
function floor() {
  let s = solid(k.slabOf(FLOOR, -6, 6, P, 4, 0.6), { tone: "mid" });
  let boards = "";
  for (let y = FLOOR.y + 14; y < FLOOR.y + FLOOR.d - 2; y += 14) boards += k.lineOnTop([FLOOR.x + 9, y], [FLOOR.x + FLOOR.w - 1, y], 0, P);
  // Board ends, staggered.
  for (let y = FLOOR.y + 14, row = 0; y < FLOOR.y + FLOOR.d; y += 14, row++) {
    for (let x = FLOOR.x + 30 + (row % 3) * 22; x < FLOOR.x + FLOOR.w - 4; x += 66) boards += k.lineOnTop([x, y - 14], [x, Math.min(y, FLOOR.y + FLOOR.d - 1)], 0, P);
  }
  s += line(boards, "faint");
  // A rug with a woven border.
  const rug = { x: -26, y: -22, w: 54, d: 70, r: 5 };
  s += solid(k.slabOf(rug, 0, 0.8, P, 4, 0.2), { tone: "lo", crease: "faint", top: "k3" });
  s += line(k.planOutline(k.insetPlan(rug, 4), 0.8, P, 4), "faint") + line(k.planOutline(k.insetPlan(rug, 6), 0.8, P, 4), "faint");
  return s;
}
function walls() {
  let s = solid(k.slabOf(SIDE, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf(BACK, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  // Skirting boards along both walls.
  s += solid(k.slabOf({ x: BX, y: SY, w: 2, d: FLOOR.y + FLOOR.d - SY - 1, r: 0.3 }, 0, 6, P, 2), { tone: "lo" });
  s += solid(k.slabOf({ x: BX, y: SY, w: FLOOR.x + FLOOR.w - BX - 1, d: 2, r: 0.3 }, 0, 6, P, 2), { tone: "lo" });
  // A picture rail high on the back wall.
  s += line(k.segment([BX + 0.1, SY + 2, 88], [BX + 0.1, WIN.y0 - 4, 88], P) + k.segment([BX + 0.1, WIN.y1 + 4, 88], [BX + 0.1, FLOOR.y + FLOOR.d - 1, 88], P), "faint");
  return s;
}

// ---- The window on the back wall: frame, sill, two panes, a cold sky with a far hill ----
function windowPart() {
  const fx = BX + 2;
  const face = (y, z) => [fx + 0.05, y, z];
  let s = solid(k.slabOf({ x: BX, y: WIN.y0, w: 2, d: WIN.y1 - WIN.y0, r: 0.4 }, WIN.z0, WIN.z1 - WIN.z0, P, 2, 0.3), { tone: "mid" });
  const pane = (y0, y1) => poly([face(y0, WIN.z0 + 3), face(y1, WIN.z0 + 3), face(y1, WIN.z1 - 3), face(y0, WIN.z1 - 3)]);
  const ym = (WIN.y0 + WIN.y1) / 2;
  for (const [y0, y1] of [[WIN.y0 + 3, ym - 1.2], [ym + 1.2, WIN.y1 - 3]]) {
    s += `<path class="gl" d="${pane(y0, y1)}"/>`;
    // A far hill line and a glare streak in each pane.
    s += line(poly([face(y0, WIN.z0 + 16), face((y0 + y1) / 2, WIN.z0 + 22), face(y1, WIN.z0 + 14)], false), "faint");
    s += `<path class="pS" stroke-width="${(1.2 * cam.k).toFixed(1)}" d="${poly([face(y0 + 4, WIN.z1 - 10), face(y0 + 12, WIN.z1 - 22)], false)}"/>`;
    s += line(pane(y0, y1), "lo");
  }
  // Snow on the hill: a few flakes.
  const flakes = [[20, 80], [27, 70], [33, 88], [45, 76], [51, 64], [40, 60], [24, 58]].map(([y, z]) => at(face(y, z)));
  s += dots(flakes, 0.8, "kd");
  // The sill.
  s += solid(k.slabOf({ x: BX, y: WIN.y0 - 3, w: 6, d: WIN.y1 - WIN.y0 + 6, r: 0.6 }, WIN.z0 - 3, 3, P, 2, 0.3), { tone: "mid" });
  // Cold air falling from the glass, drawn live.
  return s + `<path id="th-draught" class="dr" d=""/>`;
}

// ---- The radiator: a row of columns on two legs, a valve at its end ----
function radiator() {
  let s = `<path class="kh0" d="${k.haloOf({ x: RAD.x - 1, y: RAD.y - 1, w: RAD.w + 4, d: RAD.d + 2, r: 2 }, 0, 0.2, P)}"/>`;
  for (const y of [RAD.y + 4, RAD.y + RAD.d - 7]) s += solid(k.slabOf({ x: RAD.x + 1.5, y, w: 3, d: 3, r: 0.6 }, 0, RAD_Z[0], P, 2), { tone: "lo" });
  // Columns from the back of the row to the front (the viewer is toward +y), so nearer ones cover farther ones.
  for (let y = RAD.y; y + 3 <= RAD.y + RAD.d + 0.01; y += 4) {
    s += solid(k.slabOf({ x: RAD.x, y, w: RAD.w, d: 3.2, r: 1.2 }, RAD_Z[0], RAD_Z[1] - RAD_Z[0], P, 3, 0.4), { tone: "mid", crease: "faint" });
  }
  // The valve and its pipe into the floor, on the near end.
  const vy = RAD.y + RAD.d + 3;
  s += solid(k.cylinder(RAD.x + 3, vy, 1.4, 0, 12, P, 16), { tone: "mid", crease: "none" });
  s += solid(k.cylinder(RAD.x + 3, vy, 2.6, 12, 4, P, 20, 0.3), { tone: "mid", crease: "lo" });
  s += solid(k.cylinder(RAD.x + 3, vy, 3.4, 16, 2.4, P, 24, 0.3), { tone: "mid", extra: line(k.knurl(RAD.x + 3, vy, 3.4, 16, 18.4, 20, P), "faint") });
  // The glow (shown live while heat arrives) and the rising warm air.
  const glow = k.slabOf({ x: RAD.x, y: RAD.y, w: RAD.w, d: RAD.d - 0.8, r: 1 }, RAD_Z[0], RAD_Z[1] - RAD_Z[0], P, 3).fill;
  return s + `<path id="th-glow" class="gw" d="${glow}" style="display:none"/><path id="th-waves" class="hw" d=""/>`;
}

// ---- The thermostat: a round dial on the back wall; dy is the distance out from the wall. y grows to the left on
// screen, so the dial's right is -y. ----
const onWall = (r, t, dy) => [T.x + dy, T.y - r * Math.cos(t), T.z + r * Math.sin(t)];
const ringOnWall = (r, dy, n = 48) => poly(Array.from({ length: n }, (_, i) => onWall(r, (i / n) * Math.PI * 2, dy)));
const LOW = 10;
const HIGH = 28;
const angleOf = (deg) => ((225 - ((deg - LOW) / (HIGH - LOW)) * 270) * Math.PI) / 180;
function thermostat() {
  let s = `<path class="kh0" d="${ringOnWall(13, 0.1)}"/>`;
  s += `<path class="k2" d="${ringOnWall(11.5, 0.3)}"/>${line(ringOnWall(11.5, 0.3), "lo")}`;
  // The body: a short round box standing out from the wall, its side as the hull of back and front rims.
  const rim = (dy) => Array.from({ length: 48 }, (_, i) => at(onWall(9.6, (i / 48) * Math.PI * 2, dy)));
  const hullPts = hull([...rim(0.6), ...rim(3.4)]);
  s += `<path class="k1" d="${k.pathOf(hullPts, true)}"/>`;
  s += `<path class="kt" d="${ringOnWall(9.6, 3.4)}"/>${line(ringOnWall(9.6, 3.4), "mid")}${line(k.pathOf(hullPts, true), "mid")}`;
  s += `<path class="kv" d="${ringOnWall(7.4, 3.5)}"/>`;
  // Ticks every degree from 10 to 28, longer every 2 degrees.
  let ticks = "";
  for (let deg = LOW; deg <= HIGH; deg++) {
    const a = angleOf(deg);
    const r0 = deg % 2 ? 6.2 : 5.4;
    ticks += poly([onWall(r0, a, 3.6), onWall(7, a, 3.6)], false);
  }
  s += `<path class="tk" d="${ticks}"/>`;
  return s + `<path id="th-needle" class="nd" d=""/><circle id="th-led" class="ld" r="1.4" cx="${at(onWall(3.4, -Math.PI / 2, 3.6))[0].toFixed(1)}" cy="${at(onWall(3.4, -Math.PI / 2, 3.6))[1].toFixed(1)}"/>` +
    dots([at(onWall(0, 0, 3.6))], 1.1, "kd");
}

// ---- The wire: from the thermostat down the wall and along the skirting board to the radiator ----
const WIRE = [
  [BX + 0.6, T.y, T.z - 11.5], [BX + 0.6, T.y, 7], [BX + 2.6, T.y, 6.4], [BX + 2.6, RAD.y - 2, 6.4], [RAD.x + 3, RAD.y - 2, 9],
];
function wire() {
  const d = k.pathOf(WIRE.map(at));
  const w = 1.0 * cam.k;
  return `<path class="pE" stroke-width="${(w + 1.2).toFixed(1)}" d="${d}"/><path class="pB" stroke-width="${w.toFixed(1)}" d="${d}"/><path id="th-msg" class="ms" stroke-width="${(w + 0.6).toFixed(1)}" d=""/>`;
}

// ---- An armchair on the rug ----
function chair() {
  const C = { x: 4, y: -54 };
  let s = `<path class="kh0" d="${k.haloOf({ x: C.x - 2, y: C.y - 2, w: 36, d: 40, r: 4 }, 0, 0.2, P)}"/>`;
  for (const [dx, dy] of [[2, 2], [2, 31], [29, 2], [29, 31]]) s += solid(k.slabOf({ x: C.x + dx, y: C.y + dy, w: 3, d: 3, r: 1 }, 0, 6, P, 2), { tone: "lo" });
  s += solid(k.slabOf({ x: C.x, y: C.y, w: 8, d: 36, r: 3 }, 6, 34, P, 4, 0.8), { tone: "mid" }); // back
  s += solid(k.slabOf({ x: C.x, y: C.y, w: 34, d: 6, r: 2.5 }, 6, 18, P, 4, 0.8), { tone: "mid" }); // far arm
  s += solid(k.slabOf({ x: C.x + 7, y: C.y + 5, w: 27, d: 26, r: 3 }, 6, 10, P, 4, 0.8), { tone: "mid" }); // seat
  s += solid(k.slabOf({ x: C.x + 8, y: C.y + 6, w: 25, d: 24, r: 4 }, 16, 3, P, 4, 1), { tone: "mid", crease: "faint" }); // cushion
  s += solid(k.slabOf({ x: C.x, y: C.y + 30, w: 34, d: 6, r: 2.5 }, 6, 18, P, 4, 0.8), { tone: "mid" }); // near arm
  return s;
}

function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out;
  };
  const lo = half(sorted);
  const up = half([...sorted].reverse());
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
}

// ---- Page ----
const p = "th";
const part = (id, name, inner) => partOf(p, id, name, inner);
const floorTop = k.planOutline(k.insetPlan({ x: BX, y: SY, w: FLOOR.x + FLOOR.w - BX, d: FLOOR.y + FLOOR.d - SY, r: 2 }, 0.5), 0.9, P, 2);

const back = [
  `<g class="ks">${floor()}</g>`,
  part("room", "Room temperature", `<path id="th-air" class="air" d="${floorTop}"/>`),
  `<g class="ks">${walls()}</g>`,
  part("window", "Window", windowPart()),
  part("heater", "Heater", radiator()),
  part("signal", "Signal wire", wire()),
  part("thermostat", "Thermostat", thermostat()),
  part("set-point", "Set point", `<path id="th-set-mark" class="sm" d=""/>`),
  `<g class="ks">${chair()}</g>`,
].join("\n");

const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));
// On a phone the view closes in on the back corner: window, radiator, thermostat and wire.
const narrow = (() => {
  const pts = [[BX, WIN.y1 + 8, WIN.z1 + 6], [BX, T.y - 40, T.z + 16], [BX, T.y - 40, 0], [BX, RAD.y + RAD.d + 8, 0], [10, RAD.y + RAD.d + 8, 0], [10, T.y - 16, 0]].map(at);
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
  T: [T.x, T.y, T.z],
  LOW,
  HIGH,
  WIRE,
  RAD: [RAD.x, RAD.y, RAD.w, RAD.d, RAD_Z[1]],
  WIN: [BX + 2.2, WIN.y0, WIN.y1, WIN.z0],
  NARROW: narrow,
  TAG: tags({
    thermostat: [[BX + 3, T.y - 10, T.z - 4], "r"],
    "set-point": [[BX + 3, T.y - 4, T.z + 9], "r"],
    signal: [[BX + 0.6, T.y + 1.5, 30], "l"],
    heater: [[RAD.x + 3, RAD.y + RAD.d + 2, RAD_Z[0] + 6], "l"],
    room: [[24, 30, 0], "c"],
    window: [[BX + 2, WIN.y1 - 2, WIN.z1 - 4], "l"],
  }),
};

const TRACE = `<div id="th-trace-box" style="margin:6px 0 0;font-size:13px;color:var(--muted)">
<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>Temperature, last 20 seconds</span><span id="th-vals" style="color:var(--text)"></span></div>
<svg id="th-trace" style="display:block;margin:4px 0 2px" aria-hidden="true"><rect id="th-tr-box" x="1" y="1" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1"/><line id="th-tr-set" stroke="var(--base-line)" stroke-width="1.5" stroke-dasharray="5 4"/><path id="th-tr-line" fill="none" stroke="var(--node-line)" stroke-width="2" d=""/></svg>
<span id="th-tr-cap"></span></div>
`;

writeScene({
  id: "thermostat",
  prefix: p,
  label: "The corner of a room on a cold day: a window, a radiator under it, and a round wall thermostat wired to the radiator",
  back,
  under: TRACE,
  parts: [["thermostat", "Thermostat"], ["set-point", "Set point"], ["signal", "Signal wire"], ["heater", "Heater"], ["room", "Room temperature"], ["window", "Window"]],
  sliders: [
    { id: "set", label: "Set point", min: 16, max: 24, value: 20 },
    { id: "delay", label: "Delay", min: 0, max: 4, value: 2 },
  ],
  buttons: [["play", "Play"]],
  consts,
  live: "thermostat-live.js",
  css: "thermostat-style.css",
});
