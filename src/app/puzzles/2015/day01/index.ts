import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { ride } from './solver';
import { draw } from './view';

export const puzzle: Puzzle = {
  year: 2015,
  day: 1,
  title: 'Elevator instructions',
  example,
  parts: {
    1: { pseudocode: part1, solve: ride(false) },
    2: { pseudocode: part2, solve: ride(true) },
  },
  draw,
};
