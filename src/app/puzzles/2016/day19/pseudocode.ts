import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  n ← the number of elves
  w ← 1        (a lone elf wins)     @start
  for m = 2, 3, …, min(n, 27) do
      elf 1 takes from seat 2; in the
      m − 1 left, elf 3 starts
      w ← w + 2                      @shift
      if w > m then w ← w − m        @wrap
  p ← 1
  while 2p ≤ n do
      p ← 2p                         @power
  r ← n − p
  return 2r + 1                      @done
`;

export const part2 = pseudocode`
  n ← the number of elves
  w ← 1        (a lone elf wins)     @start
  for m = 2, 3, …, min(n, 27) do
      elf 1 takes from the seat
      across, h ← 1 + floor(m / 2);
      in the m − 1 left, elf 2 starts
      w ← w + 1                      @shift
      if w ≥ h then w ← w + 1        @skip
      if w > m then w ← w − m        @wrap
  p ← 1
  while 3p < n do
      p ← 3p                         @power
  if n = 1 then return 1             @one
  r ← n − p
  if r ≤ p then return r             @low
  return 2r − p                      @high
`;
