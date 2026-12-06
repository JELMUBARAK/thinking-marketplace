// Builds drawings/random-tokens.html: a glass box on a wooden board, split in two by a low wall with a doorway in
// the middle, with marbles (the tokens) on its floor, drawn with the anatomy skill's kit (14b E2).
//
//   node plugins/analogy-engine/scripts/build_random_tokens.mjs
//
// The model, the slider and the result line are the 08e scene's (scripts/random-tokens-live.js); only the picture and
// the parts layer are new. The floor is the model's grid: 16 spots across, 10 deep, the wall on the middle line and
// the doorway over rows 3 to 6. The marbles are drawn live; the wall hides the ones in the far half, so those are
// drawn under it and the near half's over it.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, growing to the left on screen, z up) ----
const W = 600;
const H = 380;
const COLS = 16;
const ROWS = 10;
const MID = 8;
const CELL = 6;
const BOX = { x: 0, y: 0, w: ROWS * CELL, d: COLS * CELL, r: 0 }; // the inside floor
const GLASS = 1.2;
const GH = 18; // glass height
const WALL_H = 10;
const DOOR = [3 * CELL, 7 * CELL]; // doorway along x, rows 3..6
const LINTEL = 2.2;
const WY = MID * CELL; // the wall's middle line
const BOARD = { x: -10, y: -10, w: BOX.w + 20, d: BOX.d + 20, r: 3 };

const P = k.fitProjection(
  [...k.boxCorners(BOARD, -12, 0), ...k.boxCorners(BOX, 0, GH)],
  W,
  H,
  { pad: 8, azimuth: 25, elevation: 36 },
);
const { cam, at, poly, solid, line, consts: baseConsts } = drawWith(P);
// The viewer is on the +y side (the left half) when the camera's sine is positive: the wall then hides the right half.
const nearLeft = cam.sinA > 0;

// ---- The board the box stands on, with four short feet ----
function board() {
  let s = "";
  for (const [x, y] of [[BOARD.x + 6, BOARD.y + 6], [BOARD.x + BOARD.w - 6, BOARD.y + 6], [BOARD.x + 6, BOARD.y + BOARD.d - 6], [BOARD.x + BOARD.w - 6, BOARD.y + BOARD.d - 6]]) {
    s += solid(k.cylinder(x, y, 2.6, -12, 5, P, 16), { tone: "mid", crease: "none" });
  }
  s += solid(k.slabOf(BOARD, -7, 4, P, 4, 0.6), { tone: "mid" });
  let grain = "";
  for (let y = BOARD.y + 9; y < BOARD.y + BOARD.d - 4; y += 13) grain += k.lineOnTop([BOARD.x + 3, y], [BOARD.x + 7, y + 2], -3, P) + k.lineOnTop([BOARD.x + BOARD.w - 9, y + 5], [BOARD.x + BOARD.w - 3, y + 6], -3, P);
  return s + line(grain, "faint");
}

// ---- The box: its base, the two far glass panes and the four corner posts (the near panes are in front) ----
const POST = 2.4;
const post = (x, y) => solid(k.slabOf({ x: x - POST / 2, y: y - POST / 2, w: POST, d: POST, r: 0.4 }, -3, GH + 3, P, 2, 0.2), { tone: "mid" });
function boxBack() {
  let s = solid(k.slabOf(k.insetPlan(BOX, -GLASS - 1.5), -3, 3, P, 2, 0.4), { tone: "mid" });
  const pane = (pts) => `<path class="gl" d="${poly(pts)}"/>` + line(poly(pts), "lo");
  s += pane([[BOX.x, BOX.y, 0], [BOX.x, BOX.y + BOX.d, 0], [BOX.x, BOX.y + BOX.d, GH], [BOX.x, BOX.y, GH]]);
  s += pane([[BOX.x, BOX.y, 0], [BOX.x + BOX.w, BOX.y, 0], [BOX.x + BOX.w, BOX.y, GH], [BOX.x, BOX.y, GH]]);
  s += post(BOX.x, BOX.y) + post(BOX.x, BOX.y + BOX.d) + post(BOX.x + BOX.w, BOX.y);
  return s;
}
function boxFront() {
  const pane = (pts) => `<path class="gf" d="${poly(pts)}"/>` + line(poly(pts), "faint");
  let s = pane([[BOX.x + BOX.w, BOX.y, 0], [BOX.x + BOX.w, BOX.y + BOX.d, 0], [BOX.x + BOX.w, BOX.y + BOX.d, GH], [BOX.x + BOX.w, BOX.y, GH]]);
  s += pane([[BOX.x, BOX.y + BOX.d, 0], [BOX.x + BOX.w, BOX.y + BOX.d, 0], [BOX.x + BOX.w, BOX.y + BOX.d, GH], [BOX.x, BOX.y + BOX.d, GH]]);
  // A glint down each near pane.
  s += `<path class="gs" d="${poly([[BOX.x + BOX.w, BOX.y + 10, 3], [BOX.x + BOX.w, BOX.y + 16, GH - 3]], false)}${poly([[BOX.x + 14, BOX.y + BOX.d, 3], [BOX.x + 20, BOX.y + BOX.d, GH - 3]], false)}"/>`;
  return s + post(BOX.x + BOX.w, BOX.y + BOX.d);
}

// ---- Each half's floor: a thin mat with the model's spots marked as a faint grid ----
function half(y0) {
  const plan = { x: BOX.x + 0.4, y: y0 + 0.4, w: BOX.w - 0.8, d: MID * CELL - 0.8, r: 0.3 };
  let s = solid(k.slabOf(plan, 0, 0.6, P, 2, 0.1), { tone: "lo", crease: "faint" });
  let grid = "";
  for (let i = 1; i < ROWS; i++) grid += k.lineOnTop([BOX.x + i * CELL, y0 + 1], [BOX.x + i * CELL, y0 + MID * CELL - 1], 0.6, P);
  for (let j = 1; j < MID; j++) grid += k.lineOnTop([BOX.x + 1, y0 + j * CELL], [BOX.x + BOX.w - 1, y0 + j * CELL], 0.6, P);
  return s + line(grid, "faint");
}

// ---- The wall: two pieces on the middle line, either side of the doorway ----
const T = 1.8;
function wall() {
  const piece = (x0, x1) => solid(k.slabOf({ x: x0, y: WY - T / 2, w: x1 - x0, d: T, r: 0.3 }, 0, WALL_H, P, 2, 0.3), { tone: "mid" });
  return piece(BOX.x, DOOR[0]) + piece(DOOR[1], BOX.x + BOX.w);
}
// ---- The doorway: a sill on the floor and a lintel across the top ----
function gap() {
  let s = solid(k.slabOf({ x: DOOR[0], y: WY - T / 2 - 0.6, w: DOOR[1] - DOOR[0], d: T + 1.2, r: 0.3 }, 0, 0.8, P, 2, 0.2), { tone: "mid", top: "k3" });
  s += solid(k.slabOf({ x: DOOR[0] - 1, y: WY - T / 2 - 0.3, w: DOOR[1] - DOOR[0] + 2, d: T + 0.6, r: 0.3 }, WALL_H - LINTEL, LINTEL + 0.6, P, 2, 0.3), { tone: "mid", top: "k2" });
  return s;
}

// ---- Page ----
const p = "tok";
const part = (id, name, inner) => partOf(p, id, name, inner);
// Each half's floor, far half first.
const leftY = BOX.y + MID * CELL;
const halves = [part("right", "Right half", half(BOX.y)), part("left", "Left half", half(leftY))];
if (!nearLeft) halves.reverse();
const tokens = `<g id="tok-mb" class="mb"></g>`;
const back = [
  `<g class="ks">${board()}</g>`,
  part("box", "Box", boxBack()),
  ...halves,
  `<g id="tok-far" class="fr"></g>`,
  part("wall", "Wall", wall()),
  part("gap", "Gap in the wall", gap()),
  part("tokens", "Tokens", tokens),
].join("\n");

const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));
// On a phone the whole box shows, trimmed to the box and its board (it is wider than tall).
const narrow = (() => {
  const pts = [...k.boxCorners(k.insetPlan(BOX, -7), -7, GH + 2)].map(at);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const x = Math.max(0, Math.min(...xs));
  const y = Math.max(0, Math.min(...ys));
  return [x, y, Math.min(W, Math.max(...xs)) - x, Math.min(H, Math.max(...ys)) - y].map((v) => +v.toFixed(1));
})();

const consts = {
  ...baseConsts(W, H),
  COLS, ROWS, MID, CELL,
  NEAR: nearLeft ? "left" : "right",
  NARROW: narrow,
  TAG: tags({
    box: [[BOX.x, BOX.y + 4, GH], "r"],
    right: [[BOX.x + BOX.w - 6, BOX.y + 8, 0.6], "r"],
    left: [[BOX.x + BOX.w - 6, BOX.y + BOX.d - 8, 0.6], "l"],
    wall: [[BOX.x + 6, WY, WALL_H], "l"],
    gap: [[(DOOR[0] + DOOR[1]) / 2, WY, WALL_H], "r"],
    tokens: [[BOX.x + 20, leftY + 30, 2], "l"],
  }),
};

const DEFS = `<radialGradient id="tok-shine" cx=".35" cy=".32" r=".75"><stop offset="0" style="stop-color:var(--card)"/><stop offset=".4" style="stop-color:var(--node)"/><stop offset="1" style="stop-color:var(--node-line)"/></radialGradient>
<radialGradient id="tok-shine-r" cx=".35" cy=".32" r=".75"><stop offset="0" style="stop-color:var(--card)"/><stop offset=".45" style="stop-color:var(--muted)"/><stop offset="1" style="stop-color:var(--text)"/></radialGradient>`;

const UNDER = `<div id="tok-trace-box" style="margin:6px 0 0;font-size:13px;color:var(--muted)">
<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>Share on the left over time</span><span id="tok-vals" style="color:var(--text)"></span></div>
<svg id="tok-trace" style="display:block;margin:4px 0 2px" aria-hidden="true"><rect id="tok-tr-box" x="1" y="1" rx="4" fill="var(--card)" stroke="var(--border)" stroke-width="1"/><line id="tok-tr-mid" stroke="var(--base-line)" stroke-width="1.5" stroke-dasharray="5 4"/><path id="tok-tr-line" fill="none" stroke="var(--node-line)" stroke-width="2" d=""/></svg>
<span>Dashed: half on each side</span></div>
`;

writeScene({
  id: "random-tokens",
  prefix: p,
  label: "A glass box split in two by a low wall with a doorway in the middle; marbles move at random between the two halves",
  defs: DEFS,
  back,
  front: boxFront(),
  under: UNDER,
  parts: [["tokens", "Tokens"], ["left", "Left half"], ["right", "Right half"], ["wall", "Wall"], ["gap", "Gap in the wall"], ["box", "Box"]],
  sliders: [{ id: "n", label: "Number of tokens", min: 4, max: 200, value: 60 }],
  buttons: [["play", "Play"], ["again", "Start again"]],
  consts,
  live: "random-tokens-live.js",
  css: "random-tokens-style.css",
});
