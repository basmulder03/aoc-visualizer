import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  InjectionToken,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';
import { Generated, Part, Puzzle } from '../puzzles/puzzle';
import { GenerateRequest } from './generate';

export type GenerateWorker = Pick<Worker, 'postMessage' | 'onmessage' | 'onerror' | 'terminate'>;

/** Makes a worker for one generation, so that terminating it cancels. */
export const GENERATE_WORKER = new InjectionToken<() => GenerateWorker>('GENERATE_WORKER', {
  providedIn: 'root',
  factory: () => () =>
    new Worker(new URL('./generate.worker', import.meta.url), { type: 'module' }),
});

const DEFAULT_SEED = 1;

/** A generated input and what it was asked for; `confirmed` if it may replace the user's own. */
export type Made = Pick<GenerateRequest, 'year' | 'day' | 'part'> & { input: string; confirmed?: true };

/** Makes an input with the answer the visitor wants, for days that have a generator. */
@Component({
  selector: 'app-generator-control',
  templateUrl: './generator-control.html',
  styleUrl: './generator-control.css',
})
export class GeneratorControl {
  readonly puzzle = input.required<Puzzle>();
  readonly part = input.required<Part>();
  /** Whether the input in use was pasted by the user, which is only replaced if they agree. */
  readonly pasted = input.required<boolean>();
  readonly loading = input.required<boolean>();
  readonly generated = output<Made>();

  private readonly makeWorker = inject(GENERATE_WORKER);
  private worker?: GenerateWorker;

  protected readonly fields = computed(() => this.puzzle().generator!.fields(this.part()));
  protected readonly values = linkedSignal(() =>
    Object.fromEntries(this.fields().map((field) => [field.name, field.default])),
  );
  protected readonly textFields = computed(
    () => this.puzzle().generator!.textFields?.(this.part()) ?? [],
  );
  protected readonly words = linkedSignal(() =>
    Object.fromEntries(this.textFields().map((field) => [field.name, field.default])),
  );
  protected readonly seed = signal(DEFAULT_SEED);
  protected readonly running = signal(false);
  protected readonly error = signal('');
  /** A generated input waiting for the user to agree to replace theirs. */
  protected readonly waiting = signal<Made | undefined>(undefined);

  constructor() {
    // What was asked for one day or part must not arrive on another.
    effect(() => {
      this.puzzle();
      this.part();
      untracked(() => this.cancel());
    });
    inject(DestroyRef).onDestroy(() => this.cancel());
  }

  protected set(name: string, value: number): void {
    this.values.update((values) => ({ ...values, [name]: value }));
  }

  protected setWord(name: string, value: string): void {
    this.words.update((words) => ({ ...words, [name]: value }));
  }

  protected generate(): void {
    this.cancel();
    this.running.set(true);
    const worker = (this.worker = this.makeWorker());
    const { year, day } = this.puzzle();
    const request: GenerateRequest = {
      year,
      day,
      part: this.part(),
      values: this.values(),
      words: this.words(),
      seed: this.seed(),
    };
    worker.onmessage = ({ data }: MessageEvent<Generated>) => this.receive(data, request);
    worker.onerror = () =>
      this.receive({ error: 'The generator failed to run.', kind: 'unsupported' }, request);
    worker.postMessage(request);
  }

  /** Stops any generation and forgets its outcome. */
  protected cancel(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.running.set(false);
    this.error.set('');
    this.waiting.set(undefined);
  }

  protected replace(made: Made): void {
    this.waiting.set(undefined);
    this.generated.emit({ ...made, confirmed: true });
  }

  private receive(result: Generated, { year, day, part }: GenerateRequest): void {
    this.cancel();
    if ('error' in result) this.error.set(result.error);
    else if (this.pasted()) this.waiting.set({ year, day, part, input: result.input });
    else this.generated.emit({ year, day, part, input: result.input });
  }
}
