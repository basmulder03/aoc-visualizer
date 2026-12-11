export function puzzleUrl(year: number, day: number): string {
  return `https://adventofcode.com/${year}/day/${day}`;
}

export function inputUrl(year: number, day: number): string {
  return `${puzzleUrl(year, day)}/input`;
}

/** The folder of a day in the repository, as `src/app/puzzles/<year>/dayNN`. */
function dayPath(year: number, day: number): string {
  return `${year}/day${String(day).padStart(2, '0')}`;
}

export function solutionUrl(year: number, day: number): string {
  return `https://github.com/basmulder03/aoc-visualizer/blob/main/src/app/puzzles/${dayPath(year, day)}/solver.ts`;
}
