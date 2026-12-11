import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- 0                                        @start
  for each split of 100 teaspoons over the ingredients do
      for each property p do                       @try
          total[p] <- max(0, sum of amount × p over the ingredients)
      score <- product of the totals
      if score > best then
          best <- score                            @better
  return best                                      @done
`;

export const part2 = pseudocode`
  best <- 0                                        @start
  for each split of 100 teaspoons over the ingredients do
      calories <- sum of amount × calories         @try
      if calories = 500 then
          for each property p do
              total[p] <- max(0, sum of amount × p over the ingredients)
          score <- product of the totals
          if score > best then
              best <- score                        @better
  return best                                      @done
`;
