import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { shop } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 21,
  example,
  parts: {
    1: { pseudocode: part1, solve: shop(1) },
    2: { pseudocode: part2, solve: shop(2) },
  },
  draw,
};
