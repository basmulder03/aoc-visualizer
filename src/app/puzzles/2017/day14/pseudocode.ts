import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  used <- 0                      @start
  for row <- 0 to 127 do
      h <- knot hash of
          key + "-" + row        @hash
      used <- used + ones in h   @count
  return used                    @done
`;

export const part2 = pseudocode`
  disk <- 128 rows of squares    @start
  for row <- 0 to 127 do
      disk[row] <- bits of knot
          hash of key + "-" + row  @hash
  regions <- 0
  for each square s of disk do
      if s is used and unseen then
          regions <- regions + 1
          mark s, stack <- {s}   @region
          while stack not empty do
              t <- pop stack     @take
              mark and push used,
                unseen sides of t
  return regions                 @done
`;
