import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  add loop: inc x, dec y, jnz y -2
      (x ≠ y; inc or dec first)
  a, b, c, d <- 0, 0, 0, 0               @start
  pc <- 0
  while pc is inside the program do
      if add loop at pc and y > 0 then
          x <- x + y, y <- 0              @add
          pc <- pc + 3
      else run the instruction at pc:
          cpy v r: r <- v                @cpy
          inc r:   r <- r + 1            @inc
          dec r:   r <- r - 1            @dec
          jnz v n: if v ≠ 0, jump by n   @jnz
          if no jump, pc <- pc + 1
  return a                               @done
`;

export const part2 = pseudocode`
  add loop: inc x, dec y, jnz y -2
      (x ≠ y; inc or dec first)
  a, b, c, d <- 0, 0, 1, 0               @start
  pc <- 0
  while pc is inside the program do
      if add loop at pc and y > 0 then
          x <- x + y, y <- 0              @add
          pc <- pc + 3
      else run the instruction at pc:
          cpy v r: r <- v                @cpy
          inc r:   r <- r + 1            @inc
          dec r:   r <- r - 1            @dec
          jnz v n: if v ≠ 0, jump by n   @jnz
          if no jump, pc <- pc + 1
  return a                               @done
`;
