import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { balance } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 24,
  example,
  parts: {
    1: { pseudocode: part1, solve: balance(1) },
    2: { pseudocode: part2, solve: balance(2) },
  },
  draw,
};
