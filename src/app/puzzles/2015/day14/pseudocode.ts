import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- 0                                        @start
  for each reindeer r do
      cycles <- 2503 div (F + R)                   @measure
      left <- 2503 mod (F + R)
      d <- (cycles × F + min(left, F)) × speed
      best <- max(best, d)
  return best                                      @done
`;

export const part2 = pseudocode`
  d[r] <- 0 and points[r] <- 0 for each reindeer r @start
  for each second s from 1 to 2503 do
      for each reindeer r do
          if (s − 1) mod (F + R) < F then
              d[r] <- d[r] + speed                 @move
      lead <- largest d
      for each reindeer r with d[r] = lead do
          points[r] <- points[r] + 1               @award
  return largest points                            @done
`;
