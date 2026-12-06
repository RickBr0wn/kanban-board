'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  pointerWithin,
  type CollisionDetection,
} from '@dnd-kit/core'
import {
  SortableContext,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import { useBoardStore } from '@/store/boardStore'
import { filterBoard, hasActiveFilters, toggle, NO_FILTERS, type BoardFilters } from '@/lib/boardFilters'
import { resolveDrop } from '@/lib/dropTarget'
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts'
import { KanbanColumn } from './Column'
import { BoardTabs } from './BoardTabs'
import { AddColumnForm } from './AddColumnForm'
import { DragPreview } from './DragPreview'
import { SearchBar } from './SearchBar'
import { ShortcutsModal } from './ShortcutsModal'
import { CardModal } from './CardModal'
import { importFromFile } from './BackupMenu'
import { ArchivePanel } from './ArchivePanel'
import { archivedCount } from '@/lib/archive'

// While dragging a column, only other columns count as drop targets.
const collisionDetection: CollisionDetection = (args) => {
  if (args.active.data.current?.type === 'column') {
    const columnOnly = {
      ...args,
      droppableContainers: args.droppableContainers.filter(
        (c) => c.data.current?.type === 'column'
      ),
    }
    const hits = pointerWithin(columnOnly)
    if (hits.length > 0) return hits
    return closestCenter(columnOnly)
  }
  return closestCenter(args)
}

export function KanbanBoard() {
  const { boards, activeBoardId, isLoading, setActiveBoard, addBoard, renameBoard, deleteBoard, addColumn, moveCard, moveColumn, signOut } =
    useBoardStore()
  const activeBoard = boards.find((b) => b.id === activeBoardId)

  const [filters, setFilters] = useState<BoardFilters>(NO_FILTERS)
  const [renamingBoardId, setRenamingBoardId] = useState<string | null>(null)
  const [addingColumn, setAddingColumn] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [quickAddColumnId, setQuickAddColumnId] = useState<string | null>(null)
  const [dragItem, setDragItem] = useState<{ id: string; type: 'card' | 'column' } | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    useBoardStore.getState().loadUserData()
  }, [])

  // Coming back to the tab: pick up anything changed on another device or tab.
  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible') useBoardStore.getState().refreshBoards()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  function handleAddBoard() {
    setRenamingBoardId(addBoard('New Board'))
  }

  useKeyboardShortcuts({
    onEscape: () => {
      setShortcutsOpen(false)
      setAddingColumn(false)
    },
    onFocusSearch: () => searchInputRef.current?.focus(),
    onToggleShortcuts: () => setShortcutsOpen((open) => !open),
    onNewBoard: handleAddBoard,
    onNewColumn: () => {
      if (activeBoard) setAddingColumn(true)
    },
    onNewCard: () => {
      if (activeBoard?.columns.length) setQuickAddColumnId(activeBoard.columns[0].id)
    },
  })

  const filteredBoard = useMemo(
    () => (activeBoard ? filterBoard(activeBoard, filters) : undefined),
    [activeBoard, filters]
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    // Only Space picks a card or column up. Enter is left free to open a card.
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter', 'Tab'] },
    })
  )

  function handleDragStart(event: DragStartEvent) {
    const type = event.active.data.current?.type ?? 'card'
    setDragItem({ id: event.active.id as string, type })
  }

  function handleDragEnd(event: DragEndEvent) {
    setDragItem(null)
    if (!activeBoard) return

    const action = resolveDrop(
      activeBoard,
      event.active.data.current?.type ?? 'card',
      event.active.id as string,
      (event.over?.id as string | undefined) ?? null
    )
    if (action?.type === 'moveColumn') moveColumn(activeBoard.id, action.columnId, action.toIndex)
    if (action?.type === 'moveCard') moveCard(action.cardId, action.toColumnId, action.toIndex)
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center bg-slate-200 dark:bg-slate-900 min-h-screen">
        <p className="text-slate-500 dark:text-slate-500 text-sm">Loading…</p>
      </div>
    )
  }

  if (boards.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center bg-slate-200 dark:bg-slate-900 min-h-screen">
        <div className="text-center">
          <p className="text-slate-500 dark:text-slate-400 mb-4">No boards yet</p>
          <button
            onClick={handleAddBoard}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500 transition-colors text-sm"
          >
            Create your first board
          </button>
          <button
            onClick={importFromFile}
            className="block mx-auto mt-3 text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
          >
            or import from a file
          </button>
        </div>
      </div>
    )
  }

  const draggedCard = dragItem?.type === 'card'
    ? activeBoard?.columns.flatMap((c) => c.cards).find((card) => card.id === dragItem.id)
    : undefined
  const draggedColumn = dragItem?.type === 'column'
    ? activeBoard?.columns.find((c) => c.id === dragItem.id)
    : undefined

  return (
    <div className="flex flex-col flex-1 bg-slate-200 dark:bg-slate-900 min-h-screen">
      <BoardTabs
        boards={boards}
        activeBoardId={activeBoardId}
        renamingBoardId={renamingBoardId}
        onSelect={setActiveBoard}
        onStartRename={setRenamingBoardId}
        onRename={(id, title) => {
          renameBoard(id, title)
          setRenamingBoardId(null)
        }}
        onCancelRename={() => setRenamingBoardId(null)}
        onDelete={deleteBoard}
        onAddBoard={handleAddBoard}
        onShowShortcuts={() => setShortcutsOpen(true)}
        onSignOut={async () => {
          // A full page load, not a client-side route change, so nothing from
          // the signed-in session is left in memory.
          if (await signOut()) window.location.assign('/')
        }}
      />

      <SearchBar
        inputRef={searchInputRef}
        searchQuery={filters.query}
        onSearchChange={(query) => setFilters((f) => ({ ...f, query }))}
        filterLabels={filters.labels}
        onToggleLabel={(l) => setFilters((f) => ({ ...f, labels: toggle(f.labels, l) }))}
        filterPriorities={filters.priorities}
        onTogglePriority={(p) => setFilters((f) => ({ ...f, priorities: toggle(f.priorities, p) }))}
        onClear={() => setFilters(NO_FILTERS)}
        hasFilters={hasActiveFilters(filters)}
        archivedCount={activeBoard ? archivedCount(activeBoard) : 0}
        onShowArchive={() => setArchiveOpen(true)}
      />

      {filteredBoard && (
        <DndContext
          id="board-dnd"
          sensors={sensors}
          collisionDetection={collisionDetection}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <main className="flex flex-1 gap-4 p-6 overflow-x-auto items-start">
            <SortableContext
              items={filteredBoard.columns.map((c) => c.id)}
              strategy={horizontalListSortingStrategy}
            >
              {filteredBoard.columns.map((column) => (
                <KanbanColumn
                  key={column.id}
                  column={column}
                  // The real count: while searching, `column` only holds matching cards.
                  totalCards={activeBoard?.columns.find((c) => c.id === column.id)?.cards.length ?? column.cards.length}
                  searchQuery={filters.query}
                />
              ))}
            </SortableContext>

            <AddColumnForm
              open={addingColumn}
              onOpen={() => setAddingColumn(true)}
              onClose={() => setAddingColumn(false)}
              onAdd={(title) => addColumn(filteredBoard.id, title)}
            />
          </main>

          <DragOverlay>
            <DragPreview card={draggedCard} column={draggedColumn} />
          </DragOverlay>
        </DndContext>
      )}

      {shortcutsOpen && <ShortcutsModal onClose={() => setShortcutsOpen(false)} />}
      {archiveOpen && activeBoard && <ArchivePanel board={activeBoard} onClose={() => setArchiveOpen(false)} />}
      {quickAddColumnId && (
        <CardModal mode="create" columnId={quickAddColumnId} onClose={() => setQuickAddColumnId(null)} />
      )}
    </div>
  )
}
