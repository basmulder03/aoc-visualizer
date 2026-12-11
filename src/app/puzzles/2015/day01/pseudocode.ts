const move = [
  { name: 'start', text: 'floor ← 0' },
  { name: 'forEach', text: 'for each instruction, counting position from 1' },
  { name: 'ifUp', text: '  if instruction is "("' },
  { name: 'up', text: '    floor ← floor + 1' },
  { name: 'else', text: '  else' },
  { name: 'down', text: '    floor ← floor − 1' },
] as const;

export const part1 = [...move, { name: 'returnFloor', text: 'return floor' }] as const;

export const part2 = [
  ...move,
  { name: 'ifBasement', text: '  if floor = −1' },
  { name: 'returnPosition', text: '    return position' },
  { name: 'returnNever', text: 'return never' },
] as const;

/** The names a step can point at. */
export type Line = (typeof part1 | typeof part2)[number]['name'];
