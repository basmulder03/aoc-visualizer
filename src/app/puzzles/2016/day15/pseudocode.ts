import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  t ← 0, step ← 1                                @start
  for each disc i = 1, 2, …, from the top do
      n, p ← its positions, its position at time 0
      while (p + t + i) mod n ≠ 0 do
          t ← t + step                           @wait
          if n / gcd(step, n) moves were made then
              fail: no time works
      step ← lcm(step, n)                        @align
  return t                                       @done
`;

export const part2 = pseudocode`
  t ← 0, step ← 1                                @start
  add a last disc: 11 positions, at 0
  for each disc i = 1, 2, …, from the top do
      n, p ← its positions, its position at time 0
      while (p + t + i) mod n ≠ 0 do
          t ← t + step                           @wait
          if n / gcd(step, n) moves were made then
              fail: no time works
      step ← lcm(step, n)                        @align
  return t                                       @done
`;
