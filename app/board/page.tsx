import type { Metadata } from 'next'
import { KanbanBoard } from '@/components/Board'

export const metadata: Metadata = { title: 'Board' }

export default function Page() {
  return <KanbanBoard />
}
