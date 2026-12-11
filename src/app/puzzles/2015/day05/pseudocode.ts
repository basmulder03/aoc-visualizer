import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  nice <- 0                                               @start
  for each string s in input do                           @read
      vowels <- 0, double <- no, forbidden <- no          @reset
      for each letter c in s do                           @letter
          if c is a vowel then vowels <- vowels + 1       @vowel
          if c = previous letter then double <- yes       @double
          if previous, c is ab, cd, pq or xy then         @forbidden
              forbidden <- yes
      if vowels ≥ 3, double, not forbidden then           @check
          nice <- nice + 1                                @nice
  return nice                                             @done
`;

export const part2 = pseudocode`
  nice <- 0                                               @start
  for each string s in input do                           @read
      first <- empty map, twice <- no, around <- no       @reset
      for each position i in s do                         @letter
          pair <- s[i − 1], s[i]
          if pair is new then first[pair] <- i            @remember
          else if i − first[pair] ≥ 2 then                @twice
              twice <- yes
          if s[i − 2] = s[i] then around <- yes           @around
      if twice and around then                            @check
          nice <- nice + 1                                @nice
  return nice                                             @done
`;
