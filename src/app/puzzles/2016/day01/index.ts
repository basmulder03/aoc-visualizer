import { Puzzle } from '../../puzzle';
import { generator } from './generator';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { walk } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 1,
  example,
  generator,
  parts: {
    1: { pseudocode: part1, solve: walk(1) },
    2: { pseudocode: part2, solve: walk(2) },
  },
  draw,
};
