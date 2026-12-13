import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  w ← the word                    @start
  for each instruction do         @read
    case swap positions x, y:
      swap w[x] and w[y]          @swapPos
    case swap letters p, q:
      swap p and q in w           @swapLetter
    case rotate by n steps:
      turn w left or right by n   @rotate
    case rotate based on c:
      i ← index of c in w         @index
      r ← 1 + i
      if i ≥ 4, add 1 to r     @extra
      turn w right by r           @based
    case reverse x to y:
      reverse w[x..y]             @reverse
    case move x to y:
      take w[x] out, put it at y  @move
  return w                        @done
`;

export const part2 = pseudocode`
  w ← the scrambled word          @start
  for each one, last first do     @read
    case swap positions x, y:
      swap w[x] and w[y]          @swapPos
    case swap letters p, q:
      swap p and q in w           @swapLetter
    case rotate by n steps:
      turn w the other way by n   @rotate
    case rotate based on c:
      for k ← 0 to 7 do
        v ← w turned left by k
        i ← index of c in v
        r ← 1 + i
        if i ≥ 4, add 1 to r
        u ← v turned right r      @try
        if u = w then
          w ← v, stop trying      @found
    case reverse x to y:
      reverse w[x..y]             @reverse
    case move x to y:
      take w[y] out, put it at x  @move
  return w                        @done
`;
