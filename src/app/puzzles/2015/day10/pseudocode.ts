import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  s <- the digits of the input                          @start
  for round <- 1 to 40 do
      t <- empty sequence
      for each run of equal digits in s do
          n <- length of the run, d <- its digit        @read
          append n, then d, to t                        @write
      s <- t                                            @next
  return length of s                                    @done
`;

export const part2 = pseudocode`
  s <- the digits of the input                          @start
  for round <- 1 to 50 do
      t <- empty sequence
      for each run of equal digits in s do
          n <- length of the run, d <- its digit        @read
          append n, then d, to t                        @write
      s <- t                                            @next
  return length of s                                    @done
`;
