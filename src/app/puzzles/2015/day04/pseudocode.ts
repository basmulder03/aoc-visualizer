import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- 0                                           @start
  for each n in 1, 2, 3, … do                         @next
      digest <- MD5(key followed by n)                @hash
      zeros <- leading "0"s in digest                 @count
      if zeros > best then
          best <- zeros                               @best
      if zeros >= 5 then
          return n                                    @done
`;

export const part2 = pseudocode`
  best <- 0                                           @start
  for each n in 1, 2, 3, … do                         @next
      digest <- MD5(key followed by n)                @hash
      zeros <- leading "0"s in digest                 @count
      if zeros > best then
          best <- zeros                               @best
      if zeros >= 6 then
          return n                                    @done
`;
