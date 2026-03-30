import { useMemo } from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import type { Task } from "@/types"
import { cn } from "@/lib/utils"

type Props = {
  task: Task
  onOpenDetail: (task: Task) => void
}

const MEMBER_COLOR_CLASSES: Record<string, string> = {
  indigo: "bg-indigo-600",
  blue: "bg-blue-600",
  emerald: "bg-emerald-600",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
}

function getInitialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = (parts[0]?.[0] ?? "").toUpperCase()
  const b = (parts[1]?.[0] ?? parts[0]?.[1] ?? "").toUpperCase()
  return `${a}${b}`.trim() || "U"
}

function getPriorityBadgeClasses(priority: Task["priority"]) {
  switch (priority) {
    case "low":
      return "bg-slate-500/25 text-slate-300 border border-slate-500/30"
    case "normal":
      return "bg-blue-500/25 text-blue-300 border border-blue-500/30"
    case "high":
      return "bg-red-500/25 text-red-300 border border-red-500/30"
  }
}

function getDueDateLabel(dueDate?: string) {
  if (!dueDate) return null

  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) return { kind: "unknown" as const, label: dueDate }

  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfDue = new Date(due.getFullYear(), due.getMonth(), due.getDate())

  const diffDays = Math.round((startOfDue.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24))

  if (diffDays < 0) return { kind: "overdue" as const, label: "Overdue" }
  if (diffDays === 0) return { kind: "today" as const, label: "Today" }
  if (diffDays > 0 && diffDays <= 3) return { kind: "soon" as const, label: "Soon" }

  return { kind: "date" as const, label: startOfDue.toLocaleDateString() }
}

function hexToRgba(hex: string, alpha: number) {
  const raw = hex.replace("#", "").trim()
  if (![3, 6].includes(raw.length)) return `rgba(0,0,0,${alpha})`

  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((c) => c + c)
          .join("")
      : raw

  const num = Number.parseInt(full, 16)
  const r = (num >> 16) & 255
  const g = (num >> 8) & 255
  const b = num & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export default function TaskCard({ task, onOpenDetail }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id })

  const dueLabel = useMemo(() => getDueDateLabel(task.due_date), [task.due_date])
  const priorityClasses = useMemo(() => getPriorityBadgeClasses(task.priority), [task.priority])
  const assignees = task.assignees ?? []
  const visibleAssignees = assignees.slice(0, 3)
  const extraCount = Math.max(0, assignees.length - visibleAssignees.length)
  const labels = task.labels ?? []
  const visibleLabels = labels.slice(0, 2)
  const extraLabelCount = Math.max(0, labels.length - visibleLabels.length)

  const sortableTransform = transform ? CSS.Transform.toString(transform) : undefined
  const transformStyle = {
    transition,
    ...(sortableTransform
      ? {
          transform: isDragging ? `${sortableTransform} scale(0.95)` : sortableTransform,
        }
      : isDragging
        ? { transform: "scale(0.95)" }
        : {}),
  }

  const dueClasses =
    dueLabel?.kind === "overdue"
      ? "text-red-400 text-xs"
      : dueLabel?.kind === "today"
        ? "text-amber-400 text-xs"
        : dueLabel?.kind === "soon"
          ? "text-yellow-400 text-xs"
          : "text-gray-500 text-xs"

  return (
    <div
      ref={setNodeRef}
      style={transformStyle}
      onClick={() => {
        if (isDragging) return
        onOpenDetail(task)
      }}
      className={[
        "group flex gap-2 rounded-xl border border-black/5 bg-gray-50 px-3 py-3 shadow-sm",
        "transition-all duration-200 translate-y-0 hover:bg-gray-100 hover:shadow-md",
        "dark:bg-gradient-to-br dark:from-[#1e1e2e] dark:to-[#1a1a28] dark:border-[#2e2e45] dark:hover:bg-[#24243a] dark:hover:border-[#3a3a55]",
        !isDragging ? "translate-y-0" : "",
        isDragging ? "opacity-40 border-dashed border-indigo-500/50" : "",
      ].join(" ")}
      {...attributes}
    >
      <div
        ref={setActivatorNodeRef}
        {...listeners}
        className="mt-0.5 mr-2 cursor-grab text-[#3a3a55] hover:text-[#6366f1] active:cursor-grabbing"
        aria-label="Drag task"
        role="button"
        tabIndex={0}
        onClick={(e) => {
          // Prevent opening the detail panel when clicking the drag handle.
          e.stopPropagation()
        }}
      >
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-gray-800 dark:text-[#e2e2f0]">{task.title}</div>

        {labels.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {visibleLabels.map((l) => (
              <span
                key={l.id}
                className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: hexToRgba(l.color, 0.2),
                  color: l.color,
                }}
              >
                {l.name}
              </span>
            ))}
            {extraLabelCount > 0 ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-black/5 text-gray-600 dark:bg-white/5 dark:text-gray-200">
                +{extraLabelCount} more
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className={["rounded-full px-2 py-0.5 text-xs font-medium", priorityClasses].join(" ")}>
            {task.priority}
          </div>

          <div className={dueClasses}>{dueLabel ? dueLabel.label : ""}</div>
        </div>

        {assignees.length > 0 ? (
          <div className="mt-3 flex items-center gap-1">
            {visibleAssignees.map((m) => (
              <div
                key={m.id}
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-full text-white text-[10px] font-bold",
                  MEMBER_COLOR_CLASSES[m.color] ?? "bg-indigo-600",
                ].join(" ")}
                title={m.name}
              >
                {getInitialsFromName(m.name)}
              </div>
            ))}
            {extraCount > 0 ? (
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-black/5 bg-black/5 text-[10px] font-bold text-gray-700 dark:border-white/10 dark:bg-white/5 dark:text-gray-200">
                +{extraCount}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function TaskCardView({ task, className }: { task: Task; className?: string }) {
  const dueLabel = getDueDateLabel(task.due_date)
  const priorityClasses = getPriorityBadgeClasses(task.priority)
  const assignees = task.assignees ?? []
  const visibleAssignees = assignees.slice(0, 3)
  const extraCount = Math.max(0, assignees.length - visibleAssignees.length)
  const labels = task.labels ?? []
  const visibleLabels = labels.slice(0, 2)
  const extraLabelCount = Math.max(0, labels.length - visibleLabels.length)

  const dueClasses =
    dueLabel?.kind === "overdue"
      ? "text-red-400 text-xs"
      : dueLabel?.kind === "today"
        ? "text-amber-400 text-xs"
        : dueLabel?.kind === "soon"
          ? "text-yellow-400 text-xs"
          : "text-gray-500 text-xs"

  return (
    <div
      className={cn(
        "group flex gap-2 rounded-xl border border-black/5 bg-gray-50 px-3 py-3 shadow-sm transition-all duration-200",
        "dark:bg-gradient-to-br dark:from-[#1e1e2e] dark:to-[#1a1a28] dark:border-[#2e2e45]",
        className ?? "",
      )}
    >
      <div className="mt-0.5 mr-2 cursor-grab text-[#3a3a55] hover:text-[#6366f1]" aria-hidden="true">
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-gray-800 dark:text-[#e2e2f0]">{task.title}</div>

        {labels.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {visibleLabels.map((l) => (
              <span
                key={l.id}
                className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: hexToRgba(l.color, 0.2),
                  color: l.color,
                }}
              >
                {l.name}
              </span>
            ))}
            {extraLabelCount > 0 ? (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-black/5 text-gray-600 dark:bg-white/5 dark:text-gray-200">
                +{extraLabelCount} more
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-3 flex items-center justify-between gap-3">
          <div className={["rounded-full px-2 py-0.5 text-xs font-medium", priorityClasses].join(" ")}>
            {task.priority}
          </div>

          <div className={dueClasses}>{dueLabel ? dueLabel.label : ""}</div>
        </div>

        {assignees.length > 0 ? (
          <div className="mt-3 flex items-center gap-1">
            {visibleAssignees.map((m) => (
              <div
                key={m.id}
                className={[
                  "flex h-6 w-6 items-center justify-center rounded-full text-white text-[10px] font-bold",
                  MEMBER_COLOR_CLASSES[m.color] ?? "bg-indigo-600",
                ].join(" ")}
                title={m.name}
              >
                {getInitialsFromName(m.name)}
              </div>
            ))}
            {extraCount > 0 ? (
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-black/5 bg-black/5 text-[10px] font-bold text-gray-700 dark:border-white/10 dark:bg-white/5 dark:text-gray-200">
                +{extraCount}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}

