import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  target <- 150 (25 for a list of five containers)  @start
  count <- 0
  procedure fill(i, sum)
      if sum = target then
          count <- count + 1                       @found
          return
      if sum > target or i > number of containers then
          return
      fill(i + 1, sum + size[i])                   take container i
      fill(i + 1, sum)                             leave it out
  fill(1, 0)
  return count                                     @done
`;

export const part2 = pseudocode`
  target <- 150 (25 for a list of five containers)  @start
  fewest <- none, atFewest <- 0
  procedure fill(i, sum, used)
      if sum = target then
          if fewest is none or used < fewest then
              fewest <- used, atFewest <- 1        @found
          else if used = fewest then
              atFewest <- atFewest + 1
          return
      if sum > target or i > number of containers then
          return
      fill(i + 1, sum + size[i], used + 1)         take container i
      fill(i + 1, sum, used)                       leave it out
  fill(1, 0, 0)
  return atFewest                                  @done
`;
