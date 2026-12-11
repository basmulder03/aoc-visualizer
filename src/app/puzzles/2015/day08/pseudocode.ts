import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  code <- 0, memory <- 0               @start
  for each line s in input do
      code <- code + length of s       @read
      i <- just after opening quote
      while i is before the end do
          if s has \x at i then
              i <- i + 4               @hex
          else if s[i] = \ then
              i <- i + 2               @escape
          else
              i <- i + 1               @plain
          memory <- memory + 1
  return code − memory                 @done
`;

export const part2 = pseudocode`
  code <- 0, encoded <- 0              @start
  for each line s in input do
      code <- code + length of s       @read
      encoded <- encoded + 1           @open
      for each character c in s do
          if c is a quote or \ then
              encoded <- encoded + 2   @escape
          else
              encoded <- encoded + 1   @plain
      encoded <- encoded + 1           @close
  return encoded − code                @done
`;
