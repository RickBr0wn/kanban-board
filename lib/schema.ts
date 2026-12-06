// The database columns the app depends on, table by table.
//
// This is the one place they are listed. The store loads exactly these
// columns, and the pre-deploy check (scripts/check-schema.ts) makes sure each
// one exists in Supabase before a build is allowed to go live. So when a
// migration adds a column, add it here too: the app then reads it, and the
// build fails until the migration has been run.

export const LOADED_COLUMNS = {
  boards: ['id', 'title', 'created_at'],
  columns: ['id', 'board_id', 'title', 'order', 'is_done', 'card_limit'],
  cards: [
    'id', 'column_id', 'title', 'description', 'due_date', 'priority', 'labels',
    'checklist', 'order', 'created_at', 'archived_at',
  ],
  card_activity: ['id', 'card_id', 'kind', 'details', 'created_at'],
} as const

// Columns the app writes but never loads back.
const WRITE_ONLY_COLUMNS = {
  boards: ['user_id'],
  columns: [],
  cards: [],
  card_activity: [],
} as const

export type Table = keyof typeof LOADED_COLUMNS

/** Every column the app reads or writes, table by table. */
export const REQUIRED_COLUMNS: Record<Table, readonly string[]> = {
  boards: [...LOADED_COLUMNS.boards, ...WRITE_ONLY_COLUMNS.boards],
  columns: [...LOADED_COLUMNS.columns, ...WRITE_ONLY_COLUMNS.columns],
  cards: [...LOADED_COLUMNS.cards, ...WRITE_ONLY_COLUMNS.cards],
  card_activity: [...LOADED_COLUMNS.card_activity, ...WRITE_ONLY_COLUMNS.card_activity],
}

// Database functions the app calls, each with arguments that change nothing
// (empty lists), so the pre-deploy check can call them safely to see they exist.
const NO_ID = '00000000-0000-0000-0000-000000000000'
export const REQUIRED_FUNCTIONS: Record<string, Record<string, unknown>> = {
  set_card_positions: { p_column_id: NO_ID, p_card_ids: [] },
  set_column_positions: { p_board_id: NO_ID, p_column_ids: [] },
}

/** The column list for a Supabase `.select()` that loads a table. */
export function selectColumns(table: Table): string {
  return LOADED_COLUMNS[table].join(', ')
}
