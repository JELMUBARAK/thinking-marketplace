# Unit NN: [Unit Name]

Branch: `feat/NN-unit-name`
Depends on: [unit numbers, or none]

## Goal

[One or two sentences: the concrete result of this unit.
Bad: "Create the auth pages."
Good: "Create sign-in and sign-up pages using Clerk components. Desktop has a two-panel layout and mobile shows the form only. Routes are protected with proxy.ts."]

## Design

[Visual or output decisions for this unit. Reference ui-context.md tokens or the Output contract.
Describe layout, responsiveness and output format. Leave nothing for the agent to guess.]

## Code or words

Every method step, rule or check this unit relies on or promises. Read the code before filling a row and cite the line.
A step the model is only asked to do in a prompt is "words only", however detailed the prompt. A step where code
bounds or checks a model's judgement is "partly": say what the model decides. Any "words only" or "partly" row goes at
the top of the gate report.

| Step or rule | Today | After this unit | Evidence (file:line) | Removal test, or what measures the model's part |
| ------------ | ----- | --------------- | -------------------- | ----------------------------------------------- |
| [step] | built in code / partly / words only | [same values] | [path:line] | [test name / test set / human check] |

## Implementation

### [Component / sub-section name]

[Exactly what to build and how.]

### [Next sub-section]

[Description.]

## Out of scope for this unit

- [Things this unit must NOT touch, even if they look related]

## Dependencies

- [package-name (reason)], or "None"

## Verify when done

Keep this list to about eight items. If it needs more, the unit is too big: split it in the build plan first.

- [ ] [Specific condition one]
- [ ] [Specific condition two]
- [ ] The verify command from architecture.md passes (paste its output)
- [ ] No invariant from architecture.md was broken
- [ ] Every row of the Code or words table is true of the built code (re-read the cited lines)
- [ ] Each removal test named above exists, passes, and was seen to fail with its guard switched off
- [ ] [Type checks from the type add-on in context/kit/, e.g. responsive at mobile and desktop / evals not worse
      than the previous version / pytest green]
