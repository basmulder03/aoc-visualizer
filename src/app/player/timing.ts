/** Automatic speed: slow at first, then faster, so that long runs still end in good time. */
const START_SPEED = 3;
/** Steps played at `START_SPEED`: about the first two loop iterations. */
const SLOW_STEPS = 8;
/** Longest an automatic run takes. Shorter runs stay at `START_SPEED`. */
const TARGET_SECONDS = 45;

export type Speed = number | 'auto';

/**
 * Steps per second at step `index` of a run of `steps`. After the slow start it rises by
 * `acceleration` for every step played, which is exponential growth over time.
 */
export function speedAt(speed: Speed, index: number, steps: number): number {
  if (speed !== 'auto') return speed;
  return START_SPEED + acceleration(steps) * Math.max(0, index - SLOW_STEPS);
}

/** Time it takes to play from step `index` to step `steps`. */
export function secondsLeft(speed: Speed, index: number, steps: number): number {
  if (speed !== 'auto') return (steps - index) / speed;
  const k = acceleration(steps);
  const elapsed = (i: number) => {
    const fast = Math.max(0, i - SLOW_STEPS);
    const ramp = k ? Math.log1p((k * fast) / START_SPEED) / k : fast / START_SPEED;
    return Math.min(i, SLOW_STEPS) / START_SPEED + ramp;
  };
  return elapsed(steps) - elapsed(index);
}

/** The acceleration with which a run of `steps` takes `TARGET_SECONDS`, 0 if none is needed. */
function acceleration(steps: number): number {
  const fast = steps - SLOW_STEPS;
  if (steps <= START_SPEED * TARGET_SECONDS) return 0;
  // The ramp takes ln(1 + x) / x times as long as without it, where x = k * fast / START_SPEED.
  const ratio = (START_SPEED * TARGET_SECONDS - SLOW_STEPS) / fast;
  let low = 0;
  let high = 1;
  while (Math.log1p(high) / high > ratio) high *= 2;
  for (let i = 0; i < 50; i++) {
    const x = (low + high) / 2;
    if (Math.log1p(x) / x > ratio) low = x;
    else high = x;
  }
  return (high * START_SPEED) / fast;
}

/** `m:ss`, rounded up. */
export function formatDuration(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}
