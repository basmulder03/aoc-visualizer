import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { dragon } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 16,
  example,
  parts: {
    1: { pseudocode: part1, solve: dragon(1) },
    2: { pseudocode: part2, solve: dragon(2) },
  },
  draw,
};
