import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { race } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 14,
  example,
  parts: {
    1: { pseudocode: part1, solve: race(1) },
    2: { pseudocode: part2, solve: race(2) },
  },
  draw,
};
