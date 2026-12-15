import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { checksum } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 25,
  example,
  parts: {
    1: { pseudocode: part1, solve: checksum(1) },
    2: { pseudocode: part2, solve: checksum(2) },
  },
  draw,
};
