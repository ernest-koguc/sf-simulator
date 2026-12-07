import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { DecimalPipe, PercentPipe } from '@angular/common';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmScrollArea } from '@spartan-ng/helm/scroll-area';
import { HlmSpinner } from '@spartan-ng/helm/spinner';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { NgScrollbar } from 'ngx-scrollbar';
import { catchError, filter, map, of, startWith, switchMap, takeUntil } from 'rxjs';
import { lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideChevronDown, lucideCircleAlert, lucideRefreshCw } from '@ng-icons/lucide';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  createColumnHelper,
  FlexRender,
  functionalUpdate,
  injectTable,
  type ColumnSizingState,
} from '@tanstack/angular-table';
import { BigNumberPipe } from '../../pipes/big-number.pipe';
import { DungeonSimulator, DungeonTypeEnum, type SimulateDungeonResponse } from '../../services/DungeonSimulator';
import { GameDataPreferences } from '../../services/GameDataPreferences';
import { SessionManager } from '../../services/SessionManager';
import { SettingsService } from '../../services/SettingsService';
import { getSimulationErrorMessage } from '../../services/SimulationErrors';
import { WarningService } from '../../services/WarningService';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceWithMaxWait } from '../../utils/debounceWithMaxWait';
import { clearColumnSorting, getWinRateHue, simulationTableFeatures as features } from '../simulation-table';

type DungeonRow = SimulateDungeonResponse & {
  mushroomCost: { average: number; for95Percent: number } | null;
  winRateHue: number;
};

const dungeonTypeOrder: Record<DungeonTypeEnum, number> = {
  [DungeonTypeEnum.Default]: 0,
  [DungeonTypeEnum.Shadow]: 1,
  [DungeonTypeEnum.Class]: 2,
  [DungeonTypeEnum.Tower]: 3,
  [DungeonTypeEnum.Twister]: 4,
  [DungeonTypeEnum.Sandstorm]: 5,
  [DungeonTypeEnum.LoopOfIdols]: 6,
};

const column = createColumnHelper<typeof features, DungeonRow>();
const columns = column.columns([
  column.accessor(row => dungeonTypeOrder[row.dungeonMetadata.dungeonType], {
    id: 'name', header: 'Name', size: 124, minSize: 64, sortDescFirst: false, enableHiding: false,
    sortUndefined: 'last',
  }),
  column.accessor('winRatio', { id: 'wr', header: 'WR', size: 52, minSize: 48 }),
  column.accessor(row => row.dungeonMetadata.experience, {
    id: 'xp', header: 'XP', size: 48, minSize: 40,
  }),
  column.group({
    id: 'mushrooms',
    header: 'Mushrooms',
    columns: column.columns([
      column.accessor(row => row.mushroomCost?.average, {
        id: 'average', header: 'Avg.', size: 68, minSize: 64, sortDescFirst: false, sortUndefined: 'last',
      }),
      column.accessor(row => row.mushroomCost?.for95Percent, {
        id: 'budget', header: '95%', size: 68, minSize: 64, sortDescFirst: false, sortUndefined: 'last',
      }),
    ]),
  }),
]);

@Component({
  selector: 'dungeon-tab',
  imports: [DecimalPipe, PercentPipe, BigNumberPipe, HlmAlertImports, HlmButton, HlmScrollArea, HlmSpinner, HlmTableImports, FlexRender, NgIcon, NgScrollbar],
  providers: [provideIcons({ lucideArrowDown, lucideArrowDownUp, lucideArrowUp, lucideChevronDown, lucideRefreshCw, lucideCircleAlert })],
  templateUrl: './dungeon-tab.component.html',
  styleUrls: ['../simulation-table.css', './dungeon-tab.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DungeonTabComponent {
  public dungeonSimulator = inject(DungeonSimulator);
  public sessionManager = inject(SessionManager);
  public warningService = inject(WarningService);
  public warnings = this.warningService.dungeonWarnings;
  private readonly settings = inject(SettingsService);
  private readonly gameData = inject(GameDataPreferences);

  readonly dungeonTypeToColorMap: Record<DungeonTypeEnum, string | undefined> =
    {
      [DungeonTypeEnum.Default]: 'text-yellow-50',
      [DungeonTypeEnum.Shadow]: 'text-purple-300',
      [DungeonTypeEnum.Class]: 'text-indigo-300',
      [DungeonTypeEnum.Twister]: 'text-indigo-200',
      [DungeonTypeEnum.Tower]: 'text-amber-200',
      [DungeonTypeEnum.LoopOfIdols]: 'text-rose-300',
      [DungeonTypeEnum.Sandstorm]: 'text-yellow-200',
    };

  private readonly manualTrigger = signal(0);
  private readonly sharingDisabled = toObservable(this.gameData.simulationsEnabled).pipe(filter(enabled => !enabled));
  private readonly simulationInput = computed(() => ({
    fightable: this.sessionManager.fightable(),
    dungeons: this.sessionManager.dungeons(),
    enabled: this.gameData.simulationsEnabled(),
    manualTrigger: this.manualTrigger(),
  }));

  triggerSimulation() {
    this.manualTrigger.update(t => t + 1);
  }

  private readonly simulation$ = toObservable(this.simulationInput).pipe(
    debounceWithMaxWait(500, 5000),

    switchMap(({ fightable, dungeons, enabled }) => {
      if (!enabled || !this.gameData.simulationsEnabled() || !fightable || !dungeons) {
        return of({
          status: 'idle' as const,
          data: null
        });
      }

      return this.dungeonSimulator
        .simulateOpenDungeons(fightable, dungeons)
        .pipe(
          map(response => ({
            status: 'success' as const,
            data: response,
          })),

          catchError((error: unknown) => of({
            status: 'error' as const,
            data: null,
            message: getSimulationErrorMessage(error, 'dungeons')
          })),

          startWith({
            status: 'loading' as const,
            data: null
          }),
          takeUntil(this.sharingDisabled),
        );
    })
  );

  readonly simulation = toSignal(this.simulation$, {
    initialValue: {
      status: 'idle' as const,
      data: null
    }
  });

  readonly isSimulating = computed(
    () => this.simulation().status === 'loading'
  );

  readonly simulationResult = computed(
    (): DungeonRow[] | null => this.simulation().data?.map(result => ({
      ...result,
      mushroomCost: this.getMushroomCost(result.winRatio),
      winRateHue: getWinRateHue(result.winRatio),
    })) ?? null
  );

  private readonly draftColumnWidths = signal<ColumnSizingState | null>(null);

  protected readonly table = injectTable(() => ({
    features,
    columns,
    data: this.simulationResult() ?? [],
    defaultColumn: { maxSize: 480 },
    columnResizeMode: 'onChange',
    enableMultiSort: false,
    initialState: { sorting: [{ id: 'wr', desc: true }] },
    state: {
      columnVisibility: this.settings.dungeonColumnVisibility(),
      columnSizing: this.draftColumnWidths() ?? this.settings.dungeonColumnWidths(),
    },
    onColumnVisibilityChange: updater => {
      this.settings.setDungeonColumnVisibility(functionalUpdate(updater, this.settings.dungeonColumnVisibility()));
    },
    onColumnSizingChange: updater => {
      this.draftColumnWidths.update(widths => functionalUpdate(updater, widths ?? this.settings.dungeonColumnWidths()));
    },
  }));

  protected readonly hidableColumns = computed(() => this.table.getAllLeafColumns().filter(column => column.getCanHide()));
  protected readonly showColumnOptions = signal(false);
  protected readonly columnTitles: Record<string, string> = {
    name: 'Sort by dungeon type',
    wr: 'Sort by win rate',
    xp: 'Sort by experience',
    average: 'Average mushrooms spent to get the first win',
    budget: 'Mushrooms needed for at least a 95% chance of winning',
  };

  readonly simulationError = computed(() => {
    const simulation = this.simulation();
    return simulation.status === 'error' ? simulation.message : null;
  });

  constructor() {
    effect(() => {
      const widths = this.draftColumnWidths();
      if (widths && !this.table.atoms.columnResizing.get().isResizingColumn) {
        this.settings.setDungeonColumnWidths(widths);
        this.draftColumnWidths.set(null);
      }
    });
  }

  protected readonly clearColumnSorting = clearColumnSorting;

  private getMushroomCost(winRatio: number) {
    if (!(winRatio > 0 && winRatio <= 1)) {
      return null;
    }

    return {
      average: 1 / winRatio,
      for95Percent: winRatio === 1 ? 1 : Math.ceil(Math.log1p(-0.95) / Math.log1p(-winRatio)),
    };
  }
}
