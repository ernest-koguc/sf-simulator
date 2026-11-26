import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSliderImports } from '@spartan-ng/helm/slider';
import { MIN_TAB_HEIGHT, MIN_WINDOW_OPACITY, SettingsService } from '../../services/SettingsService';

@Component({
  selector: 'settings-tab',
  imports: [HlmFieldImports, HlmInputImports, HlmSliderImports],
  templateUrl: './settings-tab.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsTabComponent {
  protected readonly settings = inject(SettingsService);
  protected readonly minHeight = MIN_TAB_HEIGHT;
  protected readonly minOpacityPercent = MIN_WINDOW_OPACITY * 100;
  protected readonly opacityPercent = computed(() => Math.round(this.settings.opacity() * 100));

  protected updateMaxHeight(input: HTMLInputElement): void {
    this.settings.setMaxHeight(input.valueAsNumber);
    input.valueAsNumber = this.settings.maxHeight();
  }
}
