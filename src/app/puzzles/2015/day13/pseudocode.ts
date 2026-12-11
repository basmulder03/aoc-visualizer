import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  s(a, b) <- w(a, b) + w(b, a)                     @start
  best[{c}, c] <- s(0, c) for each guest c ≠ 0
  for each set S of 2+ guests other than 0, subsets first do
      for each guest c in S do
          best[S, c] <- −∞
          for each other guest p in S do
              t <- best[S − c, p] + s(p, c)          @try
              if t > best[S, c] then
                  best[S, c] <- t                  @keep
  for each guest c ≠ 0 do
      t <- best[all, c] + s(c, 0)                    @close
  return largest t                                 @done
`;

export const part2 = pseudocode`
  add guest Me, who counts 0 either way           @me
  s(a, b) <- w(a, b) + w(b, a)                     @start
  best[{c}, c] <- s(0, c) for each guest c ≠ 0
  for each set S of 2+ guests other than 0, subsets first do
      for each guest c in S do
          best[S, c] <- −∞
          for each other guest p in S do
              t <- best[S − c, p] + s(p, c)          @try
              if t > best[S, c] then
                  best[S, c] <- t                  @keep
  for each guest c ≠ 0 do
      t <- best[all, c] + s(c, 0)                    @close
  return largest t                                 @done
`;
