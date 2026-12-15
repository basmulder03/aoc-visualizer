import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  ring <- [0], pos <- 0                  @start
  for each i from 1 to 2017 do
      pos <- (pos + step) mod |ring| + 1
      insert i into ring at pos          @insert
  return the value after 2017 in ring    @done
`;

export const part2 = pseudocode`
  pos <- 0, n <- 1, after <- none        @start
  while n <= 50000000 do
      k <- inserts before pos passes n   @skip
      pos <- pos + k * (step + 1)
      n <- n + k
      pos <- (pos + step) mod n + 1      @insert
      if pos = 1 then
          after <- n                     @found
      n <- n + 1
  return after                           @done
`;
