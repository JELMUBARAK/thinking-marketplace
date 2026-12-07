# Analogy engine

Turns an abstract concept into an everyday-machine analogy, states where it breaks, and tests it blind on hidden what-if questions.

## Install

```
claude plugin marketplace update thinking-tools
claude plugin install analogy-engine@thinking-tools
```

## Use in a chat

```
/analogy-engine:transform entropy
/analogy-engine:transform inflation sense: consumer prices
```

Files go to `analogy-runs/` in the folder you started Claude in. Open `<concept>.card.html` for the learner card: the analogy, how it lines up, and where it breaks, with no scores. To redraw a card from a record: `python scripts/render_card.py <folder> <concept>`.

Machines with a live scene are listed in `drawings/index.json` (chain of people, leaky bucket, thermostat, queue, random sharing of tokens, kitchen sink, auction market). Each entry is keyed by the scene id: `{ file, name, keys, parts, drawnFor, about }`, where `keys` are the machine-name fragments it serves, `parts` the ids of its tappable parts, `drawnFor` the concepts it has real-thing art for and `about` an object `{ changes, shows, breaks }` for the matcher: three short phrases of at most 25 words each, saying what the learner can change, what visibly happens and where the comparison breaks (the studio prints them as "The learner can change …. It shows …. Where it breaks: …."). Add one as an HTML fragment in `drawings/`; see Scenes below. About 3 agent calls and $0.80 per concept.

## Scenes

A scene is one HTML fragment with one root `<div id="prefix">`, an SVG, controls, one result line and exactly one `<script>` with no attributes. Rules:

- Drawn at real size: the `viewBox` is the width the drawing gets, redrawn on resize; wide layout from 560px, narrow below. No text under 12px and none outside its shape from 300px to 600px.
- Controls are HTML: sliders 44px tall with a label and value, a Play / Pause button at least 44x88px whose label says the state (no `aria-pressed`: a screen reader would say "Pause, pressed"). Sliders use the card's `--node-line` as accent colour, and give `aria-valuetext` where the value has a unit.
- The result line is `aria-live="polite"` and changes on a slider move, a button press or on settling, never on each frame.
- Only the card's colour tokens; `--back` for lines only.
- No `fetch`, `XMLHttpRequest`, `eval`, `new Function`, `setInterval`, `import`, inline handlers or external files. Every id starts with the scene's prefix.
- Starts paused on a still frame that already teaches something. Motion uses `requestAnimationFrame` stepped by elapsed time (at most 0.1 s); random behaviour uses a fixed seed.
- Pauses when off screen or the tab is hidden. With reduced motion the button reads "Show result" and jumps to the settled state.
- No key may match two machines in `references/machines.md`.
- Scenes with parts (the sink, `scripts/build_sink.mjs`): each part is an SVG group with `data-part`, focusable, with a chip under the scene; the card passes labels as `<script type="application/json" id="<scene id>-data">`, written with `textContent` only. Layers: Everyday, Real thing, Both. The layer switch is one tab stop: the arrow keys move between layers, Home and End go to the first and last. A part that is not drawn at the moment leaves the tab order and takes no taps (`K.hide`); its chip still works. Code copied from elsewhere keeps its licence in `drawings/licences/`.

## Eval runs (scores that count)

A chat run reads that folder's `CLAUDE.md` and project memory, which can bias it. For scores you want to trust, use the eval script. It runs each concept in a clean temporary folder and copies the results into one folder:

```
python scripts/eval.py --out C:\path\to\analogy-runs entropy "immune system" p-value
```

Options: `--budget 4` (USD cap per concept), `--model sonnet`, `--one-at-a-time`, `--dry-run`. It prints a table of cost, outcome and test score. Check the records with `python evals/check.py <out folder>`.
