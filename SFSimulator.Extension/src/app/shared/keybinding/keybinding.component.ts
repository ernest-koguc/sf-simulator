import { ChangeDetectionStrategy, Component, computed, input, model, signal } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { type Keybinding, keybindingFromEvent, keybindingLabels } from './keybinding';

@Component({
  selector: 'app-keybinding',
  imports: [HlmButton],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button #recorder hlmBtn type="button" variant="outline" size="sm" data-keybinding-control
        [id]="controlId()" [attr.data-keybinding-recording]="recording() ? '' : null"
        (click)="recording.set(true)" (blur)="recording.set(false)"
        (keydown)="onKeydown($event)" (sf-lab-keydown)="onKeydown($event)">
        @if (recording()) {
          Press a shortcut…
        } @else if (value()) {
          @for (key of shortcutKeys(); track $index) {
            @if (!$first) {
              <span class="text-xs text-muted-foreground">+</span>
            }
            <kbd class="inline-flex h-5 min-w-5 items-center justify-center rounded-sm border border-b-2
              border-primary/40 bg-muted/50 px-1.5 font-mono text-xs leading-none">{{ key }}</kbd>
          }
        } @else {
          Set shortcut
        }
      </button>
      @if (value() && !recording()) {
        <button hlmBtn type="button" variant="ghost" size="sm" data-keybinding-control
          (click)="clear(recorder)">Clear</button>
      }
    </div>
    <p class="mt-1 text-xs text-muted-foreground" [class.invisible]="!recording()">Press Esc to cancel.</p>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KeybindingComponent {
  public readonly controlId = input.required<string>();
  public readonly value = model<Keybinding | null>(null);
  protected readonly recording = signal(false);
  protected readonly shortcutKeys = computed(() => {
    const binding = this.value();
    return binding ? keybindingLabels(binding) : [];
  });

  protected onKeydown(event: Event): void {
    if (!this.recording() || !(event instanceof KeyboardEvent) || event.key === 'Tab') {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (event.repeat) {
      return;
    }

    if (event.key === 'Escape') {
      this.recording.set(false);
      return;
    }

    const binding = keybindingFromEvent(event);
    if (binding) {
      this.value.set(binding);
      this.recording.set(false);
    }
  }

  protected clear(recorder: HTMLButtonElement): void {
    this.value.set(null);
    this.recording.set(false);
    recorder.focus();
  }
}
