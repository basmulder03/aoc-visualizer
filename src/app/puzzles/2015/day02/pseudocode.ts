import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  total <- 0                                              @start
  for each box l × w × h in input do                      @read
      areas <- (l × w, w × h, h × l)                      @sides
      smallest <- min(areas)                              @smallest
      total <- total + 2 × sum(areas) + smallest          @add
  return total                                            @done
`;

export const part2 = pseudocode`
  total <- 0                                              @start
  for each box l × w × h in input do                      @read
      perimeters <- (2(l + w), 2(w + h), 2(h + l))        @sides
      smallest <- min(perimeters)                         @smallest
      total <- total + smallest + l × w × h               @add
  return total                                            @done
`;
