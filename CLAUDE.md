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

## Later slices (not yet implemented)
- Every day/part view links to its puzzle (https://adventofcode.com/<year>/day/<day>) and input page (https://adventofcode.com/<year>/day/<day>/input), built from the selected year and day, with a test over every registered puzzle.

## Commands
- `npm ci` installs the locked dependencies.
- `npm run dev` starts the dev server; `npm run preview` serves the build.
- `npm test` runs Vitest once; `npm run build` runs `tsc --noEmit` then `vite build`.
- No Node on the host: run them in Docker, e.g. `docker run --rm -v "$PWD":/app -w /app node:22 sh -c 'npm ci && npm test && npm run build'`.
