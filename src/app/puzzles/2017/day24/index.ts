import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { longest, strongest } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 24,
  example,
  parts: {
    1: { pseudocode: part1, solve: strongest },
    2: { pseudocode: part2, solve: longest },
  },
  draw,
};
