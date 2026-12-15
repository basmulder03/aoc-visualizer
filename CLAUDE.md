# aoc-visualizer

A static site on GitHub Pages with a visualisation for every Advent of Code puzzle, both parts. 2015 first, then the other years.

## Decisions
- TypeScript, no backend. Solutions are written fresh in TypeScript and should be efficient.
- Speed: each solver finishes within about 15 s on a real-size input (AoC says every puzzle has such a
  solution on ten-year-old hardware) and is reasonably optimised, not the fastest possible. Where brute force
  is not the efficient way, use the more elaborate algorithm, since the site shows the nicer way. Keep
  animations responsive on big inputs.
- Split screen. Left: language-neutral pseudocode of the algorithm (not the TypeScript source), with the
  executing line highlighted like a debugger and the key variables shown. Right: an animation of what happens.
- Playback: play, pause, step forward and back, configurable speed.
- ASCII art is the default style; a puzzle may use something else where it explains better.
- Animations show what the algorithm really does (cells visited, checks made, boxes moving). The steps come
  from the running solver, not from a separate script.
- Input: a made-up example by default. The user can paste their own input; it is cached in the browser
  (per year and day) and used by default from then on. Link to the puzzle's input page.
- No session cookie: adventofcode.com sends no CORS headers, and we run no proxy.

## Code layout
- Each day is `src/app/puzzles/<year>/dayNN/`: `solver.ts` (the algorithm only, readable, close to the
  pseudocode), `pseudocode.ts`, `view.ts` (its animation), `example.ts`, `solver.spec.ts`.
- Steps refer to pseudocode lines by name, not number. There is one solver, which drives the animation.
- Move code to `shared/algorithms` or `shared/renderers` only once a second day needs it.

## UI
- Pseudocode is academic style, so readers can use it as a reference for the algorithm: assignment `←`,
  equality `=`, `for each … do`, `if … then`, indentation for blocks.
- Default speed follows the input size: slow enough to follow the first loop iterations, then faster, so a
  real input (about 7000 characters) finishes in about 45 seconds. Kinds of step may take different time.
  Show an ETA that follows the speed control; the user can override the speed.
- Theme: system (default), light or dark, remembered in the browser.
- Code-editor look (monospace, line gutter, clear current line), the ASCII animation as the centrepiece,
  good on phone and desktop.
- Puzzle picker is an advent calendar: year tabs above a grid of days, unbuilt days dimmed. 2015-2024 have
  25 days, 2025 onwards 12.
- 2015 day 1 lift: up and down arrows, each shown only while the lift moves that way; at high speed they
  follow the overall direction so they do not flicker.

## Rules (public repository)
- Never commit puzzle text or real puzzle inputs. Write our own examples and our own descriptions.
- Values and tables that the puzzle gives identically to everybody may be hard-coded.
- Anything specific to a user's account (inputs, boss stats and so on) must come from the input box and is
  never committed.
- If a value cannot be confirmed identical for everyone, leave it input-based and open an issue labelled
  `question`.
- No puzzle text and no example lists.
- Never put the session cookie, puzzle pages, real inputs or accepted answers in a repository or any output; the check tool lives in `/home/dev/aoc-tools`, its cache in `/home/dev/aoc-cache`; the check tool must always be run with `--hide-values`.

## Stack
- Node 26 (LTS), pinned in `.nvmrc`.
- Latest stable Angular (22.x) via Angular CLI: standalone components, signals, zoneless. Vitest for tests.
- TypeScript 6.0 (Angular does not support 7 yet).
- Newest ECMAScript the toolchain supports: ES2026 where stable, else ES2025. Currently ES2025, because
  TypeScript 6.0 rejects ES2026 as `target` and `lib`.
- The user will soon work with Angular: keep code idiomatic and current.
- Solvers are plain TypeScript without Angular imports and run in a web worker.
- Animations are ASCII in `<pre>`, canvas for big grids. The split screen is plain CSS grid.

## Requirements for later work
- Every day/part view links to its puzzle (`https://adventofcode.com/<year>/day/<day>`) and its input page
  (`https://adventofcode.com/<year>/day/<day>/input`), built from the selected year and day, with a test
  over every registered puzzle.

## Commands
- `npm ci` install, `npm start` dev server, `npm test` tests (runs once), `npm run build` production build
  (base href `/aoc-visualizer/`, for GitHub Pages).
