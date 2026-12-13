import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  password <- ""                                      @start
  for each n in 0, 1, 2, … do                         @next
      digest <- MD5(door ID followed by n)            @hash
      if digest starts with "00000" then              @check
          append digest[5] to password                @take
          if password has 8 characters then
              return password                         @done
`;

export const part2 = pseudocode`
  password <- 8 empty places                          @start
  for each n in 0, 1, 2, … do                         @next
      digest <- MD5(door ID followed by n)            @hash
      if digest starts with "00000" then              @check
          p <- digest[5]
          if p is an empty place 0 to 7 then          @place
              password[p] <- digest[6]                @take
              if no place is empty then
                  return password                     @done
`;
