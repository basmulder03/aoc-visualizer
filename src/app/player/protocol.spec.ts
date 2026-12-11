import { loadPuzzle } from '../puzzles/registry';
import { createPlayerHandler } from './protocol';
import { BLOCK_SIZE } from './session';

const load = { type: 'load', id: 1, year: 2015, day: 1, part: 2, input: '())' } as const;

describe('player protocol', () => {
  it('loads a puzzle and serves its steps', async () => {
    const handle = createPlayerHandler();
    expect(await handle(load)).toEqual({ type: 'loaded', id: 1, total: 14, answer: 3 });
    expect(await handle({ type: 'steps', id: 2, from: 12, count: 10 })).toMatchObject({
      type: 'steps',
      id: 2,
      from: 12,
      steps: [{ line: 'ifBasement' }, { line: 'returnPosition' }],
    });
  });

  it('limits the size of a response', async () => {
    const handle = createPlayerHandler();
    await handle({ ...load, part: 1, input: '('.repeat(BLOCK_SIZE) });
    const response = await handle({ type: 'steps', id: 2, from: 0, count: 1e9 });
    expect(response.type === 'steps' && response.steps.length).toBe(BLOCK_SIZE);
  });

  it('answers with an error instead of throwing', async () => {
    const handle = createPlayerHandler();
    const steps = { type: 'steps', id: 2, from: 0, count: 1 } as const;
    expect(await handle(steps)).toEqual({ type: 'error', id: 2, message: 'No puzzle loaded' });
    await handle(load);
    expect((await handle({ ...steps, from: -1 })).type).toBe('error');
    expect((await handle({ ...load, day: 99 })).type).toBe('error');
    // A failed load must not leave the previous puzzle's steps behind.
    expect((await handle(steps)).type).toBe('error');
  });

  it('keeps the latest load when an earlier one finishes loading after it', async () => {
    const pending: (() => void)[] = [];
    const handle = createPlayerHandler(async (year, day) => {
      await new Promise<void>((resolve) => pending.push(resolve));
      return loadPuzzle(year, day);
    });
    const first = handle({ ...load, input: '(((' });
    const second = handle({ ...load, id: 2 });
    const steps = handle({ type: 'steps', id: 2, from: 13, count: 1 });
    pending[1]();
    expect(await second).toMatchObject({ type: 'loaded', id: 2, answer: 3 });
    pending[0]();
    expect(await first).toMatchObject({ type: 'error', id: 1 });
    expect(await steps).toMatchObject({ type: 'steps', steps: [{ line: 'returnPosition' }] });
  });
});
