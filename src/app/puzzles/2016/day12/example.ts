/** Made up by us, never a real puzzle input. Adds b, b - 1, …, 1 into a; b is 4 larger if c is not 0. */
export const example = `cpy 5 b
jnz c 2
jnz 1 5
cpy 4 d
inc b
dec d
jnz d -2
cpy b d
inc a
dec d
jnz d -2
dec b
jnz b -5
inc a`;
