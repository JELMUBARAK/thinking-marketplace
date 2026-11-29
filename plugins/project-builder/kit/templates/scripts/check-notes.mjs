// Checks that the project notes agree with each other, and counts the lapses per unit (project-kit 1.4).
// Run: node scripts/check-notes.mjs, at every unit close. Add it to the verify command so CI runs it too.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TRACKER = "context/progress-tracker.md";
const PLAN = "context/specs/00-build-plan.md";
const LAPSES = "context/lapses.md";

export const RESUME_LIMIT = 1200;
const STATUSES = ["not started", "spec written", "spec approved", "in progress", "verifying", "complete"];
const NEEDS_SPEC = ["spec written", "spec approved", "in progress", "verifying"];
const ACTIVE = ["in progress", "verifying"];
const FIX_TYPE = /^(script|test|hook|rule|none \(.+\))$/;
const CHECK_TYPES = ["script", "test", "hook"];
const LAPSE_HEADER = ["Date", "Unit", "Lapse", "Caught by", "Cause", "Fix", "Fix type"].join("|");

/** The lines under a `## ` heading, up to the next one; null when the heading is missing. */
function section(text, heading) {
  const lines = text.split(/\r?\n/);
  const start = lines.indexOf(`## ${heading}`);
  if (start < 0) return null;
  const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
  return lines.slice(start + 1, end < 0 ? undefined : end);
}

/** A table row's cells, or null for any other line. `\|` is a pipe inside a cell. */
function cells(line) {
  const row = line.trim();
  if (!row.startsWith("|")) return null;
  return row
    .replace(/^\||(?<!\\)\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim());
}

const isDivider = (row) => row.every((cell) => /^:?-+:?$/.test(cell));

function planUnits(plan, specFiles, problems) {
  const units = [];
  for (const line of section(plan, "Units") ?? []) {
    const row = cells(line);
    if (!row || isDivider(row) || row[0] === "#") continue;
    const [id] = row;
    const status = row.at(-1) ?? "";
    const depends = (row.at(-2) ?? "").match(/\b\d{2}[a-z]?\b/g) ?? [];
    units.push({ id, status, depends });
    if (!STATUSES.includes(status)) problems.push(`${PLAN}: unit ${id} has the unknown status "${status}"`);
    // By number only: the Unit cell may be a display name rather than the file's slug.
    if (NEEDS_SPEC.includes(status) && !specFiles.some((file) => file.startsWith(`${id}-`) && file.endsWith(".md"))) {
      problems.push(`${PLAN}: unit ${id} is "${status}" but context/specs/${id}-*.md is missing`);
    }
  }
  if (units.length === 0) problems.push(`${PLAN}: no unit rows found under "## Units"`);
  const active = units.filter((unit) => ACTIVE.includes(unit.status));
  if (active.length > 1) {
    problems.push(`${PLAN}: more than one unit is in progress or verifying (${active.map((u) => u.id).join(", ")})`);
  }
  return units;
}

/** The id on its own: not part of a price, a date, a version or a longer id. */
const unitPattern = (id) => new RegExp(`(?<![\\w.$-])${id}(?![\\w-]|\\.\\d)`);

/** Dates and clock times are not unit ids; a branch such as feat/03-name names its unit. */
const withoutNoise = (text) =>
  text.replace(/\d{4}-\d{2}-\d{2}|\b\d{1,2}:\d{2}\b/g, " ").replace(/\bfeat\/(\d{2}[a-z]?)-[\w-]+/g, " $1 ");

/** Next Up names every unfinished unit by number, in an order that respects the plan's dependencies. */
function checkNextUp(tracker, units, problems) {
  const lines = section(tracker, "Next Up");
  if (!lines) {
    problems.push(`${TRACKER}: the "## Next Up" section is missing`);
    return;
  }
  const text = withoutNoise(lines.join("\n"));
  const places = new Map(units.map(({ id }) => [id, text.search(unitPattern(id))]));
  const open = new Set(units.filter((unit) => unit.status !== "complete").map((unit) => unit.id));
  for (const { id, depends } of units) {
    const place = places.get(id);
    if (!open.has(id)) {
      if (place >= 0) problems.push(`${TRACKER}: Next Up lists unit ${id}, which the build plan marks complete`);
      continue;
    }
    if (place < 0) {
      problems.push(`${TRACKER}: Next Up leaves out unit ${id} (name each unit; no ranges)`);
      continue;
    }
    for (const needed of depends) {
      if (open.has(needed) && places.get(needed) > place) {
        problems.push(`${TRACKER}: Next Up lists unit ${id} before ${needed}, which it depends on`);
      }
    }
  }
}

function checkResume(tracker, units, problems) {
  const lines = section(tracker, "Resume here");
  if (!lines) {
    problems.push(`${TRACKER}: the "## Resume here" section is missing`);
    return;
  }
  const resume = lines.join("\n").trim();
  if (resume.length > RESUME_LIMIT) {
    problems.push(
      `${TRACKER}: Resume here is ${resume.length} characters, over ${RESUME_LIMIT}; move older history to context/progress-archive.md`,
    );
  }
  const parts = resume.split("**Next:**");
  if (parts.length !== 2) {
    problems.push(`${TRACKER}: Resume here needs exactly one **Next:**, found ${parts.length - 1}`);
    return;
  }
  // Both ends of a range such as 09c-09h are units.
  const next = withoutNoise(parts[1].split(/\n\s*\n/)[0]).replace(/\b(\d{2}[a-z]?)-(?=\d{2}[a-z]?\b)/g, "$1 ");
  for (const { id, status } of units) {
    if (status === "complete" && unitPattern(id).test(next)) {
      problems.push(`${TRACKER}: **Next:** names unit ${id}, which the build plan marks complete`);
    }
  }
}

function lapseRows(lapses, problems) {
  const rows = [];
  let seenHeader = false;
  lapses.split(/\r?\n/).forEach((line, index) => {
    const row = cells(line);
    if (!row || isDivider(row)) return;
    if (row.join("|") === LAPSE_HEADER) {
      seenHeader = true;
      return;
    }
    const where = `${LAPSES}: line ${index + 1}`;
    if (row.length !== 7 || row.some((cell) => cell === "")) {
      problems.push(`${where} needs seven filled cells`);
      return;
    }
    const [, unit, lapse, , , , fixType] = row;
    if (!FIX_TYPE.test(fixType)) {
      problems.push(`${where} has the unknown fix type "${fixType}" (script, test, hook, rule or none (reason))`);
    }
    rows.push({ unit, lapse, fixType });
  });
  if (!seenHeader) problems.push(`${LAPSES}: no lapse table header (Date, Unit, Lapse, Caught by, Cause, Fix, Fix type)`);
  return rows;
}

/** Lapses for the last five units in the log, by each unit's newest row. A `none` lapse counts as zero. */
function measure(rows) {
  const units = new Map();
  for (const { unit, lapse, fixType } of rows) {
    const count = units.get(unit) ?? { unit, lapses: 0, checks: 0 };
    if (lapse.toLowerCase() !== "none") {
      count.lapses += 1;
      if (CHECK_TYPES.includes(fixType)) count.checks += 1;
    }
    units.delete(unit);
    units.set(unit, count);
  }
  return [...units.values()].slice(-5);
}

function summaryLines(counts) {
  const lines = ["Lapses per unit (last five):"];
  for (const { unit, lapses, checks } of counts) {
    lines.push(`  ${unit}: ${lapses} lapses, ${checks} with a script, test or hook fix`);
  }
  const three = counts.slice(-3);
  if (three.length === 3 && three[2].lapses > 0 && three[2].lapses >= three[0].lapses) {
    lines.push("The count has not fallen over three units: tell the owner.");
  }
  return lines;
}

/**
 * @param {{ tracker: string, plan: string, lapses: string, specFiles: string[] }} notes
 * @returns {{ problems: string[], summary: string[] }}
 */
export function checkNotes({ tracker, plan, lapses, specFiles }) {
  /** @type {string[]} */
  const problems = [];
  const units = planUnits(plan, specFiles, problems);
  checkResume(tracker, units, problems);
  checkNextUp(tracker, units, problems);
  const rows = lapseRows(lapses, problems);
  return { problems, summary: summaryLines(measure(rows)) };
}

/**
 * Reads the notes from a project folder. A missing file reads as empty, so its own rule reports it.
 * @param {string} root
 */
export function readNotes(root) {
  const read = (path) => {
    try {
      return readFileSync(resolve(root, path), "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return "";
      throw error;
    }
  };
  return {
    tracker: read(TRACKER),
    plan: read(PLAN),
    lapses: read(LAPSES),
    specFiles: readdirSync(resolve(root, "context/specs")),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const { problems, summary } = checkNotes(readNotes(fileURLToPath(new URL("..", import.meta.url))));
  console.log(summary.join("\n"));
  if (problems.length > 0) {
    console.error(problems.map((problem) => `check:notes: ${problem}`).join("\n"));
    process.exit(1);
  }
  console.log("check:notes: the notes agree.");
}
