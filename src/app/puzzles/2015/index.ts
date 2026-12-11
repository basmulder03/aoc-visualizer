import { Days } from '../puzzle';

/** The days of 2015 we have built. Each is downloaded only when first needed. */
export const days: Days = {
  1: () => import('./day01'),
  3: () => import('./day03'),
  6: () => import('./day06'),
};
