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

/** Makes an input with the answer the visitor wants, for days that have a generator. */
@Component({
  selector: 'app-generator-control',
  templateUrl: './generator-control.html',
  styleUrl: './generator-control.css',
})
export class GeneratorControl {
  readonly puzzle = input.required<Puzzle>();
  readonly part = input.required<Part>();
  /** Whether the input in use is the user's own, which is only replaced if they agree. */
  readonly own = input.required<boolean>();
  readonly loading = input.required<boolean>();
  readonly generated = output<string>();

  private readonly makeWorker = inject(GENERATE_WORKER);
  private worker?: GenerateWorker;

  protected readonly fields = computed(() => this.puzzle().generator!.fields(this.part()));
  protected readonly values = linkedSignal(() =>
    Object.fromEntries(this.fields().map((field) => [field.name, field.default])),
  );
  protected readonly seed = signal(DEFAULT_SEED);
  protected readonly running = signal(false);
  protected readonly error = signal('');
  /** A generated input waiting for the user to agree to replace theirs. */
  protected readonly waiting = signal<string | undefined>(undefined);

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

  protected generate(): void {
    this.cancel();
    this.running.set(true);
    const worker = (this.worker = this.makeWorker());
    worker.onmessage = ({ data }: MessageEvent<Generated>) => this.receive(data);
    worker.onerror = () =>
      this.receive({ error: 'The generator failed to run.', kind: 'unsupported' });
    const { year, day } = this.puzzle();
    const request: GenerateRequest = {
      year,
      day,
      part: this.part(),
      values: this.values(),
      seed: this.seed(),
    };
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

  protected replace(input: string): void {
    this.waiting.set(undefined);
    this.generated.emit(input);
  }

  private receive(result: Generated): void {
    this.cancel();
    if ('error' in result) this.error.set(result.error);
    else if (this.own()) this.waiting.set(result.input);
    else this.generated.emit(result.input);
  }
}
