import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  keys ← empty list, hashed ← -1                  @start
  last[d] ← -1 for each hex digit d
  for each i in 0, 1, 2, … do
      while hashed < i + 1000 do
          hashed ← hashed + 1
          digest[hashed] ← MD5(salt, hashed)      @hash
          for each d five in a row in it do
              last[d] ← hashed
      if digest[i] has a digit three in a row then
          c ← the first such digit
          j ← last[c]
          if j ≤ i then                           @reject
              i is not a key
          else append i to keys                   @key
          if keys has 64 indexes then
              return i                            @done
`;

export const part2 = pseudocode`
  keys ← empty list, hashed ← -1                  @start
  last[d] ← -1 for each hex digit d
  for each i in 0, 1, 2, … do
      while hashed < i + 1000 do
          hashed ← hashed + 1
          x ← MD5(salt, hashed)
          repeat 2016 times
              x ← MD5(the 32 hex digits of x)
          digest[hashed] ← x                      @hash
          for each d five in a row in x do
              last[d] ← hashed
      if digest[i] has a digit three in a row then
          c ← the first such digit
          j ← last[c]
          if j ≤ i then                           @reject
              i is not a key
          else append i to keys                   @key
          if keys has 64 indexes then
              return i                            @done
`;
