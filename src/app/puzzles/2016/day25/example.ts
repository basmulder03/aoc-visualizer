/**
 * Made up by us, never a real puzzle input. Adds 7 × 23 to a with a multiply loop, then sends the bits of
 * that number, lowest first, over and over: it halves with a division loop and sends each remainder.
 */
export const example = `cpy a d
cpy 23 c
cpy 7 b
inc d
dec b
jnz b -2
dec c
jnz c -5
cpy d a
cpy a b
cpy 0 a
cpy 2 c
jnz b 2
jnz 1 6
dec b
dec c
jnz c -4
inc a
jnz 1 -7
cpy 2 b
jnz c 2
jnz 1 4
dec b
dec c
jnz 1 -4
out b
jnz a -17
jnz 1 -19`;
