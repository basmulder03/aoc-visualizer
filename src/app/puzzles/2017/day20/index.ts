import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { nearest, collide } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 20,
  example,
  parts: {
    1: { pseudocode: part1, solve: nearest },
    2: { pseudocode: part2, solve: collide },
  },
  draw,
};
