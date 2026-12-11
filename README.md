# aoc-visualizer

Step through the ideas behind Advent of Code puzzles: pseudocode with a debugger on the left, an animation on the right.

Unofficial fan project, not affiliated with Advent of Code.

## Development

Needs Node 24.

```bash
npm ci          # install
npm start       # dev server on http://localhost:4200/
npm test        # run the tests once
npm run build   # production build in dist/
```

## Adding a day

1. Create `src/app/puzzles/<year>/dayNN/index.ts` exporting a `Puzzle`: title, our own example input, and
   pseudocode plus a solver for both parts. A solver is a generator that yields a `Step` (0-based pseudocode
   line, key variables, what to draw) and returns the answer. It must be deterministic and free of Angular.
2. Add it to `puzzles` in `src/app/puzzles/registry.ts`. The picker and links follow from that.
3. Draw it: `app.ts` only handles day 1's `FloorView` so far, so give your view its own `kind`.
4. Test the answers in a `.spec.ts` next to the solver. Never commit puzzle text or real inputs.
