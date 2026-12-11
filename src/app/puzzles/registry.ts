import { example } from './2015/day01/example';
import { part1, part2 } from './2015/day01/pseudocode';
import { ride } from './2015/day01/solver';
import { draw } from './2015/day01/view';
import { Puzzle } from './puzzle';

export const puzzles: readonly Puzzle[] = [
  {
    year: 2015,
    day: 1,
    title: 'Elevator instructions',
    example,
    parts: {
      1: { pseudocode: part1, solve: ride(false) },
      2: { pseudocode: part2, solve: ride(true) },
    },
    draw,
  },
];

export function findPuzzle(year: number, day: number): Puzzle | undefined {
  return puzzles.find((puzzle) => puzzle.year === year && puzzle.day === day);
}
