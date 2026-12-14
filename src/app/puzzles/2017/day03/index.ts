import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { spiral } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 3,
  example,
  parts: {
    1: { pseudocode: part1, solve: spiral(1) },
    2: { pseudocode: part2, solve: spiral(2) },
  },
  draw,
};
