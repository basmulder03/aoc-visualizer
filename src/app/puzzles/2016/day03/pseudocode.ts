import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  count <- 0                                       @start
  for each line in input do
      a, b, c <- the numbers of the line, sorted
      if a + b > c then                            @check
          count <- count + 1                       @count
  return count                                     @done
`;

export const part2 = pseudocode`
  count <- 0                                       @start
  for each block of 3 lines in input do            @block
      for each column of the block do
          a, b, c <- the numbers of the column, sorted
          if a + b > c then                        @check
              count <- count + 1                   @count
  return count                                     @done
`;
