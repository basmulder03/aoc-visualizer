import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  read row and column                                  @start
  comment: the first 10 cells, to show the fill order
  value ← 20151125
  for each cell along the diagonals, up and right do
      write value, then value ← value × 252533
          mod 33554393                                 @fill
  d ← row + column - 1                                 @diagonal
  n ← d × (d - 1) div 2 + column                       @index
  e ← n - 1, b ← 252533, r ← 1                         @init
  while e > 0 do                                       @bit
      if e is odd then
          r ← r × b mod 33554393                       @multiply
      b ← b × b mod 33554393                           @square
      e ← e div 2                                      @halve
  return 20151125 × r mod 33554393                     @found
`;

export const part2 = pseudocode`
  comment: day 25 has no part 2
  comment: there is nothing to compute
  the story ends                                       @end
`;
