import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- 0, bridge <- empty, port <- 0      @start
  explore(port):
      for each unused component c with a port = port do
          add c to bridge                    @extend
          if strength(bridge) > best then    @best
              best <- strength(bridge)
          explore(the other port of c)
          remove c from bridge               @backtrack
  return best                                @done
`;

export const part2 = pseudocode`
  best <- (0, 0), bridge <- empty, port <- 0 @start
  explore(port):
      for each unused component c with a port = port do
          add c to bridge                    @extend
          if (length, strength) of bridge    @best
              > best then
              best <- (length, strength)
          explore(the other port of c)
          remove c from bridge               @backtrack
  return the strength in best                @done
`;
