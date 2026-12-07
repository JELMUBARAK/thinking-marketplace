// Builds drawings/auction-market.html: an auction room with an auctioneer at a lectern, a table of lots, a row of
// bidders with cash and paddles, a price board on the back wall and a signed IOU note pinned beside it, drawn with the
// anatomy skill's kit (14g PR 2, for inflation and prices).
//
//   node plugins/analogy-engine/scripts/build_auction_market.mjs
//
// The model, the board's chart, the cash stacks, the paddles and the "Expect higher prices" switch live in
// scripts/auction-market-live.js. The shared kit (scene-kit.js, scene-style.css) is not edited: the switch is a button
// with aria-pressed built in the live file.

import { drawWith, k, partOf, writeScene } from "./scene-build.mjs";

// ---- World (x toward the viewer, y across, growing to the left on screen, z up) ----
const W = 600;
const H = 400;
const FLOOR = { x: -66, y: -96, w: 70, d: 186, r: 3 };
const WALL_H = 62;
const BACK = { x: -66, y: -96, w: 8, d: 186, r: 1 }; // its face is x = -58
const SIDE = { x: -66, y: -96, w: 72, d: 8, r: 1 }; // its face is y = -88
const BX = BACK.x + BACK.w;
const SY = SIDE.y + SIDE.d;
const BOARD = { y0: -22, y1: 40, z0: 26, z1: 54 };
const IOU = { y0: 52, y1: 70, z0: 30, z1: 44 };
const LECTERN = { x: -50, y: -76, w: 9, d: 14, r: 1 };
const LECTERN_Z = 14;
const AUCTIONEER = [-54.5, -69];
const TABLE = { x: -49, y: -50, w: 11, d: 84, r: 1.2 };
const TABLE_Z = 9;
const LOTS = Array.from({ length: 8 }, (_, i) => [TABLE.x + TABLE.w / 2, TABLE.y + 6 + i * 10.3]);
// Two staggered rows facing the lectern: a back row of four, a front row of five. Listed far to near.
const BACK_ROW = Array.from({ length: 4 }, (_, i) => [-27, -41 + i * 26]);
const FRONT_ROW = Array.from({ length: 5 }, (_, i) => [-11, -54 + i * 26]);
const BIDDERS = [...BACK_ROW, ...FRONT_ROW];
// A paddle is held up at the bidder's far side, clear of the next bidder in the other row.
const PADDLE = (b) => [b[0] + 0.6, b[1] - 5];
// A stack of notes on the floor: in front of a front-row bidder, beside a back-row one (where no front-row bidder
// stands nearer).
const CASH = (b) => (b[0] > -20 ? [b[0] + 6.5, b[1] - 3] : [b[0] + 2.5, b[1] - 7.5]);

const P = k.fitProjection(
  [...k.boxCorners(FLOOR, -6, 0), [BACK.x, BACK.y + BACK.d, WALL_H], [SIDE.x + SIDE.w, SIDE.y, WALL_H], [BACK.x, BACK.y, WALL_H]],
  W,
  H,
  { pad: 6, azimuth: 25, elevation: 36 },
);
const { cam, at, poly, solid, line, dots, frustum, person, consts: baseConsts } = drawWith(P);
const [VX, VY] = k.towardViewer(P);

// ---- Room: a boarded floor and two plain walls with a skirting board ----
function floor() {
  let s = solid(k.slabOf(FLOOR, -6, 6, P, 4, 0.6), { tone: "mid" });
  let boards = "";
  for (let x = FLOOR.x + 14; x < FLOOR.x + FLOOR.w - 2; x += 10) boards += k.lineOnTop([x, FLOOR.y + 9], [x, FLOOR.y + FLOOR.d - 1], 0, P);
  s += line(boards, "faint");
  // A rug under the bidders.
  const rug = { x: -34, y: -66, w: 32, d: 136, r: 2 };
  s += solid(k.slabOf(rug, 0, 0.5, P, 3, 0.2), { tone: "lo", crease: "faint", top: "k3" });
  s += line(k.planOutline(k.insetPlan(rug, 2.5), 0.55, P), "faint");
  return s;
}
function walls() {
  let s = solid(k.slabOf(SIDE, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf(BACK, 0, WALL_H, P, 2, 0.6), { tone: "mid" });
  s += solid(k.slabOf({ x: BX, y: SY, w: 2, d: BACK.y + BACK.d - SY - 1, r: 0.3 }, 0, 5, P, 2), { tone: "lo" });
  s += solid(k.slabOf({ x: BX, y: SY, w: FLOOR.x + FLOOR.w - BX - 1, d: 2, r: 0.3 }, 0, 5, P, 2), { tone: "lo" });
  return s;
}

// ---- The price board on the back wall: a frame, a dark face with a dashed line at the starting price, and the
// price's history drawn live across it (the live file fills #a-chart and #a-dot) ----
function board() {
  const fx = BX + 3;
  const face = (y, z) => [fx + 0.05, y, z];
  let s = solid(k.slabOf({ x: BX, y: BOARD.y0, w: 3, d: BOARD.y1 - BOARD.y0, r: 0.8 }, BOARD.z0, BOARD.z1 - BOARD.z0, P, 3, 0.3), { tone: "mid" });
  s += `<path class="kv" d="${poly([face(BOARD.y1 - 2, BOARD.z0 + 2), face(BOARD.y0 + 2, BOARD.z0 + 2), face(BOARD.y0 + 2, BOARD.z1 - 2), face(BOARD.y1 - 2, BOARD.z1 - 2)])}"/>`;
  // Title strokes ("PRICES") at the top left of the face; scaled SVG text would be under 12px on a phone.
  let words = "";
  let y = BOARD.y1 - 5;
  for (const len of [7, 4]) { words += poly([face(y, BOARD.z1 - 5), face(y - len, BOARD.z1 - 5)], false); y -= len + 2.4; }
  s += `<path class="sw" stroke-width="${(1.1 * cam.k).toFixed(1)}" d="${words}"/>`;
  // Axis and the dashed starting-price line.
  s += `<path class="sb" stroke-width="${(0.5 * cam.k).toFixed(1)}" d="${poly([face(BOARD.y1 - 5, BOARD.z1 - 8), face(BOARD.y1 - 5, BOARD.z0 + 5), face(BOARD.y0 + 4, BOARD.z0 + 5)], false)}"/>`;
  s += `<path id="a-base" class="bl" stroke-width="${(0.45 * cam.k).toFixed(1)}" d=""/>`;
  s += `<path id="a-chart" class="ch" stroke-width="${(1 * cam.k).toFixed(1)}" d=""/>`;
  s += `<path id="a-dot" class="cd" d=""/>`;
  return s;
}

// ---- The IOU: a paper note pinned to the wall, its printed amount drawn as strokes, and a bar under it showing what
// that fixed amount still buys (the live file sets #a-buys) ----
function iou() {
  const fx = BX + 0.6;
  const face = (yy, z, dx = 0) => [fx + dx, yy, z];
  let s = solid(k.slabOf({ x: BX, y: IOU.y0, w: 0.6, d: IOU.y1 - IOU.y0, r: 0.2 }, IOU.z0, IOU.z1 - IOU.z0, P, 2, 0.1), { tone: "mid", top: "kt" });
  s += `<path class="kf" d="${poly([face(IOU.y1, IOU.z0), face(IOU.y0, IOU.z0), face(IOU.y0, IOU.z1), face(IOU.y1, IOU.z1)])}"/>`;
  s += line(poly([face(IOU.y1, IOU.z0), face(IOU.y0, IOU.z0), face(IOU.y0, IOU.z1), face(IOU.y1, IOU.z1)]), "mid");
  // "IOU" and "100" as heavy strokes, a signature as a light scribble.
  const big = (yA, z, len) => poly([face(yA, z, 0.05), face(yA - len, z, 0.05)], false);
  s += `<path class="iw" stroke-width="${(1.3 * cam.k).toFixed(1)}" d="${big(IOU.y1 - 3, IOU.z1 - 3.5, 5) + big(IOU.y1 - 3, IOU.z1 - 7, 9)}"/>`;
  const sig = [];
  for (let i = 0; i <= 10; i++) sig.push(face(IOU.y0 + 9 - i * 0.6, IOU.z0 + 5 + Math.sin(i * 1.3) * 1.1, 0.05));
  s += `<path class="kl" d="${poly(sig, false)}"/>`;
  // The bar's track along the bottom.
  s += `<path class="sb" stroke-width="${(1.4 * cam.k).toFixed(1)}" d="${poly([face(IOU.y1 - 2.5, IOU.z0 + 2, 0.05), face(IOU.y0 + 2.5, IOU.z0 + 2, 0.05)], false)}"/>`;
  s += `<path id="a-buys" class="br" stroke-width="${(1.4 * cam.k).toFixed(1)}" d=""/>`;
  // The pin.
  const pin = at(face((IOU.y0 + IOU.y1) / 2, IOU.z1 - 0.8, 0.3));
  return s + `<circle class="pn" r="${(1 * cam.k).toFixed(1)}" cx="${pin[0].toFixed(1)}" cy="${pin[1].toFixed(1)}"/>`;
}

// ---- The lectern, the auctioneer behind it and the gavel (two poses, shown in turn by the live file) ----
function lectern() {
  let s = `<path class="kh0" d="${k.haloOf(k.insetPlan(LECTERN, -1.5), 0, 0.2, P)}"/>`;
  s += solid(k.slabOf(LECTERN, 0, LECTERN_Z - 1.4, P, 3, 0.4), { tone: "mid", crease: "faint" });
  s += line(k.segment([LECTERN.x + LECTERN.w + 0.05, LECTERN.y + 3, 3], [LECTERN.x + LECTERN.w + 0.05, LECTERN.y + LECTERN.d - 3, 3], P), "faint");
  s += line(k.segment([LECTERN.x + LECTERN.w + 0.05, LECTERN.y + 3, LECTERN_Z - 4], [LECTERN.x + LECTERN.w + 0.05, LECTERN.y + LECTERN.d - 3, LECTERN_Z - 4], P), "faint");
  s += solid(k.slabOf(k.insetPlan(LECTERN, -1.2), LECTERN_Z - 1.4, 1.4, P, 3, 0.3), { tone: "mid" });
  // The sounding block the gavel strikes.
  s += solid(k.cylinder(LECTERN.x + 5, LECTERN.y + 9, 1.8, LECTERN_Z, 0.9, P, 20, 0.2), { tone: "mid", crease: "lo" });
  return s;
}
function gavel(up) {
  const hx = LECTERN.x + 5;
  const hy = LECTERN.y + 9;
  const head = up ? [hx - 1, hy - 2, LECTERN_Z + 7] : [hx, hy, LECTERN_Z + 2];
  const grip = up ? [hx + 1, hy - 8, LECTERN_Z + 3] : [hx + 1.5, hy - 7.5, LECTERN_Z + 2.4];
  let s = `<path class="pE" stroke-width="${(1.3 * cam.k).toFixed(1)}" d="${poly([head, grip], false)}"/>`;
  s += `<path class="gv" stroke-width="${(0.8 * cam.k).toFixed(1)}" d="${poly([head, grip], false)}"/>`;
  s += solid(k.cylinder(head[0], head[1], 1.3, head[2] - 1.2, 2.4, P, 16, 0.2), { tone: "mid", crease: "none" });
  return `<g id="a-g${up ? "u" : "d"}"${up ? "" : ' style="display:none"'}>${s}</g>`;
}

// ---- The table of lots: a long table, and eight lots on it (boxes and vases); the live file shows as many as the
// "Goods on the table" slider says ----
function table() {
  let s = `<path class="kh0" d="${k.haloOf(k.insetPlan(TABLE, -1.5), 0, 0.2, P)}"/>`;
  for (const [lx, ly] of [[TABLE.x + 1.5, TABLE.y + 1.5], [TABLE.x + TABLE.w - 1.5, TABLE.y + 1.5], [TABLE.x + 1.5, TABLE.y + TABLE.d - 1.5], [TABLE.x + TABLE.w - 1.5, TABLE.y + TABLE.d - 1.5]]) {
    s += solid(k.cylinder(lx, ly, 0.7, 0, TABLE_Z - 1.2, P, 10), { tone: "mid", crease: "none" });
  }
  s += solid(k.slabOf(TABLE, TABLE_Z - 1.2, 1.2, P, 3, 0.3), { tone: "mid" });
  // A cloth hanging over the near edge.
  s += solid(k.slabOf({ x: TABLE.x + TABLE.w - 0.2, y: TABLE.y + 2, w: 0.4, d: TABLE.d - 4, r: 0.1 }, TABLE_Z - 5, 4, P, 2), { tone: "lo", top: "k3" });
  return s;
}
function lot([x, y], i) {
  let s = "";
  if (i % 3 === 1) {
    // A vase.
    s += solid(frustum(x, y, 1.8, TABLE_Z, 2.8, TABLE_Z + 4, 28), { tone: "mid", crease: "faint" });
    s += solid(frustum(x, y, 2.8, TABLE_Z + 4, 1.2, TABLE_Z + 7.5, 28), { tone: "mid", crease: "none" });
  } else if (i % 3 === 2) {
    // A clock: a short drum on its side would need a new shape, so a squat box with a dial dot.
    s += solid(k.slabOf({ x: x - 2.2, y: y - 3, w: 4.4, d: 6, r: 1.2 }, TABLE_Z, 5.5, P, 3, 0.3), { tone: "mid" });
    s += dots([at([x + 2.25, y, TABLE_Z + 3])], 1.1, "kd");
  } else {
    // A tied parcel.
    s += solid(k.slabOf({ x: x - 2.6, y: y - 3.4, w: 5.2, d: 6.8, r: 0.4 }, TABLE_Z, 4.2, P, 2, 0.3), { tone: "mid" });
    s += line(k.lineOnTop([x - 2.6, y], [x + 2.6, y], TABLE_Z + 4.25, P) + k.lineOnTop([x, y - 3.4], [x, y + 3.4], TABLE_Z + 4.25, P), "lo");
  }
  return `<g id="a-lot${i}" class="lt">${s}</g>`;
}

// ---- The bidders' paddles: a stick and a numbered card, raised by the live file ----
function paddle(b, i) {
  const [x, y] = PADDLE(b);
  let s = solid(k.cylinder(x, y, 0.45, 13, 15, P, 8), { tone: "mid", crease: "none" });
  s += solid(k.slabOf({ x: x - 0.4, y: y - 3.4, w: 0.8, d: 6.8, r: 0.6 }, 27, 6.4, P, 2, 0.1), { tone: "mid", top: "kt" });
  // The paddle's number, as strokes on its face.
  const fx = x + 0.42 * Math.sign(VX || 1);
  const z = 30.2;
  s += `<path class="iw" stroke-width="${(0.8 * cam.k).toFixed(1)}" d="${poly([[fx, y + 1.8, z + 1.6], [fx, y + 1.8, z - 1.6]], false) + poly([[fx, y - 0.2, z + 1.6], [fx, y - 1.8, z + 1.6], [fx, y - 1.8, z], [fx, y - 0.2, z], [fx, y - 0.2, z - 1.6], [fx, y - 1.8, z - 1.6]], false)}"/>`;
  return `<g id="a-pd${i}" class="pd">${s}</g>`;
}

// ---- Page ----
const p = "a";
const part = (id, name, inner) => partOf(p, id, name, inner);

// Drawn far to near: the wall pieces, the auctioneer and lectern at the back, the table, then the bidders' row and
// what each one holds (cash in front, paddles at the near side, so later groups always sit nearer the viewer).
const back = [
  `<g class="ks">${floor()}</g>`,
  `<g class="ks">${walls()}</g>`,
  part("board", "Price board", board()),
  part("debt", "IOU note", iou()),
  `<g class="ks">${person(AUCTIONEER, { tone: "w" })}${lectern()}${gavel(true)}${gavel(false)}</g>`,
  part("goods", "Lots on the table", table() + LOTS.map(lot).join("")),
  part("bidders", "Bidders", BIDDERS.map((b) => person(b)).join("")),
  part("money", "Cash", `<g id="a-cash"></g>`),
  part("bids", "Paddle bids", BIDDERS.map(paddle).join("")),
].join("\n");

// On a phone the view closes in on the board, the IOU, the lectern and the bidders, leaving out the side wall and the
// empty floor at the front.
const narrow = (() => {
  const pts = [[BX, IOU.y1 + 2, IOU.z1 + 3], [BX, BOARD.y0 - 2, BOARD.z1 + 3], [AUCTIONEER[0], AUCTIONEER[1] - 6, 26], [LECTERN.x + LECTERN.w, LECTERN.y - 2, 0], [FRONT_ROW[0][0] + 9, FRONT_ROW[0][1] - 6, 0], [FRONT_ROW[4][0] + 9, FRONT_ROW[4][1] + 6, 0], [BX, IOU.y1 + 2, 0]].map(at);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const pad = 6;
  const y = Math.max(0, Math.min(...ys) - pad);
  const h = Math.min(H, Math.max(...ys) + pad) - y;
  const x = Math.max(0, Math.min(...xs) - pad);
  const w = Math.min(W - x, Math.max(...xs) - Math.min(...xs) + pad * 2);
  return [x, y, w, h].map((v) => +v.toFixed(1));
})();

const tags = (list) => Object.fromEntries(Object.entries(list).map(([id, [pt, side]]) => [id, [...at(pt).map((v) => +v.toFixed(1)), side]]));
const f2 = (v) => +v.toFixed(2);

const consts = {
  ...baseConsts(W, H),
  // The board's chart area on its face: x, y from (left on screen), y to, z low, z high.
  BOARD: [BX + 3.06, BOARD.y1 - 6, BOARD.y0 + 5, BOARD.z0 + 5, BOARD.z1 - 9],
  // The IOU's bar: x, y start, y end (full length), z.
  BUYS: [BX + 0.66, IOU.y1 - 2.5, IOU.y0 + 2.5, IOU.z0 + 2],
  LOTS: LOTS.length,
  CASH: BIDDERS.map((b) => CASH(b).map(f2)),
  // Which side faces of a box face the viewer: +x or -x, +y or -y.
  FX: VX > 0 ? 1 : -1,
  FY: VY > 0 ? 1 : -1,
  BIDDERS: BIDDERS.length,
  TAG: tags({
    board: [[BX + 3, BOARD.y0 + 3, BOARD.z1 - 2], "r"],
    debt: [[BX + 0.6, IOU.y0 + 4, IOU.z1], "l"],
    goods: [[TABLE.x + TABLE.w, LOTS[5][1], TABLE_Z + 4], "b"],
    bidders: [[FRONT_ROW[1][0], FRONT_ROW[1][1], 20], "l"],
    money: [[CASH(FRONT_ROW[3])[0] + 2, CASH(FRONT_ROW[3])[1], 3], "b"],
    bids: [[PADDLE(FRONT_ROW[3])[0], PADDLE(FRONT_ROW[3])[1] - 3, 33], "r"],
  }),
  NARROW: narrow,
};

const UNDER = `<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:6px 0 0;font-size:13px;color:var(--muted)">
<span id="a-vals" style="color:var(--text)"></span><span id="a-clock"></span></div>
`;

writeScene({
  id: "auction-market",
  prefix: p,
  label: "An auction room: bidders with cash and paddles bid for the lots on a table in front of an auctioneer, under a price board, with a signed IOU note pinned beside it",
  back,
  under: UNDER,
  parts: [["bidders", "Bidders"], ["money", "Cash"], ["goods", "Lots on the table"], ["bids", "Paddle bids"], ["board", "Price board"], ["debt", "IOU note"]],
  sliders: [
    { id: "money", label: "Money in hands", min: 1, max: 10, value: 5 },
    { id: "goods", label: "Goods on the table", min: 1, max: 8, value: 4 },
  ],
  buttons: [["play", "Play"], ["expect", "Expect higher prices"]],
  consts,
  live: "auction-market-live.js",
  css: "auction-market-style.css",
});
