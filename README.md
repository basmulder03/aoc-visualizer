# aoc-visualizer

Step through the ideas behind Advent of Code puzzles: pseudocode with a debugger on the left, an animation on the right.

Unofficial fan project, not affiliated with Advent of Code.

## Planned

Not built yet:

- A playback speed chosen from the size of your input (slow at first, then faster), with the time left. You can override it.
- Light, dark or system theme, remembered.
- A code-editor look with the ASCII animation as the centrepiece, on phone and desktop.
- An advent-calendar picker: a tab per year and a grid of days, with the days not built yet dimmed.
- Day 1's lift showing an up or down arrow while it moves.

## Development

Needs Node 26.

```bash
npm ci          # install
npm start       # dev server on http://localhost:4200/
npm test        # run the tests once
npm run build   # production build in dist/
```

## Adding a day

Each day is a folder, `src/app/puzzles/<year>/dayNN/`:

| File             | Contents |
| ---------------- | -------- |
| `solver.ts`      | The algorithm only, without Angular: a deterministic generator that yields a `Step` (pseudocode line name, key variables, what to draw) and returns the answer. It drives the animation, so there is no second copy. Runs in the web worker. |
| `pseudocode.ts`  | The pseudocode lines, each with a name. Steps refer to these names, and the compiler checks them. |
| `view.ts`        | `draw`, which turns a step into the animation's `Frame`. Plain TypeScript, runs on the main thread. |
| `example.ts`     | Our own example input. |
| `solver.spec.ts` | Tests of the answers and steps. |

Then add the puzzle to `puzzles` in `src/app/puzzles/registry.ts`. The picker and links follow from that.
Code moves to `shared/algorithms` or `shared/renderers` only once a second day needs it.
Never commit puzzle text or real inputs.
