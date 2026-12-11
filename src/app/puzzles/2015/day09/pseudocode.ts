import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best[{c}, c] <- 0 for each city c                @start
  for each set S of 2+ cities, subsets first do
      for each city c in S do
          best[S, c] <- ∞
          for each other city p in S do
              d <- best[S − c, p] + dist(p, c)       @try
              if d < best[S, c] then
                  best[S, c] <- d                  @keep
  return smallest best[all cities, c]              @done
`;

export const part2 = pseudocode`
  best[{c}, c] <- 0 for each city c                @start
  for each set S of 2+ cities, subsets first do
      for each city c in S do
          best[S, c] <- −∞
          for each other city p in S do
              d <- best[S − c, p] + dist(p, c)       @try
              if d > best[S, c] then
                  best[S, c] <- d                  @keep
  return largest best[all cities, c]               @done
`;
