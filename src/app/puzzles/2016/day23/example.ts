/**
 * Made up by us, never a real puzzle input. The first two lines set where a starts and may be left out.
 * Squares a with a multiply loop, then toggles two instructions: one becomes invalid, the other turns a
 * second loop into a multiply loop.
 */
export const example = `part 1 a: 6
part 2 a: 9
cpy a b
cpy a d
cpy 0 a
cpy b c
inc a
dec c
jnz c -2
dec d
jnz d -5
cpy 4 d
cpy 5 c
tgl c
tgl 1
jnz 1 1
cpy 8 c
inc a
inc c
jnz c -2
dec d
jnz d -5
inc a
dec b
jnz b -2`;
