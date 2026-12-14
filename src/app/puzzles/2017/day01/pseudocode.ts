import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  d <- the digits of the input  @start
  n <- length of d
  sum <- 0
  for i <- 0 to n - 1 do
      j <- (i + 1) mod n
      if d[i] = d[j] then       @check
          sum <- sum + d[i]     @add
  return sum                    @done
`;

export const part2 = pseudocode`
  d <- the digits of the input  @start
  n <- length of d, even
  sum <- 0
  for i <- 0 to n - 1 do
      j <- (i + n / 2) mod n
      if d[i] = d[j] then       @check
          sum <- sum + d[i]     @add
  return sum                    @done
`;
