import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { disk } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 14,
  example,
  parts: {
    1: { pseudocode: part1, solve: disk(1) },
    2: { pseudocode: part2, solve: disk(2) },
  },
  draw,
};
