import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  for each Sue do                                  @sue
      for each property p listed for her do        @check
          if value of p ≠ target[p] then
              rule her out, go to the next Sue     @eliminate
      return her number                            @found
`;

export const part2 = pseudocode`
  for each Sue do                                  @sue
      for each property p listed for her do        @check
          if p is cats or trees then
              fits <- value of p > target[p]
          else if p is pomeranians or goldfish then
              fits <- value of p < target[p]
          else
              fits <- value of p = target[p]
          if not fits then
              rule her out, go to the next Sue     @eliminate
      return her number                            @found
`;
