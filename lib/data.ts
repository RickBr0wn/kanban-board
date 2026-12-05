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
  cards: Card[]
}

export type Board = {
  id: string
  title: string
  createdAt: string
  columns: Column[]
}
