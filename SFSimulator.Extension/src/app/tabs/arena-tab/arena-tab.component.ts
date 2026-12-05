import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideCircleAlert, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadge } from '@spartan-ng/helm/badge';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { createColumnHelper, FlexRender, injectTable } from '@tanstack/angular-table';
import { NgScrollbar } from 'ngx-scrollbar';
import { ArenaSimulator } from '../../services/ArenaSimulator';
import { WarningService } from '../../services/WarningService';
import { clearColumnSorting, getWinRateHue, simulationTableFeatures as features } from '../simulation-table';

type ArenaRow = ReturnType<ArenaSimulator['opponents']>[number];

const column = createColumnHelper<typeof features, ArenaRow>();
const columns = column.columns([
  column.accessor('name', { header: 'Name', size: 200, minSize: 110, sortDescFirst: false }),
  column.accessor('winRatio', { header: 'WR', size: 64, minSize: 54, sortUndefined: 'last' }),
]);

@Component({
  selector: 'arena-tab',
  imports: [PercentPipe, HlmAlertImports, HlmBadge, HlmButton, HlmScrollArea, HlmSpinner, HlmTableImports, FlexRender, NgIcon, NgScrollbar],
  providers: [provideIcons({ lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideCircleAlert, lucideRefreshCw })],
  templateUrl: './arena-tab.component.html',
  styleUrl: '../simulation-table.css',
  styles: `
    .simulation-row.stale {
      color: var(--muted-foreground);
    }

    .simulation-row.stale.has-win-rate::after {
      background: var(--muted-foreground);
      opacity: 0.5;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArenaTabComponent {
  protected readonly arena = inject(ArenaSimulator);
  protected readonly scrollWarning = inject(WarningService).playerScrollWarning;
  protected readonly clearColumnSorting = clearColumnSorting;
  protected readonly getWinRateHue = getWinRateHue;

  protected readonly table = injectTable(() => ({
    features,
    columns,
    data: this.arena.opponents(),
    getRowId: row => String(row.id),
    defaultColumn: { maxSize: 480 },
    columnResizeMode: 'onChange',
    enableMultiSort: false,
  }));
}
