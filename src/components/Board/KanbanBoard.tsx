import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import { Loader2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useTasks } from "@/hooks/useTasks"
import { useLabels } from "@/hooks/useLabels"
import type { Task } from "@/types"
import Column from "./Column"
import TaskModal from "../TaskModal"
import TaskDetail from "../TaskDetail"
import { TaskCardView } from "./TaskCard"
import SearchFilter from "../SearchFilter"

const columns = [
  { id: "todo", title: "To Do" },
  { id: "in_progress", title: "In Progress" },
  { id: "in_review", title: "In Review" },
  { id: "done", title: "Done" },
] as const

type ColumnId = (typeof columns)[number]["id"]

export default function KanbanBoard() {
  const { tasks, loading, error, updateTaskStatus, updateTask, createTask, fetchTasks, deleteTask } = useTasks()
  const { labels: userLabels } = useLabels()

  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [taskModalColumnId, setTaskModalColumnId] = useState<ColumnId>("todo")
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [priorityFilter, setPriorityFilter] = useState<"all" | Task["priority"]>("all")
  const [labelFilter, setLabelFilter] = useState<"all" | string>("all")

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return tasks
      .filter((t) => {
        if (!q) return true
        return (
          t.title.toLowerCase().includes(q) ||
          !!t.labels?.some((l) => l.name.toLowerCase().includes(q))
        )
      })
      .filter((t) => priorityFilter === "all" || t.priority === priorityFilter)
      .filter((t) => labelFilter === "all" || !!t.labels?.some((l) => l.id === labelFilter))
  }, [tasks, searchQuery, priorityFilter, labelFilter])

  const tasksByStatus = useMemo(() => {
    const map: Record<ColumnId, Task[]> = {
      todo: [],
      in_progress: [],
      in_review: [],
      done: [],
    }

    for (const task of filteredTasks) {
      map[task.status as ColumnId]?.push(task)
    }
    return map
  }, [filteredTasks])

  const isClearVisible = searchQuery.trim() !== "" || priorityFilter !== "all" || labelFilter !== "all"

  const onDragStart = (event: DragStartEvent) => {
    setActiveTaskId(String(event.active.id))
  }

  const onDragCancel = () => {
    setActiveTaskId(null)
  }

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) {
      setActiveTaskId(null)
      return
    }

    const taskId = String(active.id)
    const overId = String(over.id)

    const directColumn = columns.find((c) => c.id === overId)
    if (directColumn) {
      updateTaskStatus(taskId, directColumn.id)
      setActiveTaskId(null)
      return
    }

    // If we dropped "over" another task card, infer the target column
    // from the hovered task's current status.
    const overTask = tasks.find((t) => t.id === overId)
    if (overTask) {
      updateTaskStatus(taskId, overTask.status)
    }

    setActiveTaskId(null)
  }

  const openAddTask = (columnId: ColumnId) => {
    setTaskModalColumnId(columnId)
    setTaskModalOpen(true)
  }

  const selectedTaskId = selectedTask?.id

  useEffect(() => {
    if (!selectedTaskId) return
    const latest = tasks.find((t) => t.id === selectedTaskId)
    if (latest) {
      Promise.resolve().then(() => setSelectedTask(latest))
    }
  }, [tasks, selectedTaskId])

  useEffect(() => {
    const onTasksCleared = () => {
      void fetchTasks()
    }
    window.addEventListener("flowboard:tasksCleared", onTasksCleared)
    return () => window.removeEventListener("flowboard:tasksCleared", onTasksCleared)
  }, [fetchTasks])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  )

  const activeTask = activeTaskId ? tasks.find((t) => t.id === activeTaskId) : null

  const todayStats = useMemo(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    const getDiffDays = (dueDate?: string) => {
      if (!dueDate) return null
      const due = new Date(dueDate)
      if (Number.isNaN(due.getTime())) return null
      const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate())
      return Math.round((startOfDue.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24))
    }

    const total = tasks.length
    const inProgress = tasks.filter((t) => t.status === "in_progress").length
    const completed = tasks.filter((t) => t.status === "done").length
    const overdue = tasks.filter((t) => {
      const diffDays = getDiffDays(t.due_date)
      return diffDays != null && diffDays < 0 && t.status !== "done"
    }).length

    return { total, inProgress, completed, overdue }
  }, [tasks])

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center text-indigo-500">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <>
      {error ? <div className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</div> : null}

      <DndContext sensors={sensors} onDragStart={onDragStart} onDragCancel={onDragCancel} onDragEnd={onDragEnd}>
        <div className="flex flex-col h-full overflow-hidden">
          <div className="px-8 pt-8 pb-4">
            <div className="flex items-center gap-6 mb-4 ml-2">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{todayStats.total}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Total Tasks</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-blue-600 dark:text-blue-400">{todayStats.inProgress}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">In Progress</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{todayStats.completed}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Completed</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-red-600 dark:text-red-400">{todayStats.overdue}</span>
                <span className="text-sm text-gray-500 dark:text-gray-400">Overdue</span>
              </div>
            </div>

            <div className="mb-4">
              <SearchFilter
                labels={userLabels}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                priorityFilter={priorityFilter}
                setPriorityFilter={setPriorityFilter}
                labelFilter={labelFilter}
                setLabelFilter={setLabelFilter}
                onClear={() => {
                  setSearchQuery("")
                  setPriorityFilter("all")
                  setLabelFilter("all")
                }}
                isClearVisible={isClearVisible}
              />
            </div>
          </div>

          <div className="flex flex-row gap-4 overflow-x-auto overflow-y-hidden h-full px-6 pb-6 items-start">
            {columns.map((col) => (
              <Column
                key={col.id}
                id={col.id}
                title={col.title}
                tasks={tasksByStatus[col.id]}
                onAddTask={() => openAddTask(col.id)}
                onOpenDetail={(task) => setSelectedTask(task)}
              />
            ))}
          </div>
        </div>

        <DragOverlay>
          {activeTask ? (
            <TaskCardView task={activeTask} className="opacity-80 scale-[0.98] pointer-events-none" />
          ) : null}
        </DragOverlay>
      </DndContext>

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        columnId={taskModalColumnId}
        onSubmit={(task) => {
          void createTask(task)
          setTaskModalOpen(false)
        }}
      />

      {selectedTask ? (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          updateTask={updateTask}
          refetchTasks={fetchTasks}
          deleteTask={deleteTask}
        />
      ) : null}
    </>
  )
}

