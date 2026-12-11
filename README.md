# aoc-visualizer

Step through the ideas behind Advent of Code puzzles: pseudocode with a debugger on the left, an animation on the right.

Unofficial fan project, not affiliated with Advent of Code.

## Picking a puzzle

The picker is an advent calendar: a tab per year (from 2015; the current year appears in December) above a grid of its days, 25 up to 2024
and 12 from 2025. Days not built yet are dimmed. Looking at another year keeps the current puzzle open
until you pick a day. A day is downloaded when first picked; if that fails, Retry reloads the page.

## Playback speed

By default (Auto) the speed follows the size of the run: the first steps play at 3 per second, then it
speeds up so that even a long input finishes in about 45 seconds. Short runs stay slow. The time left is
shown next to the controls. You can pick a fixed speed instead, and go back to Auto at any time.

## Lift arrows

In 2015 day 1 an arrow above or below the lift shows which way it is moving. At higher speeds it shows
the overall direction, turning only once the lift has clearly changed course.

## Look and theme

The pseudocode looks like a code editor, with line numbers and the current line highlighted, next to a
large ASCII animation. On a narrow screen the animation moves above the code. The theme follows your
system by default; you can pick light or dark instead, and the browser remembers it.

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
| `pseudocode.ts`  | The pseudocode of each part, written with the `pseudocode` template (below). |
| `view.ts`        | `draw`, which turns a step into the animation's `Frame`: ASCII panels, or an image shown on a canvas for big grids. Plain TypeScript, runs on the main thread. |
| `example.ts`     | Our own example input. |
| `solver.spec.ts` | Tests of the answers and steps. |
| `index.ts`       | Exports the day's `puzzle` (typed `Omit<Puzzle, 'title'>`): year, day, and the above put together. |

The title is not in the day's folder. Add it to the year's map in `src/app/puzzles/<year>/index.ts`, next to
the lazy import, so the calendar can show it without loading the day:

```ts
  3: { title: 'Deliveries on a grid', load: () => import('./day03') },
```

Pseudocode reads as it appears on screen, with each line's step name in the margin:

```ts
export const part1 = pseudocode`
  floor <- 0                    @start
  for each c in input do        @read
      if c = "(" then           @check
          floor <- floor + 1    @goUp
      else
          floor <- floor - 1    @goDown
  return floor                  @done
`;
```

`<-` shows as `←`, the common indentation is removed, and keywords are styled. `@name` is hidden; a
step's `line` refers to it. It is optional, but must be unique within a part. `registry.spec.ts` checks
this and that every step's name exists; if a day's example misses a branch, add an input there.

Then add one line to the year's map, `src/app/puzzles/<year>/index.ts`, e.g.
`7: { title: 'Wires and gates', load: () => import('./day07') },`. The picker and links follow from that. Don't import a day from shared
code, or it joins the initial download. A new year's map also goes in `src/app/puzzles/registry.ts`.
Code moves to `shared/algorithms` or `shared/renderers` only once a second day needs it.
Never commit puzzle text or real inputs.
