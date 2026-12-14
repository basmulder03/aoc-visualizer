import { Days } from '../puzzle';

/** The days of 2016 we have built. Each is downloaded only when first needed. */
export const days: Days = {
  1: { title: 'Walking the city blocks', load: () => import('./day01') },
  2: { title: 'Fingers on a keypad', load: () => import('./day02') },
  3: { title: 'Sides that close up', load: () => import('./day03') },
  4: { title: 'Rooms behind a checksum', load: () => import('./day04') },
  5: { title: 'A password from hashes', load: () => import('./day05') },
  6: { title: 'A message read column by column', load: () => import('./day06') },
  7: { title: 'Patterns inside and outside brackets', load: () => import('./day07') },
  8: { title: 'Letters on a tiny screen', load: () => import('./day08') },
  9: { title: 'Lengths without unpacking', load: () => import('./day09') },
  10: { title: 'Bots passing numbered chips', load: () => import('./day10') },
  11: { title: 'A lift full of fragile chips', load: () => import('./day11') },
  12: { title: 'A tiny computer with four registers', load: () => import('./day12') },
  13: { title: 'A maze made from a number', load: () => import('./day13') },
  14: { title: 'Keys hidden among hashes', load: () => import('./day14') },
  15: { title: 'A capsule through turning discs', load: () => import('./day15') },
  16: { title: 'A disk filled by a dragon curve', load: () => import('./day16') },
  17: { title: 'Doors that lock themselves', load: () => import('./day17') },
  18: { title: 'Traps spreading row by row', load: () => import('./day18') },
  19: { title: 'Presents around a circle', load: () => import('./day19') },
  20: { title: 'Gaps in a list of blocked ranges', load: () => import('./day20') },
  21: { title: 'A word shuffled letter by letter', load: () => import('./day21') },
  22: { title: 'Data carried across a grid', load: () => import('./day22') },
  23: { title: 'A computer that rewrites itself', load: () => import('./day23') },
  24: { title: 'The shortest round through the ducts', load: () => import('./day24') },
};
