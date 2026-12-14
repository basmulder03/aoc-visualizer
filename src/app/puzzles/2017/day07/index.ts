import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { tower } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 7,
  example,
  parts: {
    1: { pseudocode: part1, solve: tower(1) },
    2: { pseudocode: part2, solve: tower(2) },
  },
  draw,
};
