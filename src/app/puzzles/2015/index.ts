import { Days } from '../puzzle';

/** The days of 2015 we have built. Each is downloaded only when first needed. */
export const days: Days = {
  1: { title: 'Elevator instructions', load: () => import('./day01') },
  3: { title: 'Deliveries on a grid', load: () => import('./day03') },
  6: { title: 'A grid of lights', load: () => import('./day06') },
};
