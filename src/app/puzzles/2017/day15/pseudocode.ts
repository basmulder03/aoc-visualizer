import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  a, b <- the two start numbers
  hits <- 0, M <- 2147483647     @start
  repeat 40000000 times do
      a <- a·16807 mod M         @genA
      b <- b·48271 mod M         @genB
      if a, b agree in the
        lowest 16 bits then
          hits <- hits + 1       @compare
  return hits                    @done
`;

export const part2 = pseudocode`
  a, b <- the two start numbers
  hits <- 0                      @start
  repeat 5000000 times do
      a <- next value of A       @genA
      while a mod 4 ≠ 0 do
          a <- next value of A   @skipA
      b <- next value of B       @genB
      while b mod 8 ≠ 0 do
          b <- next value of B   @skipB
      if a, b agree in the
        lowest 16 bits then
          hits <- hits + 1       @compare
  return hits                    @done
`;
