import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { literals } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 8,
  example,
  parts: {
    1: { pseudocode: part1, solve: literals(1) },
    2: { pseudocode: part2, solve: literals(2) },
  },
  draw,
};
