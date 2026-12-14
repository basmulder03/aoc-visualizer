import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { groups } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 12,
  example,
  parts: {
    1: { pseudocode: part1, solve: groups(1) },
    2: { pseudocode: part2, solve: groups(2) },
  },
  draw,
};
