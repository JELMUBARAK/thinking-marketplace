# Build Plan

Approved at STEPS.md Step 8 on: [date]. No code is written before this date.

## Stages

Fill this in only if the project is built in stages. Plan the current stage to unit level; list later stages as one
line per intended unit. Each stage ends with an acceptance unit.

| Stage | Goal | Finished when (where the bars are defined) | Status |
| ----- | ---- | ------------------------------------------ | ------ |
| [v0] | [one sentence] | [e.g. the v0 column of the metrics table in architecture.md] | current |
| [v1] | [one sentence] | [...] | not planned yet |

## Unit rules

- Each unit produces **one visible result you can check**.
- Each unit stays within **one system boundary**.
- A unit can be finished in **one focused session**.
- Install dependencies **just in time**, in the unit that first needs them.
- Merge units that are always done together. Merge units that have no result of their own.
- Split a unit that crosses more than one boundary or needs more than about eight "Verify when done" items.
- The last unit of a stage is its **acceptance unit**: it builds nothing and checks the stage's bars.

## Ordering rules

1. Dependencies first
2. Security and access before the features they protect
3. Backend before UI wiring
4. UI shells with placeholder data before real data
5. Packages installed only when first needed
6. The budget guard before any unit that makes a paid call

## Units

| #  | Unit | Builds (the result you can see) | Depends on | Status |
| -- | ---- | ------------------------------- | ---------- | ------ |
| 01 | [name] | [what it produces] | none | not started |
| 02 | [name] | [what it produces] | 01 | not started |
| 03 | [name] | [what it produces] | 01, 02 | not started |

## Code or words

Every method step the product promises, and whether code makes it happen. Read the code before filling a row.

| Step | Today | Moved into code by | Removal test (code rows) | What measures the model's part (partly rows) | Or why code cannot apply |
| ---- | ----- | ------------------ | ------------------------ | -------------------------------------------- | ------------------------ |
| [step] | built in code / partly / words only | [unit] | [the test that fails if this code is deleted] | [test set or human check] | [reason] |

- **Built in code:** code makes it happen, and a named test fails if that code is removed.
- **Partly:** code bounds or checks a judgement that a model makes. Say what the model decides and what measures it.
- **Words only:** the step exists only as an instruction in a prompt.

Status values: `not started`, `spec written`, `spec approved`, `in progress`, `verifying`, `complete`.
