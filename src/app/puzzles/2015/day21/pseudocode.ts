import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  best <- none                                          @start
  for each weapon, each armor (or none), each set of 0 to 2 rings do
      cost, damage, armor <- the sums over the items    @loadout
      ours <- ceiling of boss hp / max(1, damage - boss armor)
      theirs <- ceiling of 100 / max(1, boss damage - armor)
      wins <- ours <= theirs                            @fight
      if wins and (best = none or cost < best) then     @better
          best <- cost
  return best                                           @done
`;

export const part2 = pseudocode`
  best <- none                                          @start
  for each weapon, each armor (or none), each set of 0 to 2 rings do
      cost, damage, armor <- the sums over the items    @loadout
      ours <- ceiling of boss hp / max(1, damage - boss armor)
      theirs <- ceiling of 100 / max(1, boss damage - armor)
      wins <- ours <= theirs                            @fight
      if not wins and (best = none or cost > best) then @better
          best <- cost
  return best                                           @done
`;
