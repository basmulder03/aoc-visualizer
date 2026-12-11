import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  frontier <- queue ordered by mana spent, holding the start   @start
  seen <- empty set
  while frontier is not empty do
      state <- remove the least mana spent from frontier       @pop
      if state is a win then return its mana spent             @win
      if state in seen then skip it
      add state to seen
      apply the effects that are running
      for each spell we can pay for and that is not running do
          cast it, then play the boss turn: effects, then a hit
          if the boss is dead then add a win to frontier
          else if we survive then add the new state to frontier
  return none                                                  @done
`;

export const part2 = pseudocode`
  frontier <- queue ordered by mana spent, holding the start   @start
  seen <- empty set
  while frontier is not empty do
      state <- remove the least mana spent from frontier       @pop
      if state is a win then return its mana spent             @win
      if state in seen then skip it
      add state to seen
      lose 1 hit point, and skip the state if that kills us
      apply the effects that are running
      for each spell we can pay for and that is not running do
          cast it, then play the boss turn: effects, then a hit
          if the boss is dead then add a win to frontier
          else if we survive then add the new state to frontier
  return none                                                  @done
`;
