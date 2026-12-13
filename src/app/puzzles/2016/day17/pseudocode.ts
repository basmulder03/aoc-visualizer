import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  queue ← [the empty path]                      @start
  while queue is not empty do
      path ← take the first from queue          @take
      if path ends in the vault then
          return path                           @done
      h ← first 4 hex digits of
          MD5(passcode + path)                  @hash
      for each door U, D, L, R and its digit of h do
          if digit is b … f and a room is there then
              add path + door to queue          @add
  return no path                                @none
`;

export const part2 = pseudocode`
  longest ← none                                @start
  walk(the empty path)
  if longest is none then return no path        @none
  return longest                                @done
  walk(path):
      h ← first 4 hex digits of
          MD5(passcode + path)                  @hash
          (MD5 of each full block is kept)
      for each door U, D, L, R and its digit of h do
          if digit is b … f and a room is there then
              next ← path + door                @enter
              if next ends in the vault then
                  longest ← max(longest,
                                length of next) @longer
              else
                  walk(next)
      go back one room                          @back
`;
