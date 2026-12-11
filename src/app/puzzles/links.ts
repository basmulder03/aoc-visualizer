export function puzzleUrl(year: number, day: number): string {
  return `https://adventofcode.com/${year}/day/${day}`;
}

export function inputUrl(year: number, day: number): string {
  return `${puzzleUrl(year, day)}/input`;
}
