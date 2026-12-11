import { TestBed } from '@angular/core/testing';
import { fakeWorker } from './fake-worker';
import { Player, PLAYER_WORKER } from './player';
import { BLOCK_SIZE } from './session';

describe('Player', () => {
  let worker: ReturnType<typeof fakeWorker>;
  let player: Player;
  const floor = () => player.shown()?.step.vars['floor'];

  beforeEach(() => {
    vi.useFakeTimers();
    worker = fakeWorker();
    TestBed.configureTestingModule({
      providers: [Player, { provide: PLAYER_WORKER, useValue: worker.worker }],
    });
    player = TestBed.inject(Player);
  });

  afterEach(() => vi.useRealTimers());

  it('plays to the end and stops there', () => {
    player.load(2015, 1, 1, '(((');
    worker.flush();
    player.speed.set(100);
    player.play();
    vi.advanceTimersByTime(1000);
    expect(player.index()).toBe(player.total() - 1);
    expect(player.playing()).toBe(false);
    expect(floor()).toBe(3);
  });

  it('steps forward and back across a block boundary', () => {
    player.load(2015, 1, 1, '('.repeat(1000));
    worker.flush();
    player.step(BLOCK_SIZE);
    worker.flush();
    const after = player.shown();
    expect(after?.index).toBe(BLOCK_SIZE);

    player.step(-1);
    worker.flush();
    expect(player.shown()?.index).toBe(BLOCK_SIZE - 1);
    player.step(1);
    worker.flush();
    expect(player.shown()).toEqual(after);
  });

  it('ignores responses for an earlier load', () => {
    player.load(2015, 1, 1, '(((');
    player.load(2015, 1, 1, ')');
    worker.reply(); // the first load
    expect(player.total()).toBe(0);
    worker.flush();
    expect(player.answer()).toBe(-1);
  });
});
