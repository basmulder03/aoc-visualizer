import { TestBed } from '@angular/core/testing';
import { Focus } from '../puzzles/puzzle';
import { line } from './focus';
import { Wheel } from './wheel';

describe('Wheel', () => {
  const animate = vi.fn(() => ({ cancel: vi.fn() }));
  let now = 0;

  beforeEach(() => {
    now = 0;
    // jsdom has no animations.
    Object.assign(HTMLElement.prototype, { animate });
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });
  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
    animate.mockClear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function render(text: string, focus?: Focus) {
    const fixture = TestBed.createComponent(Wheel);
    const page = fixture.nativeElement as HTMLElement;
    const show = async (focus?: Focus) => {
      now += 1000;
      fixture.componentRef.setInput('focus', focus);
      await fixture.whenStable();
    };
    fixture.componentRef.setInput('text', text);
    await show(focus);
    const texts = (selector: string) =>
      [...page.querySelectorAll(selector)].map((e) => e.textContent);
    const box = page.querySelector<HTMLElement>('.lines')!;
    const wheel = async (deltaY: number) => {
      const event = new WheelEvent('wheel', { deltaY, cancelable: true });
      box.dispatchEvent(event);
      await fixture.whenStable();
      return event.defaultPrevented;
    };
    return { page, box, show, texts, wheel, fixture };
  }

  const numbered = Array.from({ length: 5000 }, (_, i) => `line ${i}`).join('\n');
  const at = (n: number): Focus => ({ ranges: [line(numbered, n)] });

  it('keeps the focused line in the middle of a few of 5000, dimming those before', async () => {
    const { show, texts } = await render(numbered, at(4000));
    expect(texts('li.middle')).toEqual(['line 4000']);
    expect(texts('li.current mark')).toEqual(['line 4000']);
    expect(texts('li')).toHaveLength(7);
    expect(texts('li.past')).toEqual(['line 3997', 'line 3998', 'line 3999']);

    await show({ ranges: [line(numbered, 4999)], dim: false });
    expect(texts('li.middle')).toEqual(['line 4999']);
    expect(texts('li')).toHaveLength(4);
    expect(texts('li.past')).toEqual([]);
  });

  it('follows the first range given, not the lowest', async () => {
    const { texts } = await render(numbered, { ranges: [line(numbered, 4000), line(numbered, 3999)] });
    expect(texts('li.middle')).toEqual(['line 4000']);
    expect(texts('li.current mark')).toEqual(['line 3999', 'line 4000']);
  });

  it('starts at the first line without a focus, and tints the box for all', async () => {
    const { box, show, texts } = await render(numbered);
    expect(texts('li.middle')).toEqual(['line 0']);
    expect(texts('mark, li.current, li.past')).toEqual([]);
    await show('all');
    expect(box.classList).toContain('all');
    expect(texts('li.middle')).toEqual(['line 0']);
  });

  it('shows a slice of a 20k line, gliding along it with the focus in view', async () => {
    const text = '0123456789'.repeat(2000);
    const one = (i: number): Focus => ({ ranges: [[i, i + 1]] });
    let frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => frames.push(frame));
    const { show, texts, fixture } = await render(text, one(15_000));
    // Without layout a row holds 38 characters, and one more is rendered.
    expect(texts('li')[0]).toHaveLength(39);
    const left = () => 15_000 - texts('li')[0]!.indexOf(texts('mark')[0]!);
    const before = left();
    await show(one(15_200));
    const run = async () => {
      now += 16;
      const due = frames;
      frames = [];
      due.forEach((frame) => frame(now));
      await fixture.whenStable();
    };
    await run();
    expect(texts('mark')).toEqual(['0']);
    expect(left()).toBeGreaterThan(before);
    while (frames.length) await run();
    // The focus ends a quarter of the row from its right edge.
    expect(texts('li')[0]!.indexOf('0', 20)).toBe(28);
  });

  it('turns for a small slow move only, and not under reduced motion', async () => {
    const { show } = await render(numbered, at(10));
    await show(at(11));
    expect(animate).toHaveBeenCalledTimes(1);
    await show(at(100));
    now -= 990;
    await show(at(101));
    expect(animate).toHaveBeenCalledTimes(1);

    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    await show(at(102));
    expect(animate).toHaveBeenCalledTimes(1);
  });

  it('stays on the last line used when a step has no range, and starts at 0 for a new text', async () => {
    const { fixture, show, texts } = await render(numbered, at(40));
    await show(undefined);
    expect(texts('li.middle')).toEqual(['line 40']);
    fixture.componentRef.setInput('text', 'other\ntext');
    await fixture.whenStable();
    expect(texts('li.middle')).toEqual(['other']);
  });

  it('moves by hand until the focus changes, leaving the page to scroll at the ends', async () => {
    const { show, texts, wheel, box, fixture } = await render(numbered, at(0));
    expect(await wheel(-100)).toBe(false);
    expect(await wheel(90)).toBe(true);
    expect(texts('li.middle')).toEqual(['line 3']);

    const touch = async (type: string, clientY: number) => {
      const event = new Event(type, { cancelable: true });
      Object.assign(event, { touches: [{ clientX: 0, clientY }] });
      box.dispatchEvent(event);
      await fixture.whenStable();
      return event.defaultPrevented;
    };
    await touch('touchstart', 100);
    expect(await touch('touchmove', 40)).toBe(true);
    expect(texts('li.middle')).toEqual(['line 5']);

    await show(at(0));
    expect(texts('li.middle')).toEqual(['line 5']);
    await show(at(1));
    expect(texts('li.middle')).toEqual(['line 1']);
    await show(at(4999));
    expect(await wheel(100)).toBe(false);
  });
});
