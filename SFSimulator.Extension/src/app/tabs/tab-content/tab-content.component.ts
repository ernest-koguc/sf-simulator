import { booleanAttribute, ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { NgScrollbar, type ScrollbarAppearance } from 'ngx-scrollbar';
import { SettingsService } from '../../services/SettingsService';

@Component({
  selector: 'tab-content',
  imports: [HlmScrollArea, NgScrollbar],
  styles: `
    :host {
      flex: 0 1 auto;
      min-height: 0;
    }

    :host(:not([hidden])) {
      display: flex;
      flex-direction: column;
    }

    ng-scrollbar {
      min-height: 0;
    }
  `,
  template: `
    <ng-scrollbar hlm [appearance]="appearance()" [style.height.px]="settings.maxHeight()">
      <div class="pr-3" [class.h-full]="fullHeight()">
        <ng-content />
      </div>
    </ng-scrollbar>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabContentComponent {
  protected readonly settings = inject(SettingsService);
  readonly appearance = input<ScrollbarAppearance>('native');
  readonly fullHeight = input(false, { transform: booleanAttribute });
}
