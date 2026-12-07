// Builds drawings/leaky-bucket.html: a metal pail on a tiled floor, filled by a wall tap and leaking through a hole
// near its foot onto a drain grate, drawn with the anatomy skill's kit (14b E2).
//
//   node plugins/analogy-engine/scripts/build_leaky_bucket.mjs
//
// The model and the result line are the 08e scene's (scripts/leaky-bucket-live.js); only the picture and the parts
// layer are new. Shared parts: scripts/scene-build.mjs, scene-kit.js, scene-style.css.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, z up) ----
const W = 600;
const H = 392;
const AZ = 25;
const EL = 40;
const FLOOR = { x: -62, y: -70, w: 132, d: 156, r: 4 };
const WALL = { x: -62, y: -70, w: 8, d: 156, r: 1 };
const WALL_H = 122;
const WX = WALL.x + WALL.w; // the wall's face
const B = { x: 2, y: 4 }; // bucket centre
const R0 = 24; // outer radius at the foot
const R1 = 33; // outer radius at the rim
const Z0 = 2.4; // the bucket stands on a foot ring
const Z1 = 64;
const T = 1.1; // wall thickness
const PIPE_Z = 112;
const SPOUT = { x: -4, y: B.y, z: 100 }; // the water leaves the tap here

const P = k.fitProjection(
  [...k.boxCorners(FLOOR, -8, 0), [WALL.x, WALL.y, WALL_H], [WALL.x, WALL.y + WALL.d, WALL_H], [SPOUT.x, SPOUT.y, PIPE_Z + 14]],
  W,
  H,
  { pad: 6, azimuth: AZ, elevation: EL },
);
const { cam, at, poly, circle, solid, line, dots, ellipseD, consts: baseConsts, frustum } = drawWith(P);
const [vx, vy] = k.towardViewer(P);
const AV = Math.atan2(vy, vx); // the plan angle that faces the viewer
const rOut = (z) => R0 + ((R1 - R0) * (z - Z0)) / (Z1 - Z0);

// ---- Floor and wall ----
function room() {
  let s = solid(k.slabOf(FLOOR, -8, 8, P, 4, 0.8), { tone: "mid", crease: "faint" });
  let tiles = "";
  for (let x = FLOOR.x + 30; x < FLOOR.x + FLOOR.w - 4; x += 30) tiles += k.lineOnTop([x, FLOOR.y + 2], [x, FLOOR.y + FLOOR.d - 2], 0, P);
  for (let y = FLOOR.y + 30; y < FLOOR.y + FLOOR.d - 4; y += 30) tiles += k.lineOnTop([FLOOR.x + WALL.w + 1, y], [FLOOR.x + FLOOR.w - 2, y], 0, P);
  s += line(tiles, "faint");
  // The wall, tiled in a running bond on the face that looks into the room.
  let grout = "";
  for (let z = 16; z < WALL_H; z += 16) grout += k.segment([WX, WALL.y + 1, z], [WX, WALL.y + WALL.d - 1, z], P);
  for (let row = 0; row * 16 < WALL_H; row++) {
    const z0 = row * 16;
    const z1 = Math.min(WALL_H, z0 + 16);
    for (let y = WALL.y + (row % 2 ? 16 : 32); y < WALL.y + WALL.d - 4; y += 32) grout += k.segment([WX, y, z0], [WX, y, z1], P);
  }
  s += solid(k.slabOf(WALL, 0, WALL_H, P, 2, 0.6), { tone: "mid", extra: line(grout, "faint") });
  // A skirting board along the foot of the wall.
  s += solid(k.slabOf({ x: WX, y: WALL.y + 1, w: 2, d: WALL.d - 2, r: 0.4 }, 0, 7, P, 2), { tone: "lo" });
  return s;
}

// ---- The tap: a wall plate, a pipe out to above the pail, a wheel valve, a spout bending down ----
const tube = (pts, r) => {
  const d = k.pathOf(pts.map(at));
  const w = 2 * r * cam.k;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  return `<path class="pE" stroke-width="${f1(w + 1.6)}" d="${d}"/><path class="pB" stroke-width="${f1(w)}" d="${d}"/>` +
    `<path class="pS" stroke-width="${f1(w * 0.28)}" transform="translate(${f1(-w * 0.12)} ${f1(-w * 0.2)})" d="${d}"/>`;
};
function tap() {
  // Wall plate (escutcheon): a short round boss on the tiles.
  const plate = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    plate.push([WX + 0.4, B.y + 9 * Math.cos(a), PIPE_Z + 9 * Math.sin(a)]);
  }
  let s = `<path class="k2" d="${poly(plate)}"/>${line(poly(plate), "mid")}`;
  const boss = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    boss.push([WX + 3, B.y + 5 * Math.cos(a), PIPE_Z + 5 * Math.sin(a)]);
  }
  s += `<path class="k1" d="${poly(boss)}"/>${line(poly(boss), "lo")}`;
  // The pipe: out from the wall, then a smooth bend down to the spout.
  const pts = [];
  for (let x = WX + 3; x <= SPOUT.x - 10; x += 4) pts.push([x, B.y, PIPE_Z]);
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * (Math.PI / 2);
    pts.push([SPOUT.x - 10 + 10 * Math.sin(a), B.y, PIPE_Z - 10 + 10 * Math.cos(a)]);
  }
  pts.push([SPOUT.x, B.y, SPOUT.z + 4]);
  s += tube(pts, 3.2);
  // Two nuts on the pipe and a knurled collar at the spout's mouth.
  for (const x of [WX + 8, -22]) s += solid(k.slabOf({ x, y: B.y - 4.6, w: 4, d: 9.2, r: 1.2 }, PIPE_Z - 4.6, 9.2, P, 2, 0.3), { tone: "mid" });
  s += solid(k.cylinder(SPOUT.x, SPOUT.y, 4.4, SPOUT.z, 5, P, 28, 0.4), { tone: "mid", crease: "lo", extra: line(k.knurl(SPOUT.x, SPOUT.y, 4.4, SPOUT.z, SPOUT.z + 5, 22, P), "faint") });
  s += `<path class="kv" d="${ellipseD(SPOUT.x, SPOUT.y, 2.4, SPOUT.z, 20)}"/>`;
  // The wheel valve: a stem up from the pipe, a hub, a rim and four spokes.
  const VX = -34;
  s += solid(k.cylinder(VX, B.y, 4.2, PIPE_Z, 6, P, 24, 0.3), { tone: "mid", crease: "lo" });
  s += solid(k.cylinder(VX, B.y, 1.8, PIPE_Z + 6, 5, P, 16), { tone: "mid", crease: "none" });
  const wheel = k.extrude(k.circleRing(VX, B.y, 10, 48), PIPE_Z + 11, 1.8, P);
  s += `<path class="kf" d="${wheel.fill}"/>`;
  wheel.shades.forEach((d, i) => d && (s += `<path class="k${i}" d="${d}"/>`));
  const rimTop = poly(circle(VX, B.y, 10, PIPE_Z + 12.8, 48)) + poly(circle(VX, B.y, 8, PIPE_Z + 12.8, 48).reverse());
  s += `<path class="kt" fill-rule="evenodd" d="${rimTop}"/>`;
  s += line(k.ring(VX, B.y, 8, PIPE_Z + 12.8, P, 48), "lo") + line(wheel.outline, "mid");
  let spokes = "";
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    spokes += k.lineOnTop([VX + 2 * Math.cos(a), B.y + 2 * Math.sin(a)], [VX + 8 * Math.cos(a), B.y + 8 * Math.sin(a)], PIPE_Z + 12.8, P);
  }
  s += `<path class="pE" stroke-width="${(2.4 * cam.k).toFixed(1)}" d="${spokes}"/><path class="pB" stroke-width="${(1.6 * cam.k).toFixed(1)}" d="${spokes}"/>`;
  s += solid(k.cylinder(VX, B.y, 2.6, PIPE_Z + 12.8, 2, P, 20, 0.3), { tone: "mid" });
  return s;
}

// ---- The drain grate in the floor, where the leak lands ----
const HOLE_A = AV + 0.85; // the leak sits round toward the lit side, so its jet falls across the view in an arc
const HOLE_Z = 12;
const hole = { x: B.x + rOut(HOLE_Z) * Math.cos(HOLE_A), y: B.y + rOut(HOLE_Z) * Math.sin(HOLE_A) };
const GR = { x: hole.x + 27 * Math.cos(HOLE_A), y: hole.y + 27 * Math.sin(HOLE_A) };
function drain() {
  const g = { x: GR.x - 15, y: GR.y - 15, w: 30, d: 30, r: 3 };
  let s = `<path class="k3" d="${k.planOutline(k.insetPlan(g, -2.4), 0.05, P, 4)}"/>`;
  s += solid(k.slabOf(g, 0, 1, P, 4, 0.3), { tone: "mid", crease: "faint" });
  // Slots: dark bars across the plate, each with a light lower lip.
  for (let y = g.y + 5; y <= g.y + g.d - 5; y += 4) {
    const slot = k.onTop([[g.x + 5, y - 0.9], [g.x + g.w - 5, y - 0.9], [g.x + g.w - 5, y + 0.9], [g.x + 5, y + 0.9]], 1, P, true);
    s += `<path class="kv" d="${slot}"/>`;
  }
  s += dots([at([g.x + 2.4, g.y + 2.4, 1]), at([g.x + g.w - 2.4, g.y + g.d - 2.4, 1]), at([g.x + 2.4, g.y + g.d - 2.4, 1]), at([g.x + g.w - 2.4, g.y + 2.4, 1])], 0.8);
  return s;
}

// ---- The pail: foot ring, tapered body with two pressed hoops, rolled rim, inside ----
function bucket() {
  let s = `<path class="kh0" d="${ellipseD(B.x + 3, B.y + 3, R0 + 6, 0, 48)}"/>`;
  s += solid(k.cylinder(B.x, B.y, R0 - 1.2, 0, Z0, P, 48, 0.3), { tone: "mid", crease: "lo" });
  const body = frustum(B.x, B.y, R0, Z0, R1, Z1 - 3, 64);
  let hoops = "";
  for (const z of [14, 17, 46, 49]) hoops += k.sideArc(B.x, B.y, rOut(z), z, P, 40);
  let seam = "";
  // A folded side seam, running up the body on the shaded side.
  const sa = AV - 1.05;
  seam += k.segment([B.x + R0 * Math.cos(sa), B.y + R0 * Math.sin(sa), Z0 + 1], [B.x + (R1 - 0.3) * Math.cos(sa), B.y + (R1 - 0.3) * Math.sin(sa), Z1 - 3.5], P);
  s += solid(body, { tone: "mid", crease: "none", extra: line(hoops, "lo") + line(seam, "faint") });
  // The rolled rim: a short flared band, its top a flat ring round the opening.
  const band = frustum(B.x, B.y, R1, Z1 - 3, R1 + 1.4, Z1, 64);
  s += `<path class="kf" d="${band.fill}"/>`;
  band.shades.forEach((d, i) => d && (s += `<path class="k${i}" d="${d}"/>`));
  const rimTop = poly(circle(B.x, B.y, R1 + 1.4, Z1, 96)) + poly(circle(B.x, B.y, R1 - T, Z1, 96).reverse());
  s += `<path id="lb-rim" class="kt" fill-rule="evenodd" d="${rimTop}"/>`;
  s += line(band.outline, "mid") + `<path id="lb-rimline" class="km" d="${k.ring(B.x, B.y, R1 - T, Z1, P, 96)}"/>`;
  // The handle's ears: small riveted plates on each side, just under the rim.
  for (const sgn of [1, -1]) {
    const a = AV + (sgn * Math.PI) / 2;
    const ex = B.x + (R1 - 0.2) * Math.cos(a);
    const ey = B.y + (R1 - 0.2) * Math.sin(a);
    s += dots([at([ex, ey, Z1 - 7])], 1.6, "kd");
  }
  // Inside, seen through the opening: the far wall in four tones, the floor, the near rim's thickness.
  s += `<g clip-path="url(#lb-clip)">${inside()}</g>`;
  return s;
}
function inside() {
  const n = 64;
  const rIn = (z) => rOut(z) - T;
  const lx = -cam.sinA;
  const ly = cam.cosA;
  const buckets = [[], [], [], []];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2;
    const a1 = ((i + 1) / n) * Math.PI * 2;
    const am = (a0 + a1) / 2;
    const nx = -Math.cos(am);
    const ny = -Math.sin(am);
    if (nx * vx + ny * vy <= 0) continue;
    const lit = (nx * lx + ny * ly + 1) / 2;
    const b = Math.min(3, Math.max(0, Math.floor(lit * 4)));
    buckets[b].push(poly([
      [B.x + rIn(Z1) * Math.cos(a0), B.y + rIn(Z1) * Math.sin(a0), Z1],
      [B.x + rIn(Z1) * Math.cos(a1), B.y + rIn(Z1) * Math.sin(a1), Z1],
      [B.x + rIn(Z0 + 1) * Math.cos(a1), B.y + rIn(Z0 + 1) * Math.sin(a1), Z0 + 1],
      [B.x + rIn(Z0 + 1) * Math.cos(a0), B.y + rIn(Z0 + 1) * Math.sin(a0), Z0 + 1],
    ]));
  }
  let s = `<path class="kf" d="${ellipseD(B.x, B.y, rIn(Z1), Z1, 96)}"/>`;
  buckets.forEach((list, i) => list.length && (s += `<path class="w${i}" d="${list.join("")}"/>`));
  // The pressed hoops show inside as faint rings on the far wall.
  for (const z of [15.5, 47.5]) s += `<path class="kx" d="${ellipseD(B.x, B.y, rIn(z), z, 64)}"/>`;
  s += `<path class="w3" d="${ellipseD(B.x, B.y, rIn(Z0 + 1), Z0 + 1, 64)}"/>`;
  s += `<path class="kx" d="${ellipseD(B.x, B.y, rIn(Z0 + 1) - 4, Z0 + 1, 48)}"/>`;
  return s;
}

// The wire handle (bail), lying back over the far rim, with a wooden grip at its top.
const BAIL = (() => {
  const c = [B.x, B.y, Z1 - 7];
  const u = [Math.cos(AV + Math.PI / 2), Math.sin(AV + Math.PI / 2), 0];
  const tilt = (62 * Math.PI) / 180;
  const up = [-Math.cos(AV) * Math.sin(tilt), -Math.sin(AV) * Math.sin(tilt), Math.cos(tilt)];
  const R = R1 + 0.6;
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI;
    pts.push([c[0] + u[0] * R * Math.cos(t) + up[0] * R * Math.sin(t), c[1] + u[1] * R * Math.cos(t) + up[1] * R * Math.sin(t), c[2] + up[2] * R * Math.sin(t)]);
  }
  return pts;
})();
function handle() {
  const d = k.pathOf(BAIL.map(at));
  const grip = k.pathOf(BAIL.slice(14, 27).map(at));
  const w = 1.1 * cam.k;
  return `<path class="pE" stroke-width="${(w + 1.4).toFixed(1)}" d="${d}"/><path class="pB" stroke-width="${w.toFixed(1)}" d="${d}"/>` +
    `<path class="pE" stroke-width="${(4.6 * cam.k + 1.4).toFixed(1)}" d="${grip}"/><path class="gB" stroke-width="${(4.6 * cam.k).toFixed(1)}" d="${grip}"/>` +
    `<path class="pS" stroke-width="${(1.2 * cam.k).toFixed(1)}" transform="translate(0 ${(-1.2 * cam.k).toFixed(1)})" d="${grip}"/>`;
}

// ---- Page ----
const p = "lb";
const part = (id, name, inner) => partOf(p, id, name, inner);
const opening = ellipseD(B.x, B.y, R1 - T, Z1, 96);
const rimY = at([B.x, B.y, Z1])[1];
// The falling water shows above the rim and inside the opening; below the near rim it is behind the pail.
const streamClip = `${opening}M0 0L${W} 0L${W} ${rimY.toFixed(1)}L0 ${rimY.toFixed(1)}Z`;

const back = [
  `<g class="ks">${room()}</g>`,
  part("tap", "Tap", tap()),
  part("drain", "Drain", drain() + `<path id="lb-puddle" class="wa" d=""/>`),
  part("bucket", "Bucket", bucket()),
  part("water", "Water level", `<g clip-path="url(#lb-clip)"><path id="lb-water" class="wa" d=""/><path id="lb-ripple" class="sp" d=""/></g>`),
  `<g id="lb-handle" data-of="bucket">${handle()}</g>`,
  part("inflow", "Water coming in", `<g clip-path="url(#lb-sclip)"><path id="lb-stream" class="st" d=""/><path id="lb-stream2" class="st2" d=""/></g>`),
  part("leak", "Leak", `<path id="lb-hole" class="kv" d=""/><path id="lb-jet" class="st" d=""/><path id="lb-jet2" class="st2" d=""/><path id="lb-splash" class="sp" d=""/>`),
  `<g id="lb-spill"><path id="lb-spill1" class="st" d=""/><path id="lb-spill2" class="st2" d=""/></g>`,
].join("\n");

// On a phone the view closes in on the pail, the tap and the grate, so the parts stay big.
const narrow = (() => {
  const pts = [
    ...circle(B.x, B.y, R1 + 2, Z1, 48),
    ...circle(B.x, B.y, R0 + 6, 0, 48),
    [GR.x + 18, GR.y + 18, 0], [GR.x + 18, GR.y - 18, 0], [GR.x - 18, GR.y + 18, 0],
    [-34, B.y - 12, PIPE_Z + 16], [-34, B.y + 12, PIPE_Z + 16], ...BAIL,
  ].map(at);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 10;
  const y = Math.max(0, Math.min(...ys) - pad);
  const h = Math.min(H, Math.max(...ys) + pad) - y;
  // No taller than 1.1 times its width, or the controls drop far down a phone screen: widen round the centre.
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const w = Math.min(W, Math.max(Math.max(...xs) - Math.min(...xs) + pad * 2, h / 1.1));
  const x = Math.max(0, Math.min(W - w, cx - w / 2));
  return [x, y, w, h].map((v) => +v.toFixed(1));
})();

// Where each part's tag sits on the picture: a point in drawing units and the side the tag goes on.
const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));

const consts = {
  ...baseConsts(W, H),
  BX: B.x,
  BY: B.y,
  R0,
  R1,
  Z0,
  Z1,
  T,
  AV: +AV.toFixed(4),
  SP: [SPOUT.x, SPOUT.y, SPOUT.z],
  HOLE: [+hole.x.toFixed(2), +hole.y.toFixed(2), HOLE_Z, +HOLE_A.toFixed(4)],
  GR: [+GR.x.toFixed(2), +GR.y.toFixed(2)],
  NARROW: narrow,
  TAG: tags({
    tap: [[-34, B.y, PIPE_Z + 14], "r"],
    inflow: [[SPOUT.x, SPOUT.y, SPOUT.z - 12], "l"],
    bucket: [[B.x + rOut(32) * Math.cos(AV - 1.45), B.y + rOut(32) * Math.sin(AV - 1.45), 32], "r"],
    water: [[B.x, B.y, Z0 + 0.6 * (Z1 - Z0)], "c"],
    leak: [[hole.x, hole.y, HOLE_Z], "l"],
    drain: [[GR.x, GR.y, 1], "b"],
  }),
};

const TRACE = `<div id="lb-trace-box" style="margin:6px 0 0;font-size:13px;color:var(--muted)">
<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>Level over the last 20 seconds</span><span id="lb-vals" style="color:var(--text)"></span></div>
<svg id="lb-trace" style="display:block;margin:4px 0 2px" aria-hidden="true"><rect id="lb-tr-box" x="1" y="1" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1"/><line id="lb-tr-steady" stroke="var(--base-line)" stroke-width="1.5" stroke-dasharray="5 4"/><path id="lb-tr-line" fill="none" stroke="var(--node-line)" stroke-width="2" d=""/></svg>
<span id="lb-tr-cap"></span></div>
`;

writeScene({
  id: "leaky-bucket",
  prefix: p,
  label: "A metal bucket filled by a wall tap and leaking through a hole near its foot onto a drain grate",
  defs: `<clipPath id="lb-clip"><path d="${opening}"/></clipPath><clipPath id="lb-sclip"><path d="${streamClip}"/></clipPath>`,
  back,
  under: TRACE,
  parts: [["tap", "Tap"], ["inflow", "Water coming in"], ["bucket", "Bucket"], ["water", "Water level"], ["leak", "Leak"], ["drain", "Drain"]],
  sliders: [
    { id: "in", label: "Water in", min: 0, max: 10, value: 6 },
    { id: "leak", label: "Leak size", min: 1, max: 10, value: 4 },
  ],
  buttons: [["play", "Play"]],
  consts,
  live: "leaky-bucket-live.js",
  css: "leaky-bucket-style.css",
});
