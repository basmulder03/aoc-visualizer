import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { decompress } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 9,
  example,
  parts: {
    1: { pseudocode: part1, solve: decompress(1) },
    2: { pseudocode: part2, solve: decompress(2) },
  },
  draw,
};
