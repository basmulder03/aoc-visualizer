import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { rooms } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 4,
  example,
  parts: {
    1: { pseudocode: part1, solve: rooms(1) },
    2: { pseudocode: part2, solve: rooms(2) },
  },
  draw,
};
