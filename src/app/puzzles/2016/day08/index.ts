import { Puzzle } from '../../puzzle';
import { example } from './example';
import { generator } from './generator';
import { part1, part2 } from './pseudocode';
import { display } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2016,
  day: 8,
  example,
  generator,
  parts: {
    1: { pseudocode: part1, solve: display(1) },
    2: { pseudocode: part2, solve: display(2) },
  },
  draw,
};
