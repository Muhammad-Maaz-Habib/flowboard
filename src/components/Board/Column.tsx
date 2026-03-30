import { useMemo } from "react"
import type { Task } from "@/types"
import { Inbox } from "lucide-react"
import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import TaskCard from "./TaskCard"
import { cn } from "@/lib/utils"

type Props = {
  id: string
  title: string
  tasks: Task[]
  onAddTask: () => void
  onOpenDetail: (task: Task) => void
}

const borderColors: Record<string, string> = {
  todo: "border-l-4 border-l-indigo-500",
  in_progress: "border-l-4 border-l-blue-500",
  in_review: "border-l-4 border-l-amber-500",
  done: "border-l-4 border-l-emerald-500",
}

function getAccentDotClass(id: string) {
  switch (id) {
    case "todo":
      return "bg-indigo-500"
    case "in_progress":
      return "bg-blue-500"
    case "in_review":
      return "bg-amber-500"
    case "done":
      return "bg-emerald-500"
    default:
      return "bg-gray-400"
  }
}

export default function Column({ id, title, tasks, onAddTask, onOpenDetail }: Props) {
  const { setNodeRef } = useDroppable({ id })

  const itemIds = useMemo(() => tasks.map((t) => t.id), [tasks])
  const accentDotClass = useMemo(() => getAccentDotClass(id), [id])

  return (
    <div
      ref={setNodeRef}
      className={cn(
        borderColors[id] ?? "border-l-4 border-l-gray-300",
        "flex-shrink-0 w-[300px] flex flex-col",
        "overflow-hidden rounded-xl border border-black/5 bg-white shadow-sm",
        "dark:border-[#2a2a3d] dark:bg-[#16161f] dark:shadow-none",
      )}
    >
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <div className="flex items-center gap-2">
          <span className={["h-2 w-2 rounded-full", accentDotClass].join(" ")} />
          <div className="text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</div>
        </div>
        <div className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-white/10 dark:text-gray-200">
          {tasks.length}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-[200px] max-h-[calc(100vh-280px)]">
        <div className="px-4 pb-3">
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {tasks.length === 0 ? (
            <div className="flex min-h-[160px] flex-col items-center justify-center py-6">
              <div className="rounded-lg border border-dashed border-[#2a2a3d] p-4 text-center">
                <Inbox className="mb-1 h-6 w-6 text-[#3a3a55]" />
                <div className="text-sm font-medium text-[#3a3a55]">No tasks yet</div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 pb-2">
              {tasks.map((task) => (
                  <TaskCard key={task.id} task={task} onOpenDetail={onOpenDetail} />
              ))}
            </div>
          )}
        </SortableContext>
        </div>
      </div>

      <div className="px-4 pb-4">
        <button
          type="button"
          onClick={onAddTask}
          className="mt-2 w-full rounded-lg border-dashed border-black/10 bg-transparent py-2 text-sm font-medium text-[#4a4a6a] transition-colors duration-150 hover:border-indigo-500/50 hover:text-indigo-400 dark:border-[#2a2a3d] dark:text-[#4a4a6a]"
        >
          + Add Task
        </button>
      </div>
    </div>
  )
}

