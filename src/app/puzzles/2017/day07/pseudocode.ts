import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  listed <- empty set          @start
  for each line do
      add the names it holds   @read
          to listed
  for each program p do
      if p not in listed then  @check
          return p             @done
`;

export const part2 = pseudocode`
  root <- the unlisted one       @start
  for each p, leaves first do
      total[p] <- weight[p] +    @sum
          totals p holds
      if those differ, and are
              the first to then
          f <- p                 @found
  if f holds over two then
      w <- the one unlike rest   @odd
      d <- usual - total[w]
  else
      q <- f
      while q is held alone do   @climb
          q <- holder of q
      if q has a neighbour s     @sibling
          d <- total[s]-total[q]
      w <- one of f's two that   @pick
          d (or f's gap) fits
  check all balance with d on w  @verify
  return weight[w] + d           @done
`;
