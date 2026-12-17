# Project Build Steps

**Version:** 1.7
**Status:** APPROVED by the user on 2026-11-22 (v1.0–v1.3), 2026-11-26 (v1.3.1) and 2026-11-29 (v1.4, v1.5), 2026-12-04 (v1.6) and 2026-12-17 (v1.7).

This is the standard procedure for building any project: a web app, a Claude skill or plugin, an AI pipeline or research project, or a Python tool.
Claude follows these steps **in order and word for word**. It does not skip, merge or reorder steps.
**Every project follows every step, whatever its size. There is no shortened route.** The only way to change
this is to edit this file (see "Changing this standard").

---

## The gate rule

Every step ends at a **GATE**. At a gate, Claude:

1. Shows what it produced (the file, or a short summary with a link to it).
2. Lists anything it assumed or could not decide.
3. **Stops and waits.** It moves on only after the user gives a plain "OK" or "approved".
   Feedback means: revise, then show it again at the same gate.

Silence, "looks interesting" or a question is **not** approval.

---

## Phase 1: Plan (no code)

### Step 0: Set up
- Agree on the project **name** and **type** (`web-app`, `claude-plugin`, `ai-pipeline` or `python-tool`).
  A project can combine types (for example a web app with an AI pipeline). If so, use every type that applies.
- Agree on the **unit ID format**: plain numbers (`01`, `02`) or, for a project built in stages, a stage prefix
  (`V0-01`, `V1-01`). The notes check accepts both; its tests cover each (`node --test scripts/check-notes.test.mjs`
  in the project, or `templates/scripts/` in project-kit). Any other format needs the check changed first.
- Create the project folder and run `git init`.
- Copy from project-kit into the project:
  - `templates/CLAUDE.md` → project root (rename to `AGENTS.md` if the agent or framework uses that name)
  - `templates/context/` → `context/`
  - `templates/scripts/check-notes.mjs` → `scripts/` (the notes check; it needs Node, whatever the project type)
  - `STEPS.md`, `prompts/generate-files.md` and `types/<type>.md` (each type used) → `context/kit/`.
    This pins the project to this version of the standard, so it never depends on the kit changing later.
- Fill in the project name, type and STEPS version at the top of `CLAUDE.md`.
- From here on, "STEPS.md", "the prompts" and "the type add-on" mean the copies in `context/kit/`.
- Open `context/kit/<type>.md`. It lists what to add to each context file for that type.
- **GATE:** confirm name, type, folder and unit ID format.

### Step 1: Idea conversation
- Claude asks **one question at a time** (prompt: `context/kit/generate-files.md` → "Idea conversation").
- Claude pushes back on vague answers.
- **Starting from a roadmap or brief.** If the user brings a written roadmap, Claude reads it first, maps it to the
  Readiness checklist, and shows the map: each checklist item marked *answered*, *proposed* (a default nobody confirmed)
  or *open*. Claude then asks only about the proposed and open items, still one at a time. The roadmap is an input:
  once the Step 8 gate is passed it is frozen, and the context files are the only source of truth.
- Keep going until every item in the **Readiness checklist** (bottom of this file) has a clear answer.
- Claude writes the answers into `context/_planning-notes.md`. This file is the input for Steps 2–7.
  Keep it in the project permanently as the record of why things were decided.
- **GATE:** user confirms the planning notes are complete and correct.

### Step 2: `context/project-overview.md`
- Fill it from the planning notes using the template and the type add-on.
- Goals must be measurable. Success criteria must be checkable ("a user can X"), not "works well".
- Record under "Learning from use" what the product learns from use and who approves a change.
- **GATE**

### Step 3: `context/architecture.md`
- Must include: stack table, system boundaries (real folder names), storage model, access model, the
  **verify command**, and **at least 4 invariants**, written as rules.
- If the product runs a method (steps, checks, scoring) through a model, say for each step whether **code makes it
  happen**, it is **partly** code (code bounds or checks a judgement the model makes), or it is **only words in a
  prompt**. Words only and partly are allowed, but they are said plainly here, not found later. Every *partly* step
  names what measures the model's part (a test set, a human check).
- **One home for every number.** A threshold, budget, size or acceptance bar is defined in exactly one context file.
  Every other place refers to it and does not repeat the value.
- **Paid calls.** If the project calls a paid API, the architecture names one budget guard that every paid call goes
  through, and an invariant says so.
- **GATE**

### Step 4: `context/ui-context.md`
- **Projects with a UI:** colour tokens, typography, radius, component library, layouts, icons.
- **Projects without a UI:** fill in the **Output contract** section instead (the exact format of the replies, cards,
  run records or CLI output).
- **Products that answer through a model** (with or without a UI): also fill in the **Allowed and not allowed** table
  in Part B, and list every state an answer can end in (for example answered, partial, not covered, error).
- **GATE**

### Step 5: `context/code-standards.md`
- **GATE**

### Step 6: `context/ai-workflow-rules.md`
- **GATE**

### Step 7: `context/progress-tracker.md` and `CLAUDE.md`
- Tracker: fill in Current Phase, Current Goal and Resume here.
- `CLAUDE.md`: check that the file list matches the files that actually exist.
- **GATE**

### Step 7b: Conflict check
- A **fresh session or sub-agent that has not seen the planning conversation** reads every context file and the
  planning notes, and lists: contradictions between files, a number defined in more than one place, a promise in the
  overview with no home in the architecture, a dependency that points forward, and anything a builder would have to guess.
  (Prompt: `context/kit/generate-files.md` → "Conflict check".)
- Claude fixes each finding in the file that owns it, or records why it stands, in `context/_planning-notes.md`.
- **GATE:** the user sees the list and what was done with each item.

### Step 8: Build plan, `context/specs/00-build-plan.md`
- **Stages.** A project too large to plan in one pass is split into stages (for example v0, v1, v2). Each stage has a
  goal, its own unit list and one **acceptance unit** at the end that builds nothing and checks the stage's bars. Only
  the **current stage** is planned to unit level. Later stages are listed as one line per intended unit and are planned
  in full, back at this step, when their turn comes. A small project is one stage.
- Break the project into **units** (rules in the template). Order them by:
  1. dependencies first
  2. security before features
  3. backend before UI wiring
  4. shells before real data
  5. install packages only in the unit that first needs them
  6. the budget guard before any unit that makes a paid call
- Check each unit: does everything it depends on exist in an earlier unit? Are two neighbouring units always
  done together? If so, merge them.
- **Size check.** A unit that crosses more than one system boundary, or would need more than about eight
  "Verify when done" items, is split.
- Under the units, add a **Code or words** table: every method step the product promises, marked built in code,
  partly, or words only, and the unit that moves it into code (or why code cannot apply). Every *built in code* row
  names its **removal test**: a test that fails if that code is deleted. Every *partly* row names what measures the
  model's part. Show the table at this gate, before any paid test is planned.
- List every unit by number under **Next Up** in the tracker, in the order it will be built. Keep that list current
  whenever units are added, moved or finished.
- **GATE.** **No code is written before this gate is passed.**

---

## Phase 2: Build (one unit at a time)

### Step 9: Unit loop (repeat for every unit in the build plan)

**9a. Spec.** Write `context/specs/NN-unit-name.md` from `_spec-template.md`. If anything is unclear,
ask before writing. Fill its **Code or words** table from the code: cite file:line for what exists today; for code this
unit will add, name the planned file, and add the line at 9c once it is built. Put any step that stays words
only or partly at the top of the gate report. Repeat the size check from Step 8: if the spec has grown past it, stop
and split the unit in the build plan first.
**GATE**

**9b. Implement.** Mark the unit "In progress" in the tracker. Create the branch `feat/NN-unit-name`.
Build **exactly** what the spec says. Nothing more, nothing less, and no "while I'm here" changes.

**9c. Verify.** Run the **verify command** from `architecture.md`. Tick every item in the spec's
"Verify when done" list. Report each item as passed or failed, with the real output for any failure. Run each removal
test named in the spec and report it by name. Fill in the file:line for code that 9a named as planned.

**9d. User check.** **GATE.** The user tries it and confirms.

**9e. Close.**
- Mark the unit Complete in the tracker, update Resume here and take the unit off Next Up.
- Update any context file the unit changed.
- Add this unit's lapses (mistakes made while building it) to `context/lapses.md`, each with the strongest fix
  that fits: a script, then a test, then a hook, and only last a written rule. A unit with none gets a `none` row.
- Run `node scripts/check-notes.mjs`, fix what it reports, and tell the user the lapse counts. If the count has not
  fallen over three units, say so plainly.
- Commit on the unit's own branch `feat/NN-unit-name`. **Push or merge only when the user asks.**

**9f. Stage acceptance.** The last unit of a stage is its acceptance unit. It builds nothing, so it replaces 9b and
9c with this step and comes **before** 9d and 9e. It runs the stage's acceptance checks as the architecture defines
them and reports every bar as met or missed, with the real numbers. A missed bar is fixed through ordinary units
(added to the plan and to Next Up before it), while the acceptance unit stays open; then acceptance is run again.
**GATE.** The acceptance unit is closed at 9e only when every bar is met, and the next stage is planned (back to
Step 8) only after that.

### Step 10: When something is wrong or Claude is stuck
1. Use the correction prompt. Name the element, then write `Expected: <spec>` and `Current: <built>`, and fix only that.
2. If the **same problem fails twice**, stop patching. Claude explains what it thinks the cause is and
   proposes a change to the spec. **GATE.** Then rebuild from the corrected spec.
3. If the problem shows that a context file is wrong (architecture, scope, standards), fix that file first. **GATE.**

### Step 11: Starting a new session
Claude reads `CLAUDE.md`, then all the context files, then the tracker's **Resume here** line. It states in one line where the project stands and what comes next. **GATE** before continuing.

---

## Changing this standard
- Change it only in project-kit. Increase the version number at the top and add a line to the change log below.
- Re-sync the plugin copy: run `sync.ps1` in project-kit.
- Projects already in progress keep the version they started with, unless the user says to upgrade.

## Readiness checklist (Step 1 must answer all of these)

**Product**
- What does it do, in one sentence?
- Who is the main user, and what do they need?
- What is the step-by-step flow, from start to the first useful result?
- What are the 3 most important features of version 1?
- What is explicitly out of scope?

**Technical**
- What is the full stack, and why was each part chosen?
- Where does data live (database, files, cache, run records)?
- How do sign-in and access work (or "none")?
- Which folder owns which job?
- What rules must the code never break?
- What is the **verify command** (what proves a unit works)?

**Design / output**
- UI projects: visual language, component library, layout.
- Projects without a UI: the exact output format.

**Learning**
- What does it learn from use, and who approves a change? ("Nothing" is a valid answer.)

**Process**
- What are the major features, broken into buildable units?
- Is the project built in stages? If so, what is each stage's goal and what proves it is finished?
- In what order?
- What does "done" look like for each?

**Limits** (pipelines and paid APIs)
- Budget per run, time limits, and where secrets live.
- Which single piece of code enforces the budget, and which unit builds it.

## Change log
- 1.7 (2026-12-17): stages with an acceptance unit and gate (Step 8, 9f); Step 1 can start from a roadmap,
  which is frozen after Step 8; a conflict check by a fresh session before the build plan (Step 7b); Code or words
  gains *partly* (with what measures it) and a removal test for every code row; one home for every number; the budget
  guard is built before any paid call; a size check for units; an Allowed and not allowed table for products that
  answer through a model; unit IDs may carry a stage prefix. ai-pipeline add-on: test-set rules. Made from the
  lessons of planning the Daleel project.
- 1.6 (2026-12-04): a Code or words table at architecture (Step 3), the build plan (Step 8) and every spec (9a): each
  method step is marked built in code, partly or words only, so a words-only step is said at planning, not found
  after paid tests.
- 1.5 (2026-11-29): the notes check also holds the tracker's Next Up list to the build plan: every unfinished unit,
  no finished one, none before a unit it depends on. Set up at Step 8 and kept current at 9e.
- 1.4 (2026-11-29): the build learns from its mistakes: a lapse log (`context/lapses.md`) and a notes check
  (`scripts/check-notes.mjs`), both set up at Step 0 and used at every unit close (9e). New Readiness item and
  overview section: what the product learns from use, and who approves a change.
- 1.3.1 (2026-11-26): prompts/generate-files.md: the type add-on path is `context/kit/<type>.md`, where Step 0
  puts it (was `types/<type>.md`). No steps, gates or prompt behaviour changed.
- 1.3 (2026-11-22): python-tool add-on: install packages only into a project `.venv`, never globally.
- 1.2 (2026-11-22): Strict reading: removed "unless the user says so" so steps can never be skipped
  within a project. Only editing this file changes the procedure.
- 1.1 (2026-11-22): Step 0 also copies STEPS.md, the prompts and the type add-on into
  `context/kit/`, so each project carries its own pinned copy of the standard. No steps or gates changed.
- 1.0 (2026-11-22): Approved by the user.
- 0.1 (review 1): planning notes kept permanently; one branch per unit, push or merge only on request;
  every project follows every step.
- 0.1: First draft, made from the JavaScript Mastery Six-File Context System. Covers 4 project types, a gate after every step, a "when stuck" rule and session resume.
