import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  p <- the input, eight letters                         @start
  repeat
      p <- p counted up by one, like an odometer        @next
      if p has a letter i, o or l then
          bump that letter, set all letters after it to a   @skip
      if p has a straight of three letters and
         two different pairs of equal letters then      @test
          return p                                      @done
`;

export const part2 = pseudocode`
  p <- the input, eight letters                         @start
  repeat twice, the second time from the first answer
      repeat
          p <- p counted up by one, like an odometer    @next
          if p has a letter i, o or l then
              bump that letter, set all letters after it to a   @skip
          if p has a straight of three letters and
             two different pairs of equal letters then  @test
              leave the inner loop
  return p                                              @done
`;
