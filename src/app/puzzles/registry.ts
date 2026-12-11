import { example } from './2015/day01/example';
import { part1, part2 } from './2015/day01/pseudocode';
import { ride } from './2015/day01/solver';
import { draw } from './2015/day01/view';
import { example as example3 } from './2015/day03/example';
import { part1 as day3part1, part2 as day3part2 } from './2015/day03/pseudocode';
import { deliver } from './2015/day03/solver';
import { draw as draw3 } from './2015/day03/view';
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
  {
    year: 2015,
    day: 3,
    title: 'Deliveries on a grid',
    example: example3,
    parts: {
      1: { pseudocode: day3part1, solve: deliver(1) },
      2: { pseudocode: day3part2, solve: deliver(2) },
    },
    draw: draw3,
  },
];

export function findPuzzle(year: number, day: number): Puzzle | undefined {
  return puzzles.find((puzzle) => puzzle.year === year && puzzle.day === day);
}
