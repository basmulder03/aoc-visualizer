import { Puzzle } from '../../puzzle';
import { example } from './example';
import { part1, part2 } from './pseudocode';
import { countComposites, countMuls } from './solver';
import { draw } from './view';

export const puzzle: Omit<Puzzle, 'title'> = {
  year: 2017,
  day: 23,
  example,
  parts: {
    1: { pseudocode: part1, solve: countMuls },
    2: { pseudocode: part2, solve: countComposites },
  },
  draw,
};
