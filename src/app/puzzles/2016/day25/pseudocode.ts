import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  for start ← 1, 2, 3, … do      @try
    a ← start; b, c, d, pc ← 0
    n ← 0; seen ← empty
    while pc is in program do
      if multiply loop at pc:
         cpy v c, inc a, dec c,
         jnz c -2, dec d,
         jnz d -5
      and v > 0, d > 0 then
        a ← a + v × d
        c, d ← 0                 @multiply
      else if divide loop at pc:
         cpy v c, jnz b 2,
         jnz 1 6, dec b, dec c,
         jnz c -4, inc q,
         jnz 1 -7
      and v > 0, b ≥ 0 then
        q ← q + (b div v)
        c ← v - (b mod v)
        b ← 0                    @divide
      else if add loop at pc:
         inc x, dec y, jnz y -2
      and y > 0 then
        x ← x + y; y ← 0         @add
      else run the line at pc:
        cpy v r: r ← v           @cpy
        inc r:   r ← r + 1       @inc
        dec r:   r ← r - 1       @dec
        jnz v j: if v ≠ 0, jump  @jnz
        out v:
          if v ≠ n mod 2 then
            next start           @wrong
          s ← (pc, a, b, c, d)
          if s in seen then
            return start         @repeat
          add s; n ← n + 1       @out
      go on past what was run
    halted: next start           @halt
`;

export const part2 = pseudocode`
  comment: day 25 has no part 2
  comment: there is nothing to compute
  the story ends                 @end
`;
