import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { knot } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 10,
  example,
  parts: {
    1: { pseudocode: part1, solve: knot(1) },
    2: { pseudocode: part2, solve: knot(2) },
  },
  draw,
};
