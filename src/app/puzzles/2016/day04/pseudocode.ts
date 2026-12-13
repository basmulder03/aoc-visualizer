import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  total <- 0                                           @start
  for each room in input do
      tally the letters of the name                    @tally
      top <- the 5 most frequent, ties a to z
      if top = checksum then                           @check
          total <- total + sector                      @add
  return total                                         @done
`;

export const part2 = pseudocode`
  for each room in input do                            @start
      top <- the 5 most frequent letters, ties a to z
      if top = checksum then                           @check
          move each letter sector places, z wraps to a
          if the name contains "north" then            @decrypt
              return sector                            @found
  return none                                          @none
`;
