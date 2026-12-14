import { pseudocode } from '../../pseudocode';

/** The same for both parts: only the starting value of a differs, and that comes from the input. */
export const part1 = pseudocode`
  a ← the start for this part   @start
  b, c, d, pc ← 0, 0, 0, 0
  while pc is in the program do
    if multiply loop at pc:
       cpy v c, inc a, dec c,
       jnz c -2, dec d, jnz d -5
    and v > 0, d > 0 then
      a ← a + v × d; c, d ← 0   @multiply
    else if add loop at pc:
       inc x, dec y, jnz y -2
    and y > 0 then
      x ← x + y, y ← 0          @add
    else run the line at pc:
      if it writes a number:
        skip it                 @skip
      cpy v r: r ← v            @cpy
      inc r:   r ← r + 1        @inc
      dec r:   r ← r - 1        @dec
      jnz v n: if v ≠ 0, jump n @jnz
      tgl n:   toggle pc + n    @tgl
        (outside: nothing)
        inc → dec, dec/tgl → inc
        jnz → cpy, cpy → jnz
    go on past what was run
  return a                      @done
`;

export const part2 = part1;
