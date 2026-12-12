import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  total <- sum of the weights                          @start
  target <- total div 3
  if total mod 3 ≠ 0 or a package > target then
      return none                                      @impossible
  best <- none
  for each size n from 1 to the number of packages do  @size
      for each set of n packages with weight sum = target do
          comment: depth-first search, heaviest first, cut off
          comment: when the sum can no longer reach target
          q <- product of the weights in the set       @candidate
          if best = none or q < best then
              if the other packages split into 2
                 groups of weight target then          @check
                  best <- q                            @best
      if best ≠ none then
          return best                                  @found
  return none                                          @none
`;

export const part2 = pseudocode`
  total <- sum of the weights                          @start
  target <- total div 4
  if total mod 4 ≠ 0 or a package > target then
      return none                                      @impossible
  best <- none
  for each size n from 1 to the number of packages do  @size
      for each set of n packages with weight sum = target do
          comment: depth-first search, heaviest first, cut off
          comment: when the sum can no longer reach target
          q <- product of the weights in the set       @candidate
          if best = none or q < best then
              if the other packages split into 3
                 groups of weight target then          @check
                  best <- q                            @best
      if best ≠ none then
          return best                                  @found
  return none                                          @none
`;
