// Builds drawings/sink.html: a kitchen sink seen from above at an angle, drawn with the anatomy skill's kit.
//
//   node plugins/analogy-engine/scripts/build_sink.mjs
//
// The kit (MIT, the `anatomy` skill) is read at build time only, from ANATOMY_KIT or
// ~/.claude/skills/anatomy/kit/iso-kit.mjs. It computes the projected paths; the page carries only those paths.
// Every fill and stroke is a card colour (var(--text), var(--card), var(--node) and so on): the studio's tests refuse
// any other colour. The live script is scripts/sink-live.js; the black hole shader inside it comes from
// github.com/kartikkabadi/blackhole (MIT, licence in drawings/licences/sink-blackhole-MIT.txt).

import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const kitPath = process.env.ANATOMY_KIT ?? path.join(homedir(), ".claude", "skills", "anatomy", "kit", "iso-kit.mjs");
const k = await import(pathToFileURL(kitPath).href);

// ---- World (units of about 3 mm; x toward the viewer, y across, z up) ----
const W = 600;
const H = 392;
const AZ = 25;
const EL = 40;
const COUNTER = { x: -95, y: -140, w: 190, d: 280, r: 5 };
const C_Z = -16; // counter underside
const SPLASH = { x: -95, y: -140, w: 9, d: 280, r: 1 };
const SPLASH_H = 74;
const BOWL = { cx: 14, cy: 0 };
const RIM = 64; // opening radius at the flange top
const FLANGE = 71;
const FL_H = 1.6;
const FLOOR_R = 52;
const DEPTH = 46; // floor at z = -DEPTH
const LIP = 16; // drain flange (the drain lip)
const HOLE = 10;
const TAP = { x: -73, y: 4 };

const P = k.fitProjection(
  [...k.boxCorners(COUNTER, C_Z - 26, 0), [SPLASH.x, SPLASH.y, SPLASH_H], [SPLASH.x, SPLASH.y + SPLASH.d, SPLASH_H], [TAP.x, TAP.y, 96]],
  W,
  H,
  { pad: 6, azimuth: AZ, elevation: EL },
);
const cam = k.cameraOf(P);
const at = (p) => k.iso(p, P);
const f1 = (v) => (Math.round(v * 10) / 10).toString();
const poly = (pts, closed = true) => k.pathOf(pts.map(at), closed);
const circle = (cx, cy, r, z, n = 72) => k.circleRing(cx, cy, r, n).map(([x, y]) => [x, y, z]);

// ---- Emitters: kit paths, card-colour classes (k0..k3 side shades, kt top, kf paper; kh/km/kl/kx lines) ----
const SHADE = ["k0", "k1", "k2", "k3"];
const LINE = { hi: "kh", mid: "km", lo: "kl", faint: "kx" };
function solid(paths, { tone = "mid", crease = "faint", top = "kt", extra = "" } = {}) {
  let s = `<path class="kf" d="${paths.fill}"/>`;
  paths.shades.forEach((d, i) => d && (s += `<path class="${SHADE[i]}" d="${d}"/>`));
  s += `<path class="${top}" d="${paths.top}"/>`;
  if (paths.crease) s += `<path class="${LINE[crease]}" d="${paths.crease}"/>`;
  if (paths.bevel) s += `<path class="${LINE[crease]}" d="${paths.bevel}"/>`;
  s += extra;
  return s + `<path class="${LINE[tone]}" d="${paths.outline}"/>`;
}
const line = (d, tone = "lo") => (d ? `<path class="${LINE[tone]}" d="${d}"/>` : "");
const dots = (pts, r = 0.9, cls = "kd") => `<g class="${cls}">${pts.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`).join("")}</g>`;
const ellipseD = (cx, cy, r, z, n = 56) => poly(circle(cx, cy, r, z, n));
const byDepth = (pts) => [...pts].sort((a, b) => k.depthOf([a[0], a[1], 0], P) - k.depthOf([b[0], b[1], 0], P));

// ---- Counter (stone slab on a cabinet), backsplash with tiles ----
function counter() {
  let s = `<path class="kh0" d="${k.haloOf(k.insetPlan(COUNTER, -4), C_Z - 3, 2, P)}"/>`;
  // Cabinet face under the slab: two doors with pulls, only the strip that shows under the counter's front edge.
  const cab = { x: COUNTER.x + 6, y: COUNTER.y + 4, w: COUNTER.w - 10, d: COUNTER.d - 8, r: 1 };
  const cabP = k.slabOf(cab, C_Z - 24, 24, P, 2);
  const doorSeams = [-46, 46].map((y) => k.segment([cab.x + cab.w, y, C_Z - 24], [cab.x + cab.w, y, C_Z], P)).join("");
  const toe = k.sideSeam(cab, C_Z - 18, P, 2);
  s += solid(cabP, { tone: "lo", top: "kf", extra: line(doorSeams, "faint") + line(toe, "faint") });
  for (const y of [-54, 40]) s += solid(k.slabOf({ x: cab.x + cab.w, y, w: 2.4, d: 14, r: 1 }, C_Z - 8, 2.4, P, 3), { tone: "lo" });
  // The slab itself, with a bevelled top edge and a faint seam where two stone pieces join.
  const slab = k.slabOf(COUNTER, C_Z, -C_Z, P, 6, 1.4);
  const seam = k.segment([COUNTER.x + COUNTER.w, 96, C_Z], [COUNTER.x + COUNTER.w, 96, 0], P) +
    k.lineOnTop([COUNTER.x + 9, 96], [COUNTER.x + COUNTER.w, 96], 0, P);
  s += solid(slab, { tone: "mid", crease: "faint", extra: line(seam, "faint") + line(k.sideSeam(COUNTER, C_Z + 4, P, 6), "faint") });
  return s;
}

function splash() {
  const p = k.slabOf(SPLASH, 0, SPLASH_H, P, 2, 0.6);
  // Tiles on the face that looks into the room (x = SPLASH.x + w): grout lines run edge to edge.
  const fx = SPLASH.x + SPLASH.w;
  let grout = "";
  for (let z = 15; z < SPLASH_H; z += 15) grout += k.segment([fx, SPLASH.y + 1, z], [fx, SPLASH.y + SPLASH.d - 1, z], P);
  for (let row = 0; row * 15 < SPLASH_H; row++) {
    const z0 = row * 15;
    const z1 = Math.min(SPLASH_H, z0 + 15);
    for (let y = SPLASH.y + (row % 2 ? 15 : 30); y < SPLASH.y + SPLASH.d - 4; y += 30) grout += k.segment([fx, y, z0], [fx, y, z1], P);
  }
  // A power outlet plate with two screws and two slots, on the tiles to the right.
  const op = (y, z) => [fx + 0.6, y, z];
  const plate = k.pathOf([op(86, 30), op(106, 30), op(106, 52), op(86, 52)].map(at), true);
  const slots = [[93, 38], [99, 38]].map(([y, z]) => k.pathOf([op(y, z), op(y, z + 6)].map(at))).join("");
  const sc = [op(96, 33.5), op(96, 48.5)].map(at);
  return solid(p, { tone: "mid", extra: line(grout, "faint") }) +
    `<path class="k3" d="${plate}"/>${line(plate, "lo")}${line(slots, "mid")}${dots(sc, 0.9)}`;
}

// ---- The bowl: flange, far inner wall in four tones, floor, overflow slot ----
const [vx, vy] = k.towardViewer(P);
const [lx, ly] = [-cam.sinA, cam.cosA];
const ZR = FL_H; // the opening sits on the flange top
function bowlInside() {
  const n = 60;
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
    const q = [
      [BOWL.cx + RIM * Math.cos(a0), BOWL.cy + RIM * Math.sin(a0), ZR],
      [BOWL.cx + RIM * Math.cos(a1), BOWL.cy + RIM * Math.sin(a1), ZR],
      [BOWL.cx + FLOOR_R * Math.cos(a1), BOWL.cy + FLOOR_R * Math.sin(a1), -DEPTH],
      [BOWL.cx + FLOOR_R * Math.cos(a0), BOWL.cy + FLOOR_R * Math.sin(a0), -DEPTH],
    ];
    buckets[b].push(poly(q));
  }
  const open = ellipseD(BOWL.cx, BOWL.cy, RIM, ZR, 96);
  let s = `<path class="kf" d="${open}"/>`;
  // Steel reads darker inside a bowl: the wall tones sit a step below the counter's.
  buckets.forEach((list, i) => list.length && (s += `<path class="w${i}" d="${list.join("")}"/>`));
  // Brushed-steel grain: faint vertical lines on the far wall that fade toward the sides.
  const facing = Math.atan2(-vy, -vx);
  const grain = [];
  for (let j = -9; j <= 9; j++) {
    const a = facing + j * 0.13;
    grain.push([poly([[BOWL.cx + RIM * Math.cos(a), BOWL.cy + RIM * Math.sin(a), ZR - 2], [BOWL.cx + FLOOR_R * Math.cos(a), BOWL.cy + FLOOR_R * Math.sin(a), -DEPTH + 2]], false), 1 - Math.abs(j) / 10]);
  }
  s += grain.map(([d, a]) => `<path class="kx" stroke-opacity="${a.toFixed(2)}" d="${d}"/>`).join("");
  // Overflow slot near the rim on the far wall: a closed outline, and its dark inside.
  const slot = [];
  for (let t = -1; t <= 1.0001; t += 0.25) slot.push([facing + t * 0.1, -8]);
  for (let t = 1; t >= -1.0001; t -= 0.25) slot.push([facing + t * 0.1, -4]);
  const slotPts = slot.map(([a, z]) => {
    const r = RIM + (FLOOR_R - RIM) * ((ZR - z) / (ZR + DEPTH));
    return [BOWL.cx + (r - 0.2) * Math.cos(a), BOWL.cy + (r - 0.2) * Math.sin(a), z];
  });
  s += `<path class="kv" d="${poly(slotPts)}"/>${line(poly(slotPts), "lo")}`;
  // Floor: a shallow dish, its tone rings fade toward the drain.
  s += `<path class="w3" d="${ellipseD(BOWL.cx, BOWL.cy, FLOOR_R, -DEPTH)}"/>`;
  for (const [r, a] of [[44, 0.5], [34, 0.35], [25, 0.2]]) s += `<path class="kx" stroke-opacity="${a}" d="${ellipseD(BOWL.cx, BOWL.cy, r, -DEPTH)}"/>`;
  return s;
}

function drain() {
  const { cx, cy } = BOWL;
  const z = -DEPTH;
  const flange = k.cylinder(cx, cy, LIP, z, 1.4, P, 32, 0.5);
  let s = solid(flange, { tone: "mid", crease: "lo" });
  s += line(k.ring(cx, cy, LIP - 3, z + 1.4, P, 32), "lo");
  // The hole: a dark well with a basket strainer (cross bars and a ring of holes) sitting inside it.
  s += `<path class="kv" d="${ellipseD(cx, cy, HOLE, z + 1.4)}"/>`;
  const wall = [];
  for (let i = 0; i <= 36; i++) {
    const a = Math.atan2(-vy, -vx) - Math.PI / 2 + (i / 36) * Math.PI;
    wall.push([cx + HOLE * Math.cos(a), cy + HOLE * Math.sin(a), z + 1.4]);
  }
  for (let i = 36; i >= 0; i--) {
    const a = Math.atan2(-vy, -vx) - Math.PI / 2 + (i / 36) * Math.PI;
    wall.push([cx + HOLE * Math.cos(a), cy + HOLE * Math.sin(a), z - 5]);
  }
  s += `<path class="w0" d="${poly(wall)}"/>`;
  const bars = [0, Math.PI / 2].map((a) => k.lineOnTop([cx + (HOLE - 0.6) * Math.cos(a), cy + (HOLE - 0.6) * Math.sin(a)], [cx - (HOLE - 0.6) * Math.cos(a), cy - (HOLE - 0.6) * Math.sin(a)], z - 1, P)).join("");
  s += line(bars, "mid");
  s += solid(k.cylinder(cx, cy, 2.6, z - 1, 1.6, P, 24), { tone: "mid" });
  const holes = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    holes.push(at([cx + (LIP - 1.6) * Math.cos(a), cy + (LIP - 1.6) * Math.sin(a), z + 1.4]));
  }
  s += dots(holes, 0.7, "kdv");
  s += line(k.ring(cx, cy, HOLE, z + 1.4, P, 32), "mid");
  return s;
}

function flange() {
  const ringPts = (r, z, n = 120) => circle(BOWL.cx, BOWL.cy, r, z, n);
  const outer = k.extrude(k.circleRing(BOWL.cx, BOWL.cy, FLANGE, 80), 0, FL_H, P, { bevel: 0.6 });
  // A flat ring: the top face is the outer disc minus the opening (evenodd).
  const topD = poly(ringPts(FLANGE, FL_H)) + poly(ringPts(RIM, FL_H).reverse());
  let s = `<path class="kf" d="${outer.fill}"/>`;
  outer.shades.forEach((d, i) => d && (s += `<path class="${SHADE[i]}" d="${d}"/>`));
  s += `<path class="kt" fill-rule="evenodd" d="${topD}"/>`;
  s += line(k.ring(BOWL.cx, BOWL.cy, FLANGE - 2.4, FL_H, P, 80), "faint");
  s += line(outer.outline, "mid") + line(k.ring(BOWL.cx, BOWL.cy, RIM, FL_H, P, 80), "mid");
  // Clips that hold the sink: four screw heads on the flange.
  const screws = [0.6, 2.2, 3.8, 5.4].map((a) => at([BOWL.cx + (FLANGE - 3.6) * Math.cos(a), BOWL.cy + (FLANGE - 3.6) * Math.sin(a), FL_H]));
  return s + dots(screws, 0.9);
}

// ---- Tap (gooseneck mixer), lever, soap pump, stopper on a ball chain ----
function tapBack() {
  const { x, y } = TAP;
  let s = solid(k.cylinder(x, y, 12, 0, 2, P, 32, 0.6), { tone: "mid", crease: "lo" });
  s += solid(k.cylinder(x, y, 8.5, 2, 5, P, 32, 0.5), { tone: "mid", crease: "lo", extra: line(k.knurl(x, y, 8.5, 2, 7, 40, P), "faint") });
  s += solid(k.cylinder(x, y, 6, 7, 61, P, 28), { tone: "mid", crease: "none", extra: line(k.sideArc(x, y, 6, 40, P), "faint") + line(k.sideArc(x, y, 6, 52, P), "faint") });
  // Lever: a hub on the column side and an arm that points back, with a knurled grip.
  s += solid(k.cylinder(x, y + 8, 4.4, 44, 8, P, 28), { tone: "mid", crease: "lo" });
  s += solid(k.slabOf({ x: x - 22, y: y + 6, w: 22, d: 4.4, r: 1.6 }, 50, 3.2, P, 3, 0.4), { tone: "mid" });
  s += solid(k.cylinder(x - 22, y + 8.2, 3, 48.6, 6, P, 24), { tone: "mid", extra: line(k.knurl(x - 22, y + 8.2, 3, 48.6, 54.6, 22, P), "faint") });
  s += solid(k.cylinder(x, y, 7.2, 64, 6, P, 28, 0.5), { tone: "mid", crease: "lo" });
  return s;
}

// The spout: a tube from the column top over to above the bowl, as a stroked path (outline, body, shine).
const SPOUT = (() => {
  const pts = [];
  const { x, y } = TAP;
  const top = 70;
  for (let i = 0; i <= 10; i++) pts.push([x, y, top + i * 1.4]);
  const cx = x + 18;
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    pts.push([cx + 18 * Math.cos(a), y, top + 14 + 14 * Math.sin(a)]);
  }
  const ex = cx + 18;
  for (let i = 1; i <= 8; i++) pts.push([ex + i * 1.6, y, top + 14 - i * 1.6]);
  return pts;
})();
const AERATOR = SPOUT[SPOUT.length - 1];
function spout() {
  const d = k.pathOf(SPOUT.map(at));
  const w = 2 * 4.2 * cam.k;
  let s = `<path class="pE" stroke-width="${f1(w + 1.6)}" d="${d}"/><path class="pB" stroke-width="${f1(w)}" d="${d}"/>`;
  s += `<path class="pS" stroke-width="${f1(w * 0.28)}" transform="translate(${f1(-w * 0.18)} ${f1(-w * 0.18)})" d="${d}"/>`;
  // Aerator: a short collar pointing down at the tip, its knurl and its dark mouth.
  const [ax, ay, az] = AERATOR;
  s += solid(k.cylinder(ax + 1, ay, 4.8, az - 7, 6, P, 32, 0.4), { tone: "mid", crease: "lo", extra: line(k.knurl(ax + 1, ay, 4.8, az - 7, az - 1, 26, P), "faint") });
  s += line(k.sideArc(ax + 1, ay, 4.8, az - 7, P), "lo");
  return s;
}

function soap() {
  const x = -73;
  const y = 66;
  let s = solid(k.cylinder(x, y, 9, 0, 2.4, P, 28, 0.5), { tone: "mid", crease: "lo" });
  s += solid(k.cylinder(x, y, 2.6, 2.4, 16, P, 20), { tone: "mid", crease: "none" });
  s += solid(k.slabOf({ x: x - 6, y: y - 5, w: 26, d: 10, r: 4 }, 18.4, 6, P, 4, 0.6), { tone: "mid" });
  s += solid(k.cylinder(x + 18, y, 2, 15.4, 3, P, 16), { tone: "mid" });
  return s;
}

function stopper() {
  // A rubber plug on the counter, tied to the tap's base by a ball chain lying on the stone.
  const sx = 58;
  const sy = -108;
  let s = `<path class="kh0" d="${ellipseD(sx + 1, sy + 1, 13, 0, 40)}"/>`;
  s += solid(k.cylinder(sx, sy, 12, 0, 3, P, 32, 0.5), { tone: "lo", crease: "faint" });
  s += solid(k.cylinder(sx, sy, 8, 3, 3.4, P, 28, 0.5), { tone: "lo" });
  s += solid(k.cylinder(sx, sy, 3, 6.4, 3.2, P, 20), { tone: "mid" });
  const beads = [];
  const from = [TAP.x + 8, TAP.y - 8];
  const to = [sx - 2, sy + 3];
  const via = [-40, -96];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    const u = 1 - t;
    const px = u * u * from[0] + 2 * u * t * via[0] + t * t * to[0];
    const py = u * u * from[1] + 2 * u * t * via[1] + t * t * to[1];
    beads.push(at([px, py, 0.8]));
  }
  return s + dots(beads, 0.8, "kdc");
}

function sponge() {
  // A sponge on a draining tray: the tray's ribs end on its rim; the sponge has a scrub layer on top.
  const tray = { x: -80, y: 96, w: 34, d: 30, r: 3 };
  let s = solid(k.slabOf(tray, 0, 1.6, P, 4, 0.4), { tone: "lo" });
  let ribs = "";
  for (let y = tray.y + 5; y < tray.y + tray.d - 3; y += 4) ribs += k.lineOnTop([tray.x + 3, y], [tray.x + tray.w - 3, y], 1.6, P);
  s += line(ribs, "faint");
  s += solid(k.slabOf({ x: -74, y: 101, w: 22, d: 18, r: 2.6 }, 1.6, 7, P, 4, 0.5), { tone: "lo" });
  s += solid(k.slabOf({ x: -74, y: 101, w: 22, d: 18, r: 2.6 }, 8.6, 2.6, P, 4, 0.4), { tone: "mid", top: "k2" });
  return s;
}

// ---- The cork, built at the origin and moved by the live script ----
function cork() {
  const p = k.cylinder(0, 0, 5.2, 0, 5, P, 32, 0.5);
  let s = `<path class="cf" d="${p.fill}"/>`;
  p.shades.forEach((d, i) => d && (s += `<path class="c${i}" d="${d}"/>`));
  s += `<path class="ct" d="${p.top}"/>`;
  const speck = [[1.5, 1], [-2, 0.6], [0.4, -2.4], [-1, 2.6], [2.6, -1]].map(([x, y]) => at([x, y, 5]));
  s += dots(speck, 0.6, "cd");
  return s + `<path class="ce" d="${p.outline}"/>`;
}

// ---- The black hole without WebGL: space, a soft disc of rings that brighten inward, the shadow and a photon ring ----
function still() {
  const e = (r) => ellipseD(BOWL.cx, BOWL.cy, r, ZR, 48);
  let s = `<path class="bk" d="${e(RIM)}"/>`;
  const stars = [[-30, -20], [-44, 18], [10, -46], [36, -28], [22, 44], [-12, 50], [48, 10], [-50, -6]].map(([x, y]) => at([BOWL.cx + x, BOWL.cy + y, ZR]));
  s += dots(stars, 0.7, "bs");
  for (let i = 0; i < 7; i++) {
    const r0 = 44 - i * 3.8;
    const a = 0.1 + 0.1 * i;
    s += `<path class="bd" fill-opacity="${a.toFixed(2)}" fill-rule="evenodd" d="${e(r0) + e(r0 - 3.8)}"/>`;
  }
  s += `<path class="bi" fill-rule="evenodd" d="${e(LIP + 6) + e(LIP + 1.6)}"/>`;
  s += `<path class="bh" d="${e(LIP)}"/><path class="br" d="${e(LIP + 1.2)}"/>`;
  return s;
}

// ---- Page ----
const origin = at([0, 0, 0]);
const consts = {
  O: [+origin[0].toFixed(3), +origin[1].toFixed(3)],
  K: +cam.k.toFixed(5),
  SA: +cam.sinA.toFixed(5),
  CA: +cam.cosA.toFixed(5),
  SE: +cam.sinE.toFixed(5),
  CE: +cam.cosE.toFixed(5),
  W,
  H,
  BX: BOWL.cx,
  BY: BOWL.cy,
  RIM,
  FLOOR_R,
  DEPTH,
  ZR,
  LIP,
  HOLE,
  AER: AERATOR.map((v) => +v.toFixed(2)),
  REST: [70, 128],
};

const part = (id, name, inner) => `<g id="sink-p-${id}" data-part="${id}" tabindex="0" role="button" aria-label="${name}">${inner}</g>`;

const backSvg = [
  `<g class="ks">${counter()}${splash()}</g>`,
  part("basin", "Basin", flange() + `<g clip-path="url(#sink-clip)">${bowlInside()}</g>`),
  `<g clip-path="url(#sink-clip)">`,
  part("drain", "Drain", drain()),
  `<path id="sink-water" class="wa" d=""/>`,
  part("drain-lip", "Drain lip", `<path id="sink-lip" class="lp" d="${ellipseD(BOWL.cx, BOWL.cy, LIP, -DEPTH + 1.4)}"/>`),
  part("swirl", "Swirl", `<path id="sink-swirl" class="sw" d=""/><path id="sink-sheen" class="sh" d=""/><path id="sink-dimple" class="dm" d=""/>`),
  `<g id="sink-still" style="display:none">${still()}</g>`,
  `</g>`,
  part("tap", "Tap", tapBack()),
  `<g class="ks">${soap()}${sponge()}${stopper()}</g>`,
].join("\n");

const frontSvg = [
  `<g clip-path="url(#sink-clip)"><g id="sink-cork" style="display:none">${cork()}</g></g>`,
  `<g class="ks"><g id="sink-cork-rest">${cork()}</g></g>`,
  part("inflow", "Water coming in", `<path id="sink-stream" class="st" d=""/><path id="sink-stream2" class="st2" d=""/><path id="sink-splash" class="sp" d=""/>`),
  `<g id="sink-spout" data-of="tap">${spout()}</g>`,
  `<path id="sink-ghost" class="gh" d=""/>`,
].join("\n");

const clip = ellipseD(BOWL.cx, BOWL.cy, RIM, ZR, 96);
// The shader's camera distance is chosen so its shadow (impact radius about 2.6) is the drain lip's size.
const DIST = (1.7 * 2.6) / (LIP / (RIM * cam.sinE));
const disc = ((1.7 * 7.2) / DIST) * RIM * cam.sinE;
const ghosts = {
  basin: clip,
  swirl: ellipseD(BOWL.cx, BOWL.cy, disc, ZR),
  "drain-lip": ellipseD(BOWL.cx, BOWL.cy, LIP, ZR),
  drain: ellipseD(BOWL.cx, BOWL.cy, LIP / 2.6, ZR),
};
consts.DIST = +DIST.toFixed(3);

// The black hole's window: the opening's box in drawing units, and where the drain sits in it.
const openBox = (() => {
  const pts = circle(BOWL.cx, BOWL.cy, RIM, ZR, 180).map(at);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const d = at([BOWL.cx, BOWL.cy, ZR]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), dx: d[0], dy: d[1] };
})();
consts.BOX = Object.fromEntries(Object.entries(openBox).map(([key, v]) => [key, +v.toFixed(2)]));
consts.GHOST = ghosts;

// Path data written short: one absolute move per subpath, then relative steps with implied line commands, from
// coordinates rounded to 0.1 first (so rounding never drifts). Same shapes, about half the text.
const num = (v) => {
  const t = (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "").replace(/^(-?)0\./, "$1.");
  return t === "-0" ? "0" : t;
};
function compact(d) {
  let out = "";
  let px = 0;
  let py = 0;
  for (const [, cmd, args] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (cmd === "Z") { out += "z"; continue; }
    const [x, y] = args.trim().split(/[ ,]+/).map((v) => Math.round(Number(v) * 10) / 10);
    if (cmd === "M") { out += `M${num(x)} ${num(y)}l`; }
    else { const dx = x - px; const dy = y - py; out += (out.endsWith("l") ? "" : " ") + `${num(dx)}${num(dy).startsWith("-") ? "" : " "}${num(dy)}`; }
    px = x;
    py = y;
  }
  // A number that already has a point ends where the next ".5" starts, so that space can go too.
  let prev;
  out = out.replace(/l(?=z|M|$)/g, "").replace(/ -/g, "-");
  do { prev = out; out = out.replace(/(\.\d+) (?=\.)/g, "$1"); } while (out !== prev);
  return out;
}
for (const key of Object.keys(ghosts)) ghosts[key] = compact(ghosts[key]);

const css = readFileSync(path.join(here, "sink-style.css"), "utf8").trim();
const live = readFileSync(path.join(here, "sink-live.js"), "utf8").replace("/*CONSTS*/", `var G=${JSON.stringify(consts)};`).trim();

const BTN = "height:44px;min-width:88px;border:1px solid var(--muted);border-radius:8px;background:transparent;color:var(--text);font:inherit;font-size:14px;cursor:pointer;padding:0 12px";
const CHIP = "height:44px;border:1px solid var(--border);border-radius:22px;background:transparent;color:var(--text);font:inherit;font-size:14px;cursor:pointer;padding:0 14px";
const LAYER = "height:44px;flex:1;min-width:0;border:0;border-radius:7px;background:transparent;color:var(--text);font:inherit;font-size:14px;cursor:pointer;padding:0 8px";

const chips = [
  ["tap", "Tap"],
  ["inflow", "Water coming in"],
  ["basin", "Basin"],
  ["swirl", "Swirl"],
  ["drain-lip", "Drain lip"],
  ["drain", "Drain"],
];

const html = `<div id="sink">
<style>
${css}
</style>
<!-- The black hole layer: shader from github.com/kartikkabadi/blackhole (MIT), trimmed. Licence: licences/sink-blackhole-MIT.txt. -->
<div id="sink-fig" style="position:relative">
<svg id="sink-back" style="display:block;width:100%;height:auto" role="img" aria-label="A kitchen sink seen from above: a tap pours water into a round basin, and the water swirls down a drain">
<defs><clipPath id="sink-clip"><path d="${clip}"/></clipPath></defs>
${backSvg}
</svg>
<canvas id="sink-gl" style="display:none;position:absolute;pointer-events:none"></canvas>
<svg id="sink-front" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none" aria-hidden="true">
${frontSvg}
</svg>
</div>
<div id="sink-layers" role="radiogroup" aria-label="Layer" style="display:flex;gap:4px;padding:3px;margin:8px 0 6px;border:1px solid var(--border);border-radius:10px">
<button type="button" id="sink-l-every" role="radio" aria-checked="true" data-layer="every" style="${LAYER}">Everyday</button>
<button type="button" id="sink-l-real" role="radio" aria-checked="false" data-layer="real" style="${LAYER}">Real thing</button>
<button type="button" id="sink-l-both" role="radio" aria-checked="false" data-layer="both" style="${LAYER}">Both</button>
</div>
<div id="sink-chips" style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px">
${chips.map(([id, name]) => `<button type="button" id="sink-c-${id}" data-part="${id}" style="${CHIP}">${name}</button>`).join("\n")}
</div>
<div id="sink-panel" style="display:none;border:1px solid var(--border);border-radius:10px;padding:8px 12px;margin:0 0 6px;font-size:14px">
<strong id="sink-pn" style="color:var(--text)"></strong>
<p id="sink-pe" style="margin:2px 0 0"></p>
<p id="sink-pr" style="margin:2px 0 0;color:var(--text)"></p>
<p id="sink-ph" style="margin:2px 0 0;color:var(--bad-text)"></p>
</div>
<div style="display:flex;align-items:center;gap:10px;font-size:14px;color:var(--muted)">
<label for="sink-in" style="white-space:nowrap;min-width:72px">Water in</label>
<input type="range" id="sink-in" min="0" max="10" step="1" value="6" style="flex:1;min-width:0;height:44px;margin:0;accent-color:var(--node-line)">
<strong id="sink-in-out" style="color:var(--text);min-width:20px">6</strong></div>
<div style="display:flex;gap:8px;flex-wrap:wrap">
<button type="button" id="sink-play" style="${BTN}">Play</button>
<button type="button" id="sink-drop" style="${BTN}">Drop a cork</button>
</div>
<p id="sink-read" aria-live="polite" style="font-size:14px;color:var(--muted);margin:6px 0 0"></p>
<div id="sink-breaks" style="display:none;margin:6px 0 0;font-size:14px;color:var(--muted)">
<strong style="color:var(--text)">Where the sink breaks</strong>
<ul style="margin:2px 0 0;padding-left:18px">
<li>A drain empties somewhere; a black hole keeps everything it takes in.</li>
<li>Far away, a black hole pulls like any star of the same mass: it does not suck harder.</li>
<li>Water is pushed round by the water behind it; the disc is held in orbit by gravity.</li>
</ul></div>
</div>
<script>
${live}
</script>
`;

const out = path.join(here, "..", "drawings", "sink.html");
const small = html.replace(/ d="([MLZ][^"]*)"/g, (_, d) => ` d="${compact(d)}"`);
writeFileSync(out, small);
console.log(`wrote ${path.relative(process.cwd(), out)}: ${small.length} bytes`);
