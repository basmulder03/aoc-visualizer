import { Days } from '../puzzle';

/** The days of 2015 we have built. Each is downloaded only when first needed. */
export const days: Days = {
  1: { title: 'Elevator instructions', load: () => import('./day01') },
  2: { title: 'Wrapping presents', load: () => import('./day02') },
  3: { title: 'Deliveries on a grid', load: () => import('./day03') },
  4: { title: 'Mining with MD5', load: () => import('./day04') },
  5: { title: 'Naughty or nice strings', load: () => import('./day05') },
  6: { title: 'A grid of lights', load: () => import('./day06') },
  7: { title: 'Wires and gates', load: () => import('./day07') },
  8: { title: 'String literals', load: () => import('./day08') },
  9: { title: 'Routes between cities', load: () => import('./day09') },
  10: { title: 'Look and say', load: () => import('./day10') },
  11: { title: 'Password rotation', load: () => import('./day11') },
  12: { title: 'Sum the numbers', load: () => import('./day12') },
  13: { title: 'Seating arrangement', load: () => import('./day13') },
  14: { title: 'Reindeer race', load: () => import('./day14') },
  15: { title: 'Cookie recipe', load: () => import('./day15') },
  16: { title: 'Which Aunt Sue', load: () => import('./day16') },
  17: { title: 'Container combinations', load: () => import('./day17') },
  18: { title: 'Light animation', load: () => import('./day18') },
  19: { title: 'Medicine molecules', load: () => import('./day19') },
  20: { title: 'Presents for houses', load: () => import('./day20') },
  21: { title: 'RPG shop', load: () => import('./day21') },
  22: { title: 'Wizard duel', load: () => import('./day22') },
  23: { title: 'Turing lock', load: () => import('./day23') },
  24: { title: 'Balanced sleigh', load: () => import('./day24') },
};
