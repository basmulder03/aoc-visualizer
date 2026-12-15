import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  line <- "abcdefghijklmnop"     @start
  for each move in input do
      if move is a spin sN then
          move last N to front   @spin
      if move is xA/B then
          swap positions A, B    @exchange
      if move is pX/Y then
          swap programs X, Y     @partner
  return line                    @done
`;

export const part2 = pseudocode`
  line <- "abcdefghijklmnop"     @start
  seen <- empty map, n <- 0
  while line is not in seen do   @check
      seen[line] <- n            @remember
      line <- dance(line)        @dance
      n <- n + 1
  cycle <- n - seen[line]        @cycle
  left <- (10^9 - n) mod cycle   @jump
  repeat left times do
      line <- dance(line)        @finish
  return line                    @done
`;
