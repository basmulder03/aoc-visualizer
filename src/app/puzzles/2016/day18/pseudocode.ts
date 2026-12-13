import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  rows ← 40                             @start
  row ← the input, ^ as 1 and . as 0
  safe ← zeros in row                     @first
  repeat rows − 1 times
      row ← (row shl 1) xor (row shr 1)   @next
      cut row to the input's width
      safe ← safe + zeros in row          @count
  return safe                             @done
`;

export const part2 = pseudocode`
  rows ← 400000                             @start
  row ← the input, ^ as 1 and . as 0
  safe ← zeros in row                     @first
  repeat rows − 1 times
      row ← (row shl 1) xor (row shr 1)   @next
      cut row to the input's width
      safe ← safe + zeros in row          @count
  return safe                             @done
`;
