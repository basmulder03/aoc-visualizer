import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { blocklist } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 20,
  example,
  parts: {
    1: { pseudocode: part1, solve: blocklist(1) },
    2: { pseudocode: part2, solve: blocklist(2) },
  },
  draw,
};
