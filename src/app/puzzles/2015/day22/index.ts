import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { duel } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 22,
  example,
  parts: {
    1: { pseudocode: part1, solve: duel(1) },
    2: { pseudocode: part2, solve: duel(2) },
  },
  draw,
};
