import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  sort the ranges by start
  a ← 0                           @start
  for each range lo–hi do         @read
      if lo > a then stop         @gap
      a ← max(a, hi + 1)          @raise
  if a < 2^32 then return a       @done
  return none                     @none
`;

export const part2 = pseudocode`
  sort the ranges by start
  a ← 0, n ← 0                    @start
  for each range lo–hi do         @read
      if lo > a then
          n ← n + lo − a          @gap
      a ← max(a, hi + 1)          @raise
  return n + 2^32 − a             @done
`;
