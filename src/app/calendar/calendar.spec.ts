import { TestBed } from '@angular/core/testing';
import { days as built } from '../puzzles/2015/index';
import { days as built2016 } from '../puzzles/2016/index';
import { days as built2017 } from '../puzzles/2017/index';
import { Calendar, TODAY } from './calendar';

const builtDays = Object.keys(built);

describe('Calendar', () => {
  async function render(today = new Date(2026, 10, 30)) {
    TestBed.configureTestingModule({ providers: [{ provide: TODAY, useValue: today }] });
    const fixture = TestBed.createComponent(Calendar);
    fixture.componentRef.setInput('year', 2015);
    fixture.componentRef.setInput('day', 1);
    const picked: unknown[] = [];
    fixture.componentInstance.picked.subscribe((p) => picked.push(p));
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const days = () => [...page.querySelectorAll<HTMLButtonElement>('.days button')];
    const years = () => [...page.querySelectorAll<HTMLButtonElement>('.years button')];
    const openYear = async (year: number) => {
      years().find((b) => b.textContent === `${year}`)!.click();
      await fixture.whenStable();
    };
    const pressed = () =>
      years().filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
    const current = () =>
      days().filter((b) => b.hasAttribute('aria-current')).map((b) => b.textContent);
    return { days, years, openYear, pressed, current, picked };
  }

  it('has a tab for each year from 2015 to 2025', async () => {
    const { years } = await render();
    expect(years().map((b) => +b.textContent!)).toEqual(
      [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
    );
  });

  it.each([
    [new Date(2025, 0, 1), 2025],
    [new Date(2026, 11, 1), 2026],
    [new Date(2027, 10, 30), 2026],
    [new Date(2027, 11, 1), 2027],
  ])('on %s has tabs up to %i, the last with 12 days', async (today, last) => {
    const { years, days, openYear } = await render(today);
    expect(years().at(-1)!.textContent).toBe(`${last}`);
    await openYear(last);
    expect(days().length).toBe(12);
  });

  it('shows 25 days up to 2024 and 12 from 2025', async () => {
    const { days, openYear } = await render();
    expect(days().length).toBe(25);
    await openYear(2024);
    expect(days().length).toBe(25);
    await openYear(2025);
    expect(days().length).toBe(12);
  });

  it('disables the days that are not built', async () => {
    const { days, openYear } = await render();
    expect(days().filter((b) => !b.disabled).map((b) => b.textContent)).toEqual(builtDays);
    await openYear(2018);
    expect(days().every((b) => b.disabled)).toBe(true);
  });

  it('shows the 25 days of 2016, enabling the built ones', async () => {
    const { days, openYear } = await render();
    await openYear(2016);
    expect(days().length).toBe(25);
    expect(days().filter((b) => !b.disabled).map((b) => b.textContent)).toEqual(
      Object.keys(built2016),
    );
  });

  it('shows the 25 days of 2017, enabling the built ones', async () => {
    const { days, openYear } = await render();
    await openYear(2017);
    expect(days().length).toBe(25);
    expect(days().filter((b) => !b.disabled).map((b) => b.textContent)).toEqual(
      Object.keys(built2017),
    );
  });

  it('marks the selected year and day, also after browsing away and back', async () => {
    const { openYear, pressed, current } = await render();
    expect(pressed()).toEqual(['2015']);
    expect(current()).toEqual(['1']);
    await openYear(2016);
    expect(pressed()).toEqual(['2016']);
    expect(current()).toEqual([]);
    await openYear(2015);
    expect(current()).toEqual(['1']);
  });

  it('titles a built day with its puzzle title, and an unbuilt one as not built yet', async () => {
    const { days, openYear } = await render();
    expect(days()[2].title).toBe('Day 3: Deliveries on a grid');
    expect(days()[2].getAttribute('aria-label')).toBe('Day 3: Deliveries on a grid');
    await openYear(2018); // not built yet
    expect(days()[0].title).toBe('Day 1: not built yet');
  });

  it('reports a click on a built day only', async () => {
    const { days, picked, openYear } = await render();
    days()[0].click();
    expect(picked).toEqual([{ year: 2015, day: 1 }]);
    await openYear(2018);
    days()[0].click();
    expect(picked).toEqual([{ year: 2015, day: 1 }]);
  });
});
