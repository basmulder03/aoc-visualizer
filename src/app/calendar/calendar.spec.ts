import { TestBed } from '@angular/core/testing';
import { Calendar } from './calendar';

describe('Calendar', () => {
  async function render() {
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
    expect(days().filter((b) => !b.disabled).map((b) => b.textContent)).toEqual(['1']);
    await openYear(2016);
    expect(days().every((b) => b.disabled)).toBe(true);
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

  it('reports a click on a built day only', async () => {
    const { days, picked } = await render();
    days()[1].click();
    expect(picked).toEqual([]);
    days()[0].click();
    expect(picked).toEqual([{ year: 2015, day: 1 }]);
  });
});
