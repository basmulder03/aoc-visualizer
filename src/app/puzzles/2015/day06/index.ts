import { Puzzle } from '../../puzzle';
import { example } from './example';
import { generator } from './generator';
import { part1, part2 } from './pseudocode';
import { lights } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2015,
  day: 6,
  example,
  parts: {
    1: { pseudocode: part1, solve: lights(1) },
    2: { pseudocode: part2, solve: lights(2) },
  },
  draw,
  generator,
};
