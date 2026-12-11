import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  light[x, y] <- 0 for all 1000 × 1000 lights           @start
  for each instruction in input do                      @read
      for each band of rows in its rectangle do
          for each light in the band do
              if instruction is "turn on" then
                  light <- 1                            @on
              else if instruction is "turn off" then
                  light <- 0                            @off
              else
                  light <- 1 - light                    @toggle
  return number of lights that are 1                    @done
`;

export const part2 = pseudocode`
  light[x, y] <- 0 for all 1000 × 1000 lights           @start
  for each instruction in input do                      @read
      for each band of rows in its rectangle do
          for each light in the band do
              if instruction is "turn on" then
                  light <- light + 1                    @on
              else if instruction is "turn off" then
                  light <- max(light - 1, 0)            @off
              else
                  light <- light + 2                    @toggle
  return sum of all lights                              @done
`;
