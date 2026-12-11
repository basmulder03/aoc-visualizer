# aoc-visualizer

A static site on GitHub Pages with a visualisation for every Advent of Code puzzle, both parts. 2015 first, then the other years.

## Decisions
- TypeScript, no backend. Solutions are written fresh in TypeScript and should be efficient.
- Split screen. Left: language-neutral pseudocode of the algorithm (not the TypeScript source), with the
  executing line highlighted like a debugger and the key variables shown. Right: an animation of what happens.
- Playback: play, pause, step forward and back, configurable speed.
- ASCII art is the default style; a puzzle may use something else where it explains better.
- Animations show what the algorithm really does (cells visited, checks made, boxes moving). The steps come
  from the running solver, not from a separate script.
- Input: a made-up example by default. The user can paste their own input; it is cached in the browser
  (per year and day) and used by default from then on. Link to the puzzle's input page.
- No session cookie: adventofcode.com sends no CORS headers, and we run no proxy.

## Rules (public repository)
- Never commit puzzle text or real puzzle inputs. Write our own examples and our own descriptions.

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
