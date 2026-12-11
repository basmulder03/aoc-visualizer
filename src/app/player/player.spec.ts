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

  it('plays to the end and stops there', async () => {
    player.load(2015, 1, 1, '(((');
    await worker.flush();
    player.speed.set(100);
    player.play();
    vi.advanceTimersByTime(1000);
    expect(player.index()).toBe(player.total() - 1);
    expect(player.playing()).toBe(false);
    expect(floor()).toBe(3);
  });

  it('by default plays a 7000-character input in 40 to 50 seconds', async () => {
    player.load(2015, 1, 1, '('.repeat(7000));
    await worker.flush();
    player.play();
    let ms = 0;
    for (; player.playing() && ms < 60_000; ms += 40) {
      vi.advanceTimersByTime(40);
      await worker.flush();
    }
    expect(player.index()).toBe(player.total() - 1);
    expect(ms).toBeGreaterThan(40_000);
    expect(ms).toBeLessThan(50_000);
  });

  it.each([16, 20])('plays at %i steps per second', async (speed) => {
    player.load(2015, 1, 1, '('.repeat(1000));
    await worker.flush();
    player.speed.set(speed);
    player.play();
    for (let ms = 0; ms < 10_000; ms += 40) {
      vi.advanceTimersByTime(40);
      await worker.flush();
    }
    expect(Math.abs(player.index() - speed * 10)).toBeLessThanOrEqual(1);
  });

  it('updates the time left when the speed or position changes', async () => {
    player.load(2015, 1, 1, '('.repeat(1000));
    await worker.flush();
    const auto = player.secondsLeft();
    player.speed.set(10);
    expect(player.secondsLeft()).toBe((player.total() - 1) / 10);
    player.step(100);
    expect(player.secondsLeft()).toBe((player.total() - 101) / 10);
    player.speed.set('auto');
    expect(player.secondsLeft()).toBeLessThan(auto);
  });

  it('holds a heavier step longer', async () => {
    player.load(2015, 1, 1, '(((');
    await worker.flush();
    player.speed.set(1);
    player.step(2); // the check, which has weight 0.5
    player.play();
    vi.advanceTimersByTime(520);
    expect(player.index()).toBe(3); // going up, which has weight 1.5
    vi.advanceTimersByTime(1200);
    expect(player.index()).toBe(3);
    vi.advanceTimersByTime(400);
    expect(player.index()).toBe(4);
  });

  it('steps forward and back across a block boundary', async () => {
    player.load(2015, 1, 1, '('.repeat(1000));
    await worker.flush();
    player.step(BLOCK_SIZE);
    await worker.flush();
    const after = player.shown();
    expect(after?.index).toBe(BLOCK_SIZE);

    player.step(-1);
    await worker.flush();
    expect(player.shown()?.index).toBe(BLOCK_SIZE - 1);
    player.step(1);
    await worker.flush();
    expect(player.shown()).toEqual(after);
  });

  it('ignores responses for an earlier load', async () => {
    player.load(2015, 1, 1, '(((');
    player.load(2015, 1, 1, ')');
    await worker.reply(); // the first load
    expect(player.total()).toBe(0);
    await worker.flush();
    expect(player.answer()).toBe(-1);
  });
});
