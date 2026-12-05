import {
  columnResizingFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  type Column,
  type RowData,
} from '@tanstack/angular-table';

export const simulationTableFeatures = tableFeatures({
  columnVisibilityFeature,
  columnSizingFeature,
  columnResizingFeature,
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

export function getWinRateHue(winRatio: number): number {
  return winRatio <= 0.75 ? (winRatio / 0.75) * 55 : 55 + ((winRatio - 0.75) / 0.25) * 75;
}

export function clearColumnSorting<T extends RowData>(event: MouseEvent, column: Column<typeof simulationTableFeatures, T>): void {
  if (column.getIsSorted()) {
    event.preventDefault();
    column.clearSorting();
  }
}
