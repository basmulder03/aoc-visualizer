import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { toggling } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 23,
  example,
  parts: {
    1: { pseudocode: part1, solve: toggling(1) },
    2: { pseudocode: part2, solve: toggling(2) },
  },
  draw,
};
