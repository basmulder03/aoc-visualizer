import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { ducts } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 24,
  example,
  parts: {
    1: { pseudocode: part1, solve: ducts(1) },
    2: { pseudocode: part2, solve: ducts(2) },
  },
  draw,
};
