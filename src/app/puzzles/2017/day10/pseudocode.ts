import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  list <- 0, 1, ..., size - 1
  pos <- 0, skip <- 0         @start
  for each length do
      reverse length numbers
        from pos, wrapping    @reverse
      pos <- (pos + length
        + skip) mod size      @move
      skip <- skip + 1
  return list[0] × list[1]    @done
`;

export const part2 = pseudocode`
  lengths <- ASCII codes      @codes
  append the suffix           @suffix
  list <- 0, 1, ..., size - 1
  pos <- 0, skip <- 0         @start
  for round <- 1 to 64 do     @round
      for each length do
          reverse length from
            pos, wrapping     @reverse
          pos <- (pos + length
            + skip) mod size  @move
          skip <- skip + 1
  for each 16 in list do
      XOR them into a byte    @block
  return the bytes in hex     @done
`;
