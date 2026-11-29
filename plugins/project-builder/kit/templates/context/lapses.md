# Lapse log

One line for every mistake in the build, newest last. Each gets the strongest fix that fits, in this order: `script`,
then `test`, then `hook`, then `rule` (which says why nothing stronger fits). `none (reason)` is for a lapse that
needs no new fix. A unit that closes with no lapses gets one row with `none` in Lapse.

`node scripts/check-notes.mjs` checks the table and counts lapses per unit.

| Date | Unit | Lapse | Caught by | Cause | Fix | Fix type |
| ---- | ---- | ----- | --------- | ----- | --- | -------- |
