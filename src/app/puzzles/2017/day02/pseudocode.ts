import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  total <- 0                   @start
  for each row do              @row
      low <- first of row
      high <- first of row
      for each x in row do
          low <- min(low, x)   @scan
          high <- max(high, x)
      add high - low to total  @add
  return total                 @done
`;

export const part2 = pseudocode`
  total <- 0                   @start
  for each row do              @row
      s <- row, sorted         @sort
      for each a <= b in s do
          if a divides b then  @try
              q <- b / a       @found
      add q to total           @add
  return total                 @done
`;
