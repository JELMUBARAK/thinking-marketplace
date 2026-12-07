// Shared builder for the scenes with parts (14b E2). Each scene has one small build file (build_<scene>.mjs) that
// draws its picture with the anatomy skill's kit and calls writeScene() here, which adds the controls (layers, part
// chips, panel, sliders, buttons, result line), the shared CSS (scene-style.css) and the one plain <script>
// (scene-kit.js, then the scene's own live file), and writes drawings/<id>.html with its path data written short.
//
// The kit (MIT, the `anatomy` skill) is read at build time only, from ANATOMY_KIT or
// ~/.claude/skills/anatomy/kit/iso-kit.mjs. Every fill and stroke is a card colour: the studio's tests refuse others.

import { readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const here = path.dirname(fileURLToPath(import.meta.url));
const kitPath = process.env.ANATOMY_KIT ?? path.join(homedir(), ".claude", "skills", "anatomy", "kit", "iso-kit.mjs");
export const k = await import(pathToFileURL(kitPath).href);

/** Drawing helpers bound to one projection: kit paths out, card-colour classes on. */
export function drawWith(P) {
  const cam = k.cameraOf(P);
  const at = (p) => k.iso(p, P);
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const poly = (pts, closed = true) => k.pathOf(pts.map(at), closed);
  const circle = (cx, cy, r, z, n = 72) => k.circleRing(cx, cy, r, n).map(([x, y]) => [x, y, z]);
  // k0..k3 side shades, kt top, kf paper; kh/km/kl/kx lines.
  const SHADE = ["k0", "k1", "k2", "k3"];
  const LINE = { hi: "kh", mid: "km", lo: "kl", faint: "kx" };
  function solid(paths, { tone = "mid", crease = "faint", top = "kt", extra = "" } = {}) {
    let s = `<path class="kf" d="${paths.fill}"/>`;
    paths.shades.forEach((d, i) => d && (s += `<path class="${SHADE[i]}" d="${d}"/>`));
    s += `<path class="${top}" d="${paths.top}"/>`;
    if (paths.crease && LINE[crease]) s += `<path class="${LINE[crease]}" d="${paths.crease}"/>`;
    if (paths.bevel && LINE[crease]) s += `<path class="${LINE[crease]}" d="${paths.bevel}"/>`;
    s += extra;
    return s + `<path class="${LINE[tone]}" d="${paths.outline}"/>`;
  }
  const line = (d, tone = "lo") => (d ? `<path class="${LINE[tone]}" d="${d}"/>` : "");
  const dots = (pts, r = 0.9, cls = "kd") => `<g class="${cls}">${pts.map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}"/>`).join("")}</g>`;
  const ellipseD = (cx, cy, r, z, n = 56) => poly(circle(cx, cy, r, z, n));
  /** The constants the live script needs to project points the same way. */
  const consts = (W, H) => {
    const o = at([0, 0, 0]);
    return { O: [+o[0].toFixed(3), +o[1].toFixed(3)], K: +cam.k.toFixed(5), SA: +cam.sinA.toFixed(5), CA: +cam.cosA.toFixed(5), SE: +cam.sinE.toFixed(5), CE: +cam.cosE.toFixed(5), W, H };
  };
  /**
   * A cone with its tip cut off (a bucket, a lampshade), round, from radius r0 at z0 to r1 at z1, shaded like the
   * kit's cylinders: { fill, shades, top, outline, crease }, ready for solid().
   */
  function frustum(cx, cy, r0, z0, r1, z1, n = 48) {
    const [vx, vy] = k.towardViewer(P);
    const [lx, ly] = [-cam.sinA, cam.cosA];
    const a = (i) => (i / n) * Math.PI * 2;
    const bottom = Array.from({ length: n }, (_, i) => at([cx + r0 * Math.cos(a(i)), cy + r0 * Math.sin(a(i)), z0]));
    const top = Array.from({ length: n }, (_, i) => at([cx + r1 * Math.cos(a(i)), cy + r1 * Math.sin(a(i)), z1]));
    const facing = Array.from({ length: n }, (_, i) => Math.cos(a(i + 0.5)) * vx + Math.sin(a(i + 0.5)) * vy > 1e-9);
    const shades = [[], [], [], []];
    for (let i = 0; i < n; i++) {
      if (!facing[i]) continue;
      const lit = (Math.cos(a(i + 0.5)) * lx + Math.sin(a(i + 0.5)) * ly + 1) / 2;
      const j = (i + 1) % n;
      shades[Math.min(3, Math.max(0, Math.floor(lit * 4)))].push(k.pathOf([top[i], top[j], bottom[j], bottom[i]], true));
    }
    // Runs of facing edges, as point index lists that include the run's end point.
    const runs = (want) => {
      const out = [];
      const start = facing.findIndex((v, i) => v !== facing[(i + n - 1) % n]);
      let run = null;
      for (let s = 0; s < n; s++) {
        const i = (start + s) % n;
        if (facing[i] === want) { if (!run) run = [i]; run.push((i + 1) % n); }
        else if (run) { out.push(run); run = null; }
      }
      if (run) out.push(run);
      return out;
    };
    const outline = [];
    const crease = [];
    for (const run of runs(false)) outline.push(k.pathOf(run.map((i) => top[i])));
    for (const run of runs(true)) { crease.push(k.pathOf(run.map((i) => top[i]))); outline.push(k.pathOf(run.map((i) => bottom[i]))); }
    for (let i = 0; i < n; i++) if (facing[(i + n - 1) % n] !== facing[i]) outline.push(k.pathOf([top[i], bottom[i]]));
    return { fill: k.pathOf(hull([...top, ...bottom]), true), shades: shades.map((list) => list.join("")), top: k.pathOf(top, true), outline: outline.join(""), crease: crease.join("") };
  }
  /** A standing person (legs, coat, shoulders, round head) at floor point [x, y]; tone "w" for a darker one. The
   * group gets class cls, so a scene can fade it in and out. */
  function person([x, y], { id = "", tone = "k", cls = "qp" } = {}) {
    let s = `<path class="kh0" d="${k.haloOf({ x: x - 4, y: y - 4, w: 8, d: 8, r: 4 }, 0, 0.2, P)}"/>`;
    s += solid(frustum(x, y, 2.6, 0, 3.0, 9, 14), { tone: "mid", crease: "none" });
    s += solid(frustum(x, y, 3.5, 9, 3.9, 17, 18), { tone: "mid", crease: "faint" });
    s += solid(frustum(x, y, 3.9, 17, 2.4, 19.2, 18), { tone: "mid", crease: "none" });
    const head = at([x, y, 22.2]);
    const r = 2.7 * cam.k;
    const lit = [head[0] - r * 0.28, head[1] - r * 0.3];
    s += `<circle class="k1" cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="${r.toFixed(1)}"/><circle class="k3" cx="${lit[0].toFixed(1)}" cy="${lit[1].toFixed(1)}" r="${(r * 0.55).toFixed(1)}"/><circle class="km" cx="${head[0].toFixed(1)}" cy="${head[1].toFixed(1)}" r="${r.toFixed(1)}"/>`;
    if (tone === "w") s = s.replace(/class="k([0-3])"/g, 'class="w$1"');
    return `<g${id ? ` id="${id}"` : ""} class="${cls}">${s}</g>`;
  }
  return { cam, at, f1, poly, circle, solid, line, dots, ellipseD, consts, frustum, person, SHADE, LINE };
}

/** Convex hull of screen points (monotone chain). */
function hull(points) {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    return out;
  };
  const lower = half(s);
  const upper = half([...s].reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

// Path data written short: one absolute move per subpath, then relative steps with implied line commands, from
// coordinates rounded to 0.1 first (so rounding never drifts). Same shapes, about half the text.
const num = (v) => {
  const t = (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "").replace(/^(-?)0\./, "$1.");
  return t === "-0" ? "0" : t;
};
export function compact(d) {
  // Only move, line and close are understood; anything else (H, V, C, A...) would come out as NaN in the page.
  if (/[^MLZ0-9.,\s-]/.test(d)) throw new Error(`compact(): path uses commands other than M, L, Z: ${d.slice(0, 60)}`);
  let out = "";
  let px = 0;
  let py = 0;
  for (const [, cmd, args] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (cmd === "Z") { out += "z"; continue; }
    const pair = args.trim().split(/[ ,]+/);
    // One pair per command: more would be dropped without a word, and the shape would silently change.
    if (pair.length !== 2) throw new Error(`compact(): ${cmd} takes one coordinate pair, got "${args.trim().slice(0, 40)}"`);
    const [x, y] = pair.map((v) => Math.round(Number(v) * 10) / 10);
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

/** A tappable part: a focusable group a screen reader can press. */
export const partOf = (prefix, id, name, inner) =>
  `<g id="${prefix}-p-${id}" data-part="${id}" tabindex="0" role="button" aria-label="${name}">${inner}</g>`;

// The buttons, chips and layer switch take their base look from classes in scene-style.css (k-btn, k-chip, k-lay), not
// inline styles: an inline style would beat the selected-state rules there and the selection would not show.

/**
 * Writes drawings/<id>.html.
 * scene: { id, prefix, label (the picture's aria-label), back (SVG under the live layer), front (SVG over it, may be
 *   ""), defs, between (markup between the two SVGs, such as a canvas), under (markup right under the picture, such as
 *   a trace), after (markup under the controls, such as a
 *   trace or a "where it breaks" list), parts: [[id, name]], sliders: [{ id, label, min, max, value }], buttons:
 *   [[id, text]] (Play first), consts, live (the scene's script file), css (extra scene CSS file, optional), comment,
 *   frontReadable (the front SVG holds a part, so it is not hidden from screen readers; hide its decoration yourself) }
 */
export function writeScene(scene) {
  const { id, prefix: p } = scene;
  // A part can take focus, so it must never sit in a layer screen readers are told to skip.
  if (scene.front && !scene.frontReadable && scene.front.includes("data-part="))
    throw new Error(`writeScene(${id}): a part is in the front layer, which is aria-hidden`);
  const shared = readFileSync(path.join(here, "scene-style.css"), "utf8");
  const own = scene.css ? readFileSync(path.join(here, scene.css), "utf8") : "";
  const css = (shared + own).replaceAll("#SCENE", `#${p}`).trim();
  const kit = readFileSync(path.join(here, "scene-kit.js"), "utf8").trimEnd();
  const live = readFileSync(path.join(here, scene.live), "utf8")
    .replace("/*CONSTS*/", `var G=${JSON.stringify(scene.consts)};`)
    .replaceAll("/*DATA_ID*/", `${id}-data`)
    .trim();
  const sliders = (scene.sliders ?? []).map((s) => `<div style="display:flex;align-items:center;gap:10px;font-size:14px;color:var(--muted)">
<label for="${p}-${s.id}" style="white-space:nowrap;min-width:72px">${s.label}</label>
<input type="range" id="${p}-${s.id}" min="${s.min}" max="${s.max}" step="1" value="${s.value}" style="flex:1;min-width:0;height:44px;margin:0;accent-color:var(--node-line)">
<strong id="${p}-${s.id}-out" style="color:var(--text);min-width:20px">${s.value}</strong></div>`).join("\n");
  const html = `<div id="${p}">
<style>
${css}
</style>
${scene.comment ? `<!-- ${scene.comment} -->\n` : ""}<div id="${p}-fig" style="position:relative">
<svg id="${p}-back" data-view style="display:block;width:100%;height:auto" role="group" aria-label="${scene.label}">
${scene.defs ? `<defs>${scene.defs}</defs>\n` : ""}${scene.back}
</svg>
${scene.between ?? ""}${scene.front ? `<svg id="${p}-front" data-view style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"${scene.frontReadable ? "" : ' aria-hidden="true"'}>
${scene.front}
</svg>
` : ""}<div id="${p}-tags" aria-hidden="true" style="position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;overflow:hidden">
${scene.parts.map(([part]) => `<span id="${p}-t-${part}" class="tg" style="display:none"></span>`).join("")}
</div>
</div>
${scene.under ?? ""}<div id="${p}-layers" role="radiogroup" aria-label="Layer" style="display:flex;gap:4px;padding:3px;margin:8px 0 6px;border:1px solid var(--border);border-radius:10px">
<button type="button" id="${p}-l-every" role="radio" aria-checked="true" tabindex="0" data-layer="every" class="k-lay">Everyday</button>
<button type="button" id="${p}-l-real" role="radio" aria-checked="false" tabindex="-1" data-layer="real" class="k-lay">Real thing</button>
<button type="button" id="${p}-l-both" role="radio" aria-checked="false" tabindex="-1" data-layer="both" class="k-lay">Both</button>
</div>
<div id="${p}-chips" style="display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px">
${scene.parts.map(([part, name]) => `<button type="button" id="${p}-c-${part}" data-part="${part}" aria-pressed="false" class="k-chip">${name}</button>`).join("\n")}
</div>
<div id="${p}-panel" style="display:none;border:1px solid var(--border);border-radius:10px;padding:8px 12px;margin:0 0 6px;font-size:14px">
<strong id="${p}-pn" style="color:var(--text)"></strong>
<p id="${p}-pe" style="margin:2px 0 0"></p>
<p id="${p}-pr" style="margin:2px 0 0;color:var(--text)"></p>
<p id="${p}-ph" style="margin:2px 0 0;color:var(--bad-text)"></p>
</div>
${sliders}
<div style="display:flex;gap:8px;flex-wrap:wrap">
${scene.buttons.map(([b, text]) => `<button type="button" id="${p}-${b}" class="k-btn">${text}</button>`).join("\n")}
</div>
<p id="${p}-read" aria-live="polite" style="font-size:14px;color:var(--muted);margin:6px 0 0"></p>
${scene.after ?? ""}</div>
<script>
(function(){
${kit}
${live}
})();
</script>
`;
  const out = path.join(here, "..", "drawings", `${id}.html`);
  // Always LF: on a Windows checkout the shared CSS and kit come in with CRLF, git would store LF, and the studio keeps
  // its copy byte for byte, so mixed endings here would make the two repos hold different files.
  const small = html.replace(/ d="([MLZ][^"]*)"/g, (_, d) => ` d="${compact(d)}"`).replace(/\r\n?/g, "\n");
  writeFileSync(out, small);
  console.log(`wrote ${path.relative(process.cwd(), out)}: ${small.length} bytes`);
  return small;
}
