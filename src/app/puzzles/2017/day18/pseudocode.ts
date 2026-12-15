import { pseudocode } from '../../pseudocode';

export const part1 = pseudocode`
  last <- none, pc <- 1, all registers <- 0   @start
  while pc is a line of the program do        @fetch
      if the instruction is
          snd X: last <- X                    @snd
          set, add, mul, mod: change the      @calc
              register X by Y
          rcv X: if X != 0 then               @rcv
              return last
          jgz X Y: if X > 0 then              @jgz
              pc <- pc + Y (else pc + 1)
  return none                                 @end
`;

export const part2 = pseudocode`
  both programs at line 1, queues empty       @start
  repeat
      for each program q in 0, 1 do
          run q until it ends or waits        @switch
              snd X: put X in the other       @snd
                  queue, sent[q] <- sent[q] + 1
              set, add, mul, mod: change      @calc
                  the register X by Y
              rcv X: if own queue is empty    @rcv
                  then wait, else X <- front
              jgz X Y: if X > 0 then          @jgz
                  pc <- pc + Y
  until no program ran an instruction
  return sent[1]                              @done
`;
