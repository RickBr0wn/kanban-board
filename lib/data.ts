export type Priority = 'low' | 'medium' | 'high' | 'critical'
export type LabelColor = 'red' | 'orange' | 'yellow' | 'green' | 'blue' | 'purple'

export type Card = {
  id: string
  columnId: string
  title: string
  description?: string
  dueDate?: string
  priority?: Priority
  labels?: LabelColor[]
  order: number
  createdAt: string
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
  cards: Card[]
}

export type Board = {
  id: string
  title: string
  createdAt: string
  columns: Column[]
}
