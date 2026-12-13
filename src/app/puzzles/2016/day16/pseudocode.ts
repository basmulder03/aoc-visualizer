import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  length ← 272                                 @start
  chunk ← largest power of two dividing length
  checksum ← "", before ← 0
  for i = 1, 2, …, length / chunk do
      total ← ones(i · chunk)                  @call
      if total − before is even then
          append "1" to checksum               @one
      else
          append "0" to checksum               @zero
      before ← total
  return checksum                              @done
  ones(n): ones in the first n of a 0 b …
           (b: a reversed, inverted)
      if n ≤ length of a then
          return the ones in the first n of a  @base
      h ← length of a
      while 2h + 1 < n do h ← 2h + 1
      return (n − h − 1) + ones(2h + 1 − n)    @fold
`;

export const part2 = pseudocode`
  length ← 35651584                            @start
  chunk ← largest power of two dividing length
  checksum ← "", before ← 0
  for i = 1, 2, …, length / chunk do
      total ← ones(i · chunk)                  @call
      if total − before is even then
          append "1" to checksum               @one
      else
          append "0" to checksum               @zero
      before ← total
  return checksum                              @done
  ones(n): ones in the first n of a 0 b …
           (b: a reversed, inverted)
      if n ≤ length of a then
          return the ones in the first n of a  @base
      h ← length of a
      while 2h + 1 < n do h ← 2h + 1
      return (n − h − 1) + ones(2h + 1 − n)    @fold
`;
