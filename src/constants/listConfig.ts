// Shared FlatList tuning for long vertical lists. `removeClippedSubviews` saves
// memory but can leave blank cells on complex nested layouts, which is why this
// is an opt-in set.
export const VERTICAL_LIST_PERF_PROPS = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 10,
  windowSize: 7,
  updateCellsBatchingPeriod: 50,
  removeClippedSubviews: true,
} as const;
