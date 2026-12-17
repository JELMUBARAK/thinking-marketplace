# Type add-on: ai-pipeline

Use this for multi-stage AI pipelines, research engines and experiments (like analogy-engine runs).

## architecture.md: add
- **Stack rows:** Models (which model runs each stage), External APIs, Orchestrator, Stage scripts,
  Run records, Eval / scoring.
- **Pipeline stages:** a table of each stage with its input, output, model, and expected calls, time and cost.
- **Data:** where inputs come from, where run records go, and which data is **hidden** (test sets the
  pipeline must not see).
- **Budget:** maximum cost and time per run, and what to do if a run goes over. One budget guard wraps every paid
  call; it is built before the first unit that spends money, reserves cost before a call and records it after.
- **Evidence chain** (products that answer from sources): for each kind of evidence, say whether it is original text
  or machine output (transcript, OCR, AI description), and how the user is told.
- **Verify command:** run the eval on the **held-out test set** and report the score, the cost and the time,
  e.g. `python scripts/eval.py --out runs <cases>`. Treat one run as noisy; state the expected spread.
- **Example invariants:**
  - The orchestrator and the author never read hidden questions or the scorer's grids.
  - Nothing is tuned after a test-set run. Fixes are made on the practice set only.
  - Every run writes a record in one fixed format.
  - Keys come from environment variables and are never printed or committed.
  - Every paid call goes through the budget guard.
  - The coding agent never reads the held-out set; held-out reports are totals only.

## Test sets (architecture.md, Eval / scoring)
- **Two sets:** practice (for tuning) and held-out (for judging a stage). State the size of each.
- **Counts per category.** List the question categories and a minimum count for each. A category judged on fewer
  than 10 questions states its bar as a count ("9 of 10"), never as a percentage.
- **Include the hard cases:** questions the data cannot answer, near-misses (right topic, no answer), and any
  category where one failure is unacceptable.
- **Stop conditions.** Name the failures that fail a stage on their own, whatever the average score.
- **Held-out reports show totals only.** The coding agent never opens the held-out set or a per-question held-out
  result. A person may see it only to write it and to judge answers.
- **A used held-out set is spent.** After a failed acceptance run it joins the practice set and a new held-out set
  is written.
- **Guard against answering less.** Track refusals and withheld answers beside accuracy, and give them a bar in the
  acceptance table: a refusal on a question the data can answer counts as a failure (or set a minimum share of
  answerable questions answered). A refusal on a question the data cannot answer is correct. Reporting the count is
  not enough: without a bar, the pipeline can score well by answering fewer questions.
- **One acceptance table.** Every bar lives in one table in `architecture.md`; specs refer to it.
- Results on material the author wrote prove the mechanism, not real-world performance. Say which one a stage proves.

## ui-context.md
- Use **Part B:** run-record schema, the summary shown to the user, and the card or report format.

## code-standards.md: add
- One stage, one script, with a clear input and output file.
- Make outputs reproducible: record the model, the prompt version and any seed in each run record.
- Python stdlib HTTP over SDKs where the sandbox (`python -I`) can't see installed packages.

## Spec "Verify when done": add
- [ ] Test-set score reported with cost and time
- [ ] Run record matches the schema
- [ ] No hidden data leaked into any stage that must not see it
- [ ] Refusals and withheld answers reported beside the score, and within their bar
- [ ] No stop condition was hit (list them, each with its count)
