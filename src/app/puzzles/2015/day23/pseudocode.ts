import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  a, b, pc <- 0, 0, 0                               @start
  while 0 <= pc < number of instructions do
      look at the instruction at pc, and
      hlf r:    r <- r div 2, pc <- pc + 1          @hlf
      tpl r:    r <- 3 * r, pc <- pc + 1            @tpl
      inc r:    r <- r + 1, pc <- pc + 1            @inc
      jmp n:    pc <- pc + n                        @jmp
      jie r, n: pc <- pc + (n if r is even else 1)  @jie
      jio r, n: pc <- pc + (n if r = 1 else 1)      @jio
  return b                                          @done
`;

export const part2 = pseudocode`
  a, b, pc <- 1, 0, 0                               @start
  while 0 <= pc < number of instructions do
      look at the instruction at pc, and
      hlf r:    r <- r div 2, pc <- pc + 1          @hlf
      tpl r:    r <- 3 * r, pc <- pc + 1            @tpl
      inc r:    r <- r + 1, pc <- pc + 1            @inc
      jmp n:    pc <- pc + n                        @jmp
      jie r, n: pc <- pc + (n if r is even else 1)  @jie
      jio r, n: pc <- pc + (n if r = 1 else 1)      @jio
  return b                                          @done
`;
