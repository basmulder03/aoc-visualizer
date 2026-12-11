import { day201501 } from './2015/day01';
import { Puzzle } from './puzzle';

export const puzzles: readonly Puzzle[] = [day201501];

export function findPuzzle(year: number, day: number): Puzzle | undefined {
  return puzzles.find((puzzle) => puzzle.year === year && puzzle.day === day);
}
