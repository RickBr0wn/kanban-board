export type Priority = 'low' | 'medium' | 'high' | 'critical'
export type LabelColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple'

/** One subtask in a card's checklist. The id only needs to be unique within the card. */
export type ChecklistItem = {
  id: string
  text: string
  done: boolean
}

export type Card = {
  id: string
  columnId: string
  title: string
  description?: string
  dueDate?: string
  priority?: Priority
  labels?: LabelColor[]
  checklist?: ChecklistItem[]
  order: number
  createdAt: string
  /** When the card was archived. Only set on cards in a column's `archivedCards`. */
  archivedAt?: string
}

export type Column = {
  id: string
  boardId: string
  title: string
  order: number
  /** Cards here are finished, so their due dates are never shown as overdue. */
  isDone?: boolean
  /** Most cards this column should hold. Only a warning: never blocks a card. */
  cardLimit?: number
  /** The cards on the board, in order. Never includes archived cards. */
  cards: Card[]
  /** Cards archived from this column: hidden from the board but kept. */
  archivedCards?: Card[]
}

export type Board = {
  id: string
  title: string
  createdAt: string
  columns: Column[]
}
