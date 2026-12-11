import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { medicine } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 19,
  example,
  parts: {
    1: { pseudocode: part1, solve: medicine(1) },
    2: { pseudocode: part2, solve: medicine(2) },
  },
  draw,
};
