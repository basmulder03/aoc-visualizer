import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  a..h <- 0, pc <- 0, muls <- 0            @start
  while pc is inside the program do
      if the instruction is set X Y then
          X <- Y                           @set
      if the instruction is sub X Y then
          X <- X - Y                       @sub
      if the instruction is mul X Y then
          X <- X * Y, muls <- muls + 1     @mul
      if the instruction is jnz X Y and X != 0 then
          pc <- pc + Y                     @jump
      otherwise pc <- pc + 1
  return muls                              @done
`;

export const part2 = pseudocode`
  run the set-up with a <- 1, until      @setup
      the outer loop starts; read b, c
  step <- N of the last "sub b -N"       @stride
  h <- 0
  for each n from b to c by step do      @candidate
      d <- smallest divisor of n         @test
          with 2 <= d and d * d <= n
      if there is one then               @count
          h <- h + 1
  return h                               @done
`;
