import { PercentPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideCircleAlert, lucideEraser, lucideRefreshCw } from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { createColumnHelper, FlexRender, injectTable, type SortingState } from '@tanstack/angular-table';
import { NgScrollbar } from 'ngx-scrollbar';
import { ArenaSimulator } from '../../services/ArenaSimulator';
import { WarningService } from '../../services/WarningService';
import { clearColumnSorting, getWinRateHue, simulationTableFeatures as features } from '../simulation-table';

type ArenaRow = ReturnType<ArenaSimulator['opponents']>['current'][number];

const column = createColumnHelper<typeof features, ArenaRow>();
const columns = column.columns([
  column.accessor('name', { header: 'Name', size: 200, minSize: 110, sortDescFirst: false }),
  column.accessor('winRatio', { header: 'WR', size: 64, minSize: 54, sortUndefined: 'last' }),
]);

@Component({
  selector: 'arena-tab',
  imports: [PercentPipe, HlmAlertImports, HlmButton, HlmScrollArea, HlmSpinner, HlmTableImports, FlexRender, NgIcon, NgScrollbar],
  providers: [provideIcons({ lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideCircleAlert, lucideEraser, lucideRefreshCw })],
  templateUrl: './arena-tab.component.html',
  styleUrl: '../simulation-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ArenaTabComponent {
  protected readonly arena = inject(ArenaSimulator);
  protected readonly scrollWarning = inject(WarningService).playerScrollWarning;
  protected readonly clearColumnSorting = clearColumnSorting;
  protected readonly getWinRateHue = getWinRateHue;

  protected readonly tables = [
    {
      title: 'Current arena opponents',
      table: this.createTable(() => this.arena.opponents().current, [{ id: 'winRatio', desc: true }]),
      simulation: this.arena.currentSimulation,
      refreshTitle: 'Refresh arena opponents',
      canClear: false,
    },
    {
      title: 'Other players',
      table: this.createTable(() => this.arena.opponents().others),
      simulation: this.arena.otherPlayersSimulation,
      refreshTitle: 'Refresh other players',
      canClear: true,
    },
  ];

  private createTable(rows: () => ArenaRow[], sorting: SortingState = []) {
    return injectTable(() => ({
      features,
      columns,
      data: rows(),
      getRowId: row => String(row.id),
      defaultColumn: { maxSize: 480 },
      columnResizeMode: 'onChange',
      enableMultiSort: false,
      initialState: { sorting },
    }));
  }
}
