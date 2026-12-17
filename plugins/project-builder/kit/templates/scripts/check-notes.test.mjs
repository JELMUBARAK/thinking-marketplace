// Tests for check-notes.mjs. Run: node --test scripts/check-notes.test.mjs   (Node's built-in runner; nothing to install.)
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkNotes, readNotes } from "./check-notes.mjs";

const units = (...rows) =>
  ["## Units", "", "| # | Unit | Builds | Depends on | Status |", "| -- | ---- | ------ | ---------- | ------ |", ...rows].join(
    "\n",
  );
const unit = (id, depends, status) => `| ${id} | \`unit-${id}\` | a result | ${depends} | ${status} |`;

const codeOrWords = (...rows) =>
  [
    "## Code or words",
    "",
    "| Step | Today | Moved into code by | Removal test (code rows) | What measures the model's part (partly rows) | Or why code cannot apply |",
    "| ---- | ----- | ------------------ | ------------------------ | -------------------------------------------- | ------------------------ |",
    ...rows,
  ].join("\n");

const tracker = (next, nextUp) =>
  `# Progress Tracker\n\n## Resume here\n\nWhere we are.\n\n**Next:** ${next}\n\n## Current Phase\n\n## Next Up\n\n${nextUp}\n\n## Open Questions\n`;

const lapses = (...rows) =>
  [
    "# Lapses",
    "",
    "| Date | Unit | Lapse | Caught by | Cause | Fix | Fix type |",
    "| ---- | ---- | ----- | --------- | ----- | --- | -------- |",
    ...rows,
  ].join("\n");

const notes = ({ plan, next = "build it", nextUp, specFiles = [], log = lapses() }) => ({
  plan,
  tracker: tracker(next, nextUp),
  lapses: log,
  specFiles,
});

const problems = (input) => checkNotes(notes(input)).problems;

describe("plain unit IDs (as before 1.7)", () => {
  const plan = units(unit("01", "none", "complete"), unit("02", "01", "spec approved"), unit("03", "01, 02", "not started"));
  const specFiles = ["02-thing.md"];

  it("passes notes that agree", () => {
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- 02, 03", next: "build 02 on feat/02-thing" }), []);
  });

  it("finds a missing spec, a left-out unit, a wrong order and a finished unit in Next", () => {
    assert.deepEqual(problems({ plan, nextUp: "- 03 then 02", next: "redo 01" }), [
      "context/specs/00-build-plan.md: unit 02 is \"spec approved\" but context/specs/02-*.md is missing",
      "context/progress-tracker.md: **Next:** names unit 01, which the build plan marks complete",
      "context/progress-tracker.md: Next Up lists unit 03 before 02, which it depends on",
    ]);
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- 02" }), [
      "context/progress-tracker.md: Next Up leaves out unit 03 (name each unit; no ranges)",
    ]);
  });

  it("reads both ends of a range in Next, but not dates", () => {
    assert.equal(problems({ plan, specFiles, nextUp: "- 02, 03", next: "check 01-03" }).length, 1);
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- 02, 03", next: "on 2026-01-01" }), []);
  });

  it("counts lapses and rejects an unknown fix type", () => {
    const log = lapses("| 2026-12-17 | 01 | A slip | me | haste | a test | test |", "| 2026-12-17 | 02 | Other | me | c | f | wish |");
    const result = checkNotes(notes({ plan, specFiles, nextUp: "- 02, 03", log }));
    assert.deepEqual(result.problems, [
      'context/lapses.md: line 6 has the unknown fix type "wish" (script, test, hook, rule or none (reason))',
    ]);
    assert.ok(result.summary.includes("  01: 1 lapses, 1 with a script, test or hook fix"));
  });
});

describe("stage-prefixed unit IDs (1.7)", () => {
  const plan = units(
    unit("V0-01", "none", "complete"),
    unit("V0-08", "V0-01", "spec approved"),
    unit("V0-08b", "V0-08", "not started"),
    unit("V1-12", "V0-08b", "not started"),
  );
  const specFiles = ["V0-08-ingest.md"];

  it("passes notes that agree, with a branch name in Next", () => {
    assert.deepEqual(
      problems({ plan, specFiles, nextUp: "- V0-08, V0-08b, V1-12", next: "build on feat/V0-08-ingest" }),
      [],
    );
  });

  it("finds the spec by its prefixed number", () => {
    assert.deepEqual(problems({ plan, nextUp: "- V0-08, V0-08b, V1-12" }), [
      'context/specs/00-build-plan.md: unit V0-08 is "spec approved" but context/specs/V0-08-*.md is missing',
    ]);
  });

  it("does not take V0-08 for V0-08b, and follows prefixed dependencies", () => {
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- V0-08, V1-12" }), [
      "context/progress-tracker.md: Next Up leaves out unit V0-08b (name each unit; no ranges)",
    ]);
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- V0-08, V1-12, V0-08b" }), [
      "context/progress-tracker.md: Next Up lists unit V1-12 before V0-08b, which it depends on",
    ]);
  });

  it("finds a finished unit named in Next, also as the end of a range", () => {
    assert.deepEqual(problems({ plan, specFiles, nextUp: "- V0-08, V0-08b, V1-12", next: "recheck V0-01" }), [
      "context/progress-tracker.md: **Next:** names unit V0-01, which the build plan marks complete",
    ]);
    assert.equal(problems({ plan, specFiles, nextUp: "- V0-08, V0-08b, V1-12", next: "V0-08b-V0-01" }).length, 1);
  });
});

describe("Code or words table (1.7)", () => {
  const base = units(unit("01", "none", "not started"));
  const check = (...rows) => problems({ plan: `${base}\n\n${codeOrWords(...rows)}`, nextUp: "- 01" });

  it("passes filled rows and words-only rows", () => {
    assert.deepEqual(
      check(
        "| Dates counted | built in code | 01 | dates.test: fails without parseDate | | |",
        "| Answer graded | partly | 01 | | practice set, 50 questions | |",
        "| Tone | words only | | | | a prompt choice |",
      ),
      [],
    );
  });

  it("fails a code row with no removal test and a partly row with no measure", () => {
    assert.deepEqual(check("| Dates counted | Built in code | 01 | - | | |", "| Answer graded | partly | 01 | | | |"), [
      'context/specs/00-build-plan.md: Code or words row "Dates counted" is "Built in code" but its removal test cell is empty',
      'context/specs/00-build-plan.md: Code or words row "Answer graded" is "partly" but its measure cell is empty',
    ]);
  });

  it("fails a code row in an old table that has no removal-test column", () => {
    const old = ["## Code or words", "", "| Step | Today | Moved into code by |", "| -- | -- | -- |", "| Dates | built in code | 01 |"];
    assert.equal(problems({ plan: `${base}\n\n${old.join("\n")}`, nextUp: "- 01" }).length, 1);
  });
});

describe("the notes beside this script (in the kit: the empty templates)", () => {
  it("pass the check", () => {
    const root = fileURLToPath(new URL("..", import.meta.url));
    assert.deepEqual(checkNotes(readNotes(root)).problems, []);
  });
});
