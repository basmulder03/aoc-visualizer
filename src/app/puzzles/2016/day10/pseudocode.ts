import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  give each value chip to its bot
  ready <- queue of bots holding two       @start
  while ready is not empty do
      b <- next bot from ready             @take
      low, high <- b's chips, sorted
      if low = 17 and high = 61 then
          return b                         @done
      give low where b's rule says         @low
      give high where b's rule says        @high
      (a bot with two now joins ready)
`;

export const part2 = pseudocode`
  give each value chip to its bot
  ready <- queue of bots holding two       @start
  while ready is not empty do
      b <- next bot from ready             @take
      low, high <- b's chips, sorted
      give low where b's rule says         @low
      give high where b's rule says        @high
      (a bot with two now joins ready)
  return outputs 0 * 1 * 2                @done
`;
