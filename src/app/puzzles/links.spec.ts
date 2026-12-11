/// <reference types="vite/client" />

import { inputUrl, puzzleUrl, solutionUrl } from './links';
import { puzzleIds } from './registry';

/** Every solver file in the repository, relative to this folder. */
const solvers = Object.keys(import.meta.glob('./*/day*/solver.ts'));

describe('puzzle links', () => {
  it.each(puzzleIds)('links to $year day $day and its input', ({ year, day }) => {
    expect(puzzleUrl(year, day)).toBe(`https://adventofcode.com/${year}/day/${day}`);
    expect(inputUrl(year, day)).toBe(`https://adventofcode.com/${year}/day/${day}/input`);
  });

  it.each(puzzleIds)('links to the TypeScript solution of $year day $day, which exists', ({ year, day }) => {
    const path = `${year}/day${String(day).padStart(2, '0')}/solver.ts`;
    expect(solutionUrl(year, day)).toBe(
      `https://github.com/basmulder03/aoc-visualizer/blob/main/src/app/puzzles/${path}`,
    );
    expect(solvers).toContain(`./${path}`);
  });
});
