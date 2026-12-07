// The builder stops on drawing mistakes it used to pass silently (14h). Needs the anatomy kit (as any build does), so
// it runs on a build machine, not in CI:  node --test plugins/analogy-engine/tests/scene-build.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { compact, writeScene } from "../scripts/scene-build.mjs";

test("compact refuses a command with more than one coordinate pair", () => {
  assert.throws(() => compact("M0 0L1 1 2 2"), /one coordinate pair/);
  assert.throws(() => compact("M0 0 5 5"), /one coordinate pair/);
  assert.throws(() => compact("M0 0L1"), /one coordinate pair/);
});

test("compact still writes one-pair paths short", () => {
  assert.equal(compact("M1 2L3 4Z"), "M1 2l2 2z");
});

test("a part in the aria-hidden front layer stops the build", () => {
  const front = '<g id="x-p-a" data-part="a" tabindex="0" role="button"></g>';
  assert.throws(() => writeScene({ id: "never-written", prefix: "x", front }), /aria-hidden/);
});
