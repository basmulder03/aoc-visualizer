import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  severity <- 0                  @start
  for each layer by depth do
      p <- max(1, 2·range - 2)   @layer
      if depth mod p = 0 then
          add depth·range      @caught
  return severity                @done
`;

export const part2 = pseudocode`
  blocked[p] <- -depth mod p
    for each layer of period p
  M <- 1, open <- {0}            @start
  if some p has all of 0..p-1
      blocked then return never  @full
  for each p, fewest copies do
      if the list gets too big
          then stop
      L <- lcm(M, p)             @period
      for k <- 0 to L / M - 1 do
          keep r + k·M, r in open,
            not in blocked[p]    @copy
      open <- kept, M <- L       @keep
      if open is empty then
          return never           @never
  for x in open, open + M, ... do
      if periods left free x     @try
          then return x          @done
  return never                   @none
`;
