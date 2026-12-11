import { createPlayerHandler } from './protocol';
import { BLOCK_SIZE } from './session';

const load = { type: 'load', id: 1, year: 2015, day: 1, part: 2, input: '())' } as const;

describe('player protocol', () => {
  it('loads a puzzle and serves its steps', () => {
    const handle = createPlayerHandler();
    expect(handle(load)).toEqual({ type: 'loaded', id: 1, total: 14, answer: 3 });
    expect(handle({ type: 'steps', id: 2, from: 12, count: 10 })).toMatchObject({
      type: 'steps',
      id: 2,
      from: 12,
      steps: [{ line: 'ifBasement' }, { line: 'returnPosition' }],
    });
  });

  it('limits the size of a response', () => {
    const handle = createPlayerHandler();
    handle({ ...load, part: 1, input: '('.repeat(BLOCK_SIZE) });
    const response = handle({ type: 'steps', id: 2, from: 0, count: 1e9 });
    expect(response.type === 'steps' && response.steps.length).toBe(BLOCK_SIZE);
  });

  it('answers with an error instead of throwing', () => {
    const handle = createPlayerHandler();
    const steps = { type: 'steps', id: 2, from: 0, count: 1 } as const;
    expect(handle(steps)).toEqual({ type: 'error', id: 2, message: 'No puzzle loaded' });
    handle(load);
    expect(handle({ ...steps, from: -1 }).type).toBe('error');
    expect(handle({ ...load, day: 99 }).type).toBe('error');
    // A failed load must not leave the previous puzzle's steps behind.
    expect(handle(steps).type).toBe('error');
  });
});
