import { Days } from '../puzzle';

/** The days of 2017 we have built. Each is downloaded only when first needed. */
export const days: Days = {
  1: { title: 'Digits that match around a ring', load: () => import('./day01') },
  2: { title: 'A checksum for each row of numbers', load: () => import('./day02') },
  3: { title: 'Numbers on a square spiral', load: () => import('./day03') },
  4: { title: 'Passphrases without repeats', load: () => import('./day04') },
  5: { title: 'Jumps that change as you take them', load: () => import('./day05') },
  6: { title: 'Sharing out blocks until it loops', load: () => import('./day06') },
  7: { title: 'A tower with one wrong weight', load: () => import('./day07') },
  8: { title: 'Registers that change on a condition', load: () => import('./day08') },
  9: { title: 'Groups in a stream full of garbage', load: () => import('./day09') },
  10: { title: 'Knots tied in a circle of numbers', load: () => import('./day10') },
  11: { title: 'A walk over hexagons', load: () => import('./day11') },
  12: { title: 'Programs that pass messages in groups', load: () => import('./day12') },
  13: { title: 'Slipping past sweeping scanners', load: () => import('./day13') },
  14: { title: 'Regions on a fragmented disk', load: () => import('./day14') },
  15: { title: 'Two generators that race to match', load: () => import('./day15') },
  16: { title: 'Programs that dance in a line', load: () => import('./day16') },
  17: { title: 'A spinlock that buffers values', load: () => import('./day17') },
  18: { title: 'Two programs that duet', load: () => import('./day18') },
  19: { title: 'A path through the tubes', load: () => import('./day19') },
  20: { title: 'A swarm of particles', load: () => import('./day20') },
  21: { title: 'Fractal art', load: () => import('./day21') },
  22: { title: 'A virus that wanders a grid', load: () => import('./day22') },
  23: { title: 'A coprocessor that counts composites', load: () => import('./day23') },
  24: { title: 'A bridge built from magnetic components', load: () => import('./day24') },
};
