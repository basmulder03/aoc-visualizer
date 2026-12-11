import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { deliver } from './solver';
import { draw } from './view';

export const puzzle: Puzzle = {
  year: 2015,
  day: 3,
  title: 'Deliveries on a grid',
  example,
  parts: {
    1: { pseudocode: part1, solve: deliver(1) },
    2: { pseudocode: part2, solve: deliver(2) },
  },
  draw,
};
