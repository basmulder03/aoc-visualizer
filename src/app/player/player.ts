import { computed, DestroyRef, inject, Injectable, InjectionToken, signal } from '@angular/core';
import { Answer, Part, Step } from '../puzzles/puzzle';
import { PlayerRequest, PlayerResponse } from './protocol';
import { BLOCK_SIZE } from './session';
import { secondsLeft, Speed, speedAt } from './timing';

export type PlayerWorker = Pick<Worker, 'postMessage' | 'onmessage' | 'onerror' | 'terminate'>;

export const PLAYER_WORKER = new InjectionToken<PlayerWorker>('PLAYER_WORKER', {
  providedIn: 'root',
  factory: () => new Worker(new URL('./player.worker', import.meta.url), { type: 'module' }),
});

const TICK_MS = 40;

/** Playback of one solver run. The steps live in the worker; one block of them is held here. */
@Injectable()
export class Player {
  private readonly worker = inject(PLAYER_WORKER);
  /** Id of the latest load. Responses with any other id are stale. */
  private id = 0;
  private block?: { from: number; steps: Step[] };
  private waiting = false;
  private timer?: ReturnType<typeof setInterval>;
  /** Fraction of a step left over from earlier ticks, for slow speeds. */
  private carry = 0;

  /** 0 while loading. */
  readonly total = signal(0);
  readonly answer = signal<Answer | undefined>(undefined);
  readonly index = signal(0);
  /** The latest step received; lags behind `index` while a block is on its way. */
  readonly shown = signal<{ index: number; step: Step } | undefined>(undefined);
  readonly playing = signal(false);
  /** Steps per second, or `'auto'` to follow the size of the run. */
  readonly speed = signal<Speed>('auto');
  /** Steps per second being played right now, 0 when paused. */
  readonly rate = computed(() =>
    this.playing() ? speedAt(this.speed(), this.index(), Math.max(0, this.total() - 1)) : 0,
  );
  /** Time left at the current speed. */
  readonly secondsLeft = computed(() =>
    secondsLeft(this.speed(), this.index(), Math.max(0, this.total() - 1)),
  );
  readonly error = signal('');

  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<PlayerResponse>) => this.receive(data);
    this.worker.onerror = (event) => this.fail(event.message || 'The worker failed to run');
    inject(DestroyRef).onDestroy(() => {
      this.pause();
      this.worker.terminate();
    });
  }

  load(year: number, day: number, part: Part, input: string): void {
    this.pause();
    this.block = undefined;
    this.waiting = false;
    this.total.set(0);
    this.answer.set(undefined);
    this.index.set(0);
    this.shown.set(undefined);
    this.error.set('');
    const request: PlayerRequest = { type: 'load', id: ++this.id, year, day, part, input };
    this.worker.postMessage(request);
  }

  seek(index: number): void {
    this.index.set(Math.max(0, Math.min(index, this.total() - 1)));
    this.update();
  }

  /** Pauses and moves `delta` steps. */
  step(delta: number): void {
    this.pause();
    this.seek(this.index() + delta);
  }

  play(): void {
    if (this.playing() || !this.total()) return;
    if (this.index() === this.total() - 1) this.seek(0);
    this.carry = 0;
    this.playing.set(true);
    this.timer = setInterval(() => this.tick(), TICK_MS);
  }

  pause(): void {
    clearInterval(this.timer);
    this.playing.set(false);
  }

  private tick(): void {
    const shown = this.shown();
    if (shown?.index !== this.index()) return; // still waiting for the worker
    const due = (speedAt(this.speed(), this.index(), this.total() - 1) * TICK_MS) / 1000;
    this.carry += due;
    // A step's weight only counts while no tick can cross more than one step, as only the current
    // step's weight is known here. 0.5 is the smallest weight.
    const cost = due <= 0.5 ? (shown.step.weight ?? 1) : 1;
    const steps = Math.floor(this.carry / cost);
    this.carry -= steps * cost;
    if (steps) this.seek(this.index() + steps);
    if (this.index() === this.total() - 1) this.pause();
  }

  /** Shows the step at `index`, first asking for its block if needed (one request at a time). */
  private update(): void {
    if (!this.total()) return;
    const index = this.index();
    const from = index - (index % BLOCK_SIZE);
    if (this.block?.from === from) {
      this.shown.set({ index, step: this.block.steps[index - from] });
    } else if (!this.waiting) {
      this.waiting = true;
      this.worker.postMessage({ type: 'steps', id: this.id, from, count: BLOCK_SIZE });
    }
  }

  private receive(response: PlayerResponse): void {
    if (response.id !== this.id) return;
    if (response.type === 'error') return this.fail(response.message);
    if (response.type === 'loaded') {
      this.total.set(response.total);
      this.answer.set(response.answer);
    } else {
      this.waiting = false;
      this.block = response;
    }
    this.update();
  }

  private fail(message: string): void {
    this.pause();
    this.error.set(message);
  }
}
