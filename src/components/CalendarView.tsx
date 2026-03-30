import { Loader2 } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { useTasks } from "@/hooks/useTasks"
import type { Task } from "@/types"
import TaskDetail from "./TaskDetail"

function toDateKeyFromDate(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function toDateKeyFromInput(dueDate?: string) {
  if (!dueDate) return null
  if (dueDate.length === 10 && dueDate[4] === "-" && dueDate[7] === "-") return dueDate
  const d = new Date(dueDate)
  if (Number.isNaN(d.getTime())) return null
  return toDateKeyFromDate(d)
}

function getPriorityPillClasses(priority: Task["priority"]) {
  switch (priority) {
    case "low":
      return "bg-slate-500/20 text-slate-300 border border-slate-500/30"
    case "normal":
      return "bg-blue-500/20 text-blue-300 border border-blue-500/30"
    case "high":
      return "bg-red-500/20 text-red-300 border border-red-500/30"
  }
}

export default function CalendarView() {
  const { tasks, loading, error, updateTask, fetchTasks, deleteTask } = useTasks()
  const [selectedTask, setSelectedTask] = useState<Task | null>(null)

  useEffect(() => {
    const onTasksCleared = () => {
      void fetchTasks()
    }
    window.addEventListener("flowboard:tasksCleared", onTasksCleared)
    return () => window.removeEventListener("flowboard:tasksCleared", onTasksCleared)
  }, [fetchTasks])

  const today = useMemo(() => new Date(), [])
  const todayKey = toDateKeyFromDate(today)

  const [monthCursor, setMonthCursor] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1))
  const monthLabel = useMemo(() => monthCursor.toLocaleString(undefined, { month: "long", year: "numeric" }), [monthCursor])

  const tasksByDateKey = useMemo(() => {
    const map: Record<string, Task[]> = {}
    for (const t of tasks) {
      const key = toDateKeyFromInput(t.due_date)
      if (!key) continue
      map[key] = map[key] ?? []
      map[key].push(t)
    }
    return map
  }, [tasks])

  const grid = useMemo(() => {
    const year = monthCursor.getFullYear()
    const month = monthCursor.getMonth()
    const first = new Date(year, month, 1)
    const startDay = first.getDay() // 0..6 (Sun..Sat)
    const daysInMonth = new Date(year, month + 1, 0).getDate()

    const cells: Array<{ dayNumber: number | null; dateKey: string | null }> = []
    for (let i = 0; i < 42; i++) {
      const dayNumber = i - startDay + 1
      if (dayNumber < 1 || dayNumber > daysInMonth) {
        cells.push({ dayNumber: null, dateKey: null })
        continue
      }
      const d = new Date(year, month, dayNumber)
      cells.push({ dayNumber, dateKey: toDateKeyFromDate(d) })
    }
    return cells
  }, [monthCursor])

  const hasOverdue = (dateKey: string | null) => {
    if (!dateKey) return false
    return (
      tasksByDateKey[dateKey]?.some((t) => {
        return dateKey < todayKey && t.status !== "done"
      }) ?? false
    )
  }

  const onPrev = () => {
    setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
  }
  const onNext = () => {
    setMonthCursor((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
  }

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    )
  }

  if (error) {
    return <div className="text-red-500">{error}</div>
  }

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="text-lg font-semibold text-gray-900 dark:text-gray-100">{monthLabel}</div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrev}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50 dark:border-[#2a2a3d] dark:bg-[#1a1a24] dark:text-gray-100"
          >
            Prev
          </button>
          <button
            type="button"
            onClick={onNext}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50 dark:border-[#2a2a3d] dark:bg-[#1a1a24] dark:text-gray-100"
          >
            Next
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-px bg-gray-200 dark:bg-[#2a2a3d]">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div
            key={d}
            className="px-2 py-1 text-[11px] font-semibold text-gray-500 bg-gray-200 dark:text-gray-400 dark:bg-[#2a2a3d] text-center"
          >
            {d}
          </div>
        ))}

        {grid.map((cell, idx) => {
          if (!cell.dayNumber || !cell.dateKey) {
            return <div key={idx} className="min-h-[90px] bg-white dark:bg-[#1a1a24]" />
          }

          const isToday = cell.dateKey === todayKey
          const overdue = hasOverdue(cell.dateKey)
          const dayTasks = tasksByDateKey[cell.dateKey] ?? []

          return (
            <div
              key={idx}
              className={[
                "min-h-[90px] bg-white dark:bg-[#1a1a24] p-2",
                overdue ? "bg-red-50/70 dark:bg-red-500/10" : "",
                isToday ? "ring-2 ring-indigo-500 ring-offset-1 ring-offset-gray-200 dark:ring-offset-[#2a2a3d]" : "",
              ].join(" ")}
            >
              <div className="text-[12px] font-medium text-gray-700 dark:text-gray-200">
                {cell.dayNumber}
              </div>

              <div className="mt-2 space-y-1">
                {dayTasks.slice(0, 3).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTask(t)}
                    className={[
                      "w-full truncate rounded-full px-2 py-0.5 text-left text-[11px] border",
                      getPriorityPillClasses(t.priority),
                      "hover:opacity-90",
                    ].join(" ")}
                    title={t.title}
                  >
                    {t.title}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {selectedTask ? (
        <TaskDetail
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          updateTask={updateTask}
          refetchTasks={fetchTasks}
          deleteTask={deleteTask}
        />
      ) : null}
    </div>
  )
}

