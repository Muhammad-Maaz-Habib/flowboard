import { useEffect, useState } from "react"
import { Check, Inbox, Trash2, X } from "lucide-react"
import type { Label, TeamMember, Task } from "@/types"
import type { Comment } from "@/hooks/useComments"
import { useComments } from "@/hooks/useComments"
import { useActivity } from "@/hooks/useActivity"
import { useAssignees } from "@/hooks/useAssignees"
import { useTeamMembers } from "@/hooks/useTeamMembers"
import { useLabels } from "@/hooks/useLabels"
import { useTaskLabels } from "@/hooks/useTaskLabels"

type Props = {
  task: Task
  onClose: () => void
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refetchTasks?: () => Promise<void>
  deleteTask: (id: string) => Promise<void>
}

function getColumnLabel(status: Task["status"]) {
  switch (status) {
    case "todo":
      return "To Do"
    case "in_progress":
      return "In Progress"
    case "in_review":
      return "In Review"
    case "done":
      return "Done"
  }
}

function getColumnAccent(status: Task["status"]) {
  switch (status) {
    case "todo":
      return { dot: "bg-indigo-500", border: "border-indigo-500" }
    case "in_progress":
      return { dot: "bg-blue-500", border: "border-blue-500" }
    case "in_review":
      return { dot: "bg-amber-500", border: "border-amber-500" }
    case "done":
      return { dot: "bg-emerald-500", border: "border-emerald-500" }
  }
}

function getPriorityBadge(priority: Task["priority"]) {
  switch (priority) {
    case "low":
      return "bg-slate-500/25 text-slate-300 border border-slate-500/30"
    case "normal":
      return "bg-blue-500/25 text-blue-300 border border-blue-500/30"
    case "high":
      return "bg-red-500/25 text-red-300 border border-red-500/30"
  }
}

function getInitials(userId: string) {
  const clean = userId.replace(/[^a-zA-Z0-9]/g, "")
  const a = clean.slice(0, 1).toUpperCase()
  const b = clean.slice(1, 2).toUpperCase()
  return `${a}${b}`.trim() || "U"
}

function getInitialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = (parts[0]?.[0] ?? "").toUpperCase()
  const b = (parts[1]?.[0] ?? parts[0]?.[1] ?? "").toUpperCase()
  return `${a}${b}`.trim() || "U"
}

const MEMBER_COLOR_CLASSES: Record<string, string> = {
  indigo: "bg-indigo-600",
  blue: "bg-blue-600",
  emerald: "bg-emerald-600",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
}

const COLOR_PICKERS = [
  { key: "indigo", hex: "#6366f1" },
  { key: "blue", hex: "#3b82f6" },
  { key: "emerald", hex: "#10b981" },
  { key: "amber", hex: "#f59e0b" },
  { key: "rose", hex: "#f43f5e" },
  { key: "violet", hex: "#8b5cf6" },
] as const

// Required by Phase 5 spec: plain hex presets for the color picker.
const PRESET_COLORS = ["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6"] as const

const DEFAULT_SELECTED_COLOR = "#6366f1"

const LABEL_PRESET_COLORS = ["#6366f1", "#3b82f6", "#10b981", "#f59e0b", "#f43f5e", "#8b5cf6", "#0ea5e9", "#84cc16"] as const
const DEFAULT_LABEL_COLOR = LABEL_PRESET_COLORS[0]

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

function formatRelativeTime(input: string | Date) {
  const date = typeof input === "string" ? new Date(input) : input
  const diffMs = Date.now() - date.getTime()
  const diffSec = Math.round(diffMs / 1000)

  const absSec = Math.abs(diffSec)
  const rtf = typeof Intl !== "undefined" && "RelativeTimeFormat" in Intl ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }) : null

  const format = (value: number, unit: Intl.RelativeTimeFormatUnit) => {
    if (rtf) return rtf.format(-value, unit)
    if (unit === "second") return `${value} seconds ago`
    if (unit === "minute") return `${value} minutes ago`
    if (unit === "hour") return `${value} hours ago`
    if (unit === "day") return `${value} days ago`
    if (unit === "week") return `${value} weeks ago`
    return `${value} days ago`
  }

  if (absSec < 60) return format(absSec, "second")
  const diffMin = Math.round(absSec / 60)
  if (diffMin < 60) return format(diffMin, "minute")
  const diffHour = Math.round(diffMin / 60)
  if (diffHour < 24) return format(diffHour, "hour")
  const diffDay = Math.round(diffHour / 24)
  if (diffDay < 14) return format(diffDay, "day")
  const diffWeek = Math.round(diffDay / 7)
  return format(diffWeek, "week")
}

export default function TaskDetail({ task, onClose, updateTask, refetchTasks, deleteTask }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [assignOpen, setAssignOpen] = useState(false)
  const [newMemberName, setNewMemberName] = useState("")
  const [selectedColor, setSelectedColor] = useState<string>("#6366f1") // indigo-500

  const [labelsOpen, setLabelsOpen] = useState(false)
  const [newLabelName, setNewLabelName] = useState("")
  const [newLabelColor, setNewLabelColor] = useState<string>(DEFAULT_LABEL_COLOR)

  const { comments, loading: commentsLoading, fetchComments, addComment } = useComments()
  const { activity, loading: activityLoading, fetchActivity, logActivity } = useActivity()
  const { assignees, loading: assigneesLoading, fetchAssignees, assignMember, unassignMember } = useAssignees()
  const { members: teamMembers, loading: teamMembersLoading, addMember } = useTeamMembers()
  const { labels: userLabels, createLabel } = useLabels()
  const { taskLabels, loading: taskLabelsLoading, fetchTaskLabels, addLabelToTask, removeLabelFromTask } = useTaskLabels()

  const [titleDraft, setTitleDraft] = useState(task.title)
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [descriptionDraft, setDescriptionDraft] = useState(task.description ?? "")
  const [priorityDraft, setPriorityDraft] = useState<Task["priority"]>(task.priority)
  const [dueDateDraft, setDueDateDraft] = useState(task.due_date ?? "")

  useEffect(() => {
    Promise.resolve().then(() => setIsOpen(false))
    const t = window.setTimeout(() => setIsOpen(true), 0)
    return () => window.clearTimeout(t)
  }, [task.id])

  useEffect(() => {
    // Keep drafts in sync with the selected task unless the user is currently editing.
    Promise.resolve().then(() => {
      setTitleDraft(task.title)
      setDescriptionDraft(task.description ?? "")
      setPriorityDraft(task.priority)
      setDueDateDraft(task.due_date ?? "")
      setIsEditingTitle(false)
    })
  }, [task.id, task.title, task.description, task.priority, task.due_date])

  useEffect(() => {
    void fetchComments(task.id)
    void fetchActivity(task.id)
  }, [task.id, fetchActivity, fetchComments])

  useEffect(() => {
    if (task?.id) {
      void fetchAssignees(task.id)
    }
  }, [task.id, fetchAssignees])

  useEffect(() => {
    if (task?.id) {
      void fetchTaskLabels(task.id)
    }
  }, [task.id, fetchTaskLabels])

  const accent = getColumnAccent(task.status)

  const saveTitle = async () => {
    const next = titleDraft.trim()
    if (!next || next === task.title) {
      setIsEditingTitle(false)
      return
    }
    await updateTask(task.id, { title: next })
    setIsEditingTitle(false)
  }

  const saveDescription = async () => {
    const next = descriptionDraft.trim()
    const current = task.description?.trim() ?? ""
    if (next === current) return
    await updateTask(task.id, { description: next ? next : undefined })
  }

  const savePriority = async (next: Task["priority"]) => {
    setPriorityDraft(next)
    await updateTask(task.id, { priority: next })
    // Refresh the activity feed so the priority change log is visible.
    void fetchActivity(task.id)
  }

  const saveDueDate = async (next: string) => {
    setDueDateDraft(next)
    await updateTask(task.id, { due_date: next ? next : undefined })
  }

  const commentsCount = comments.length

  const assignedLabelIds = new Set(taskLabels.map((l) => l.id))

  const handleAddLabel = async (label: Label) => {
    await addLabelToTask(task.id, label.id)
    await fetchTaskLabels(task.id)
    await refetchTasks?.()
  }

  const handleRemoveLabel = async (labelId: string) => {
    await removeLabelFromTask(task.id, labelId)
    await fetchTaskLabels(task.id)
    await refetchTasks?.()
  }

  const handleCreateAndAddLabel = async () => {
    const name = newLabelName.trim()
    if (!name) return

    const created = await createLabel(name, newLabelColor)
    if (!created) return

    await addLabelToTask(task.id, created.id)
    await fetchTaskLabels(task.id)
    await refetchTasks?.()

    setNewLabelName("")
    setNewLabelColor(DEFAULT_LABEL_COLOR)
  }

  const assignedIds = new Set(assignees.map((m) => m.id))
  const handleAssign = async (member: TeamMember) => {
    console.log("assigning", member.id, task.id)
    if (assignedIds.has(member.id)) return

    await assignMember(task.id, member.id)
    await fetchAssignees(task.id)
    await refetchTasks?.()
    setAssignOpen(false)

    await logActivity(task.id, `Assigned ${member.name}`)
    void fetchActivity(task.id)
  }

  const handleUnassign = async (memberId: string, memberName: string) => {
    await unassignMember(task.id, memberId)
    await fetchAssignees(task.id)
    await refetchTasks?.()
    setAssignOpen(false)

    await logActivity(task.id, `Unassigned ${memberName}`)
    void fetchActivity(task.id)
  }

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
        role="button"
        tabIndex={0}
        aria-label="Close task details"
      />

      <aside
        className={[
          "absolute right-0 top-0 flex h-full w-[420px] max-w-full flex-col",
          "border-l border-black/5 bg-white transition-transform duration-300 dark:border-l-[#2a2a3d] dark:bg-[#16161f]",
          isOpen ? "translate-x-0" : "translate-x-full",
          "overflow-hidden",
        ].join(" ")}
      >
        <div className="flex items-start justify-between px-5 py-4">
          <div className="min-w-0 pr-3">
            <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">Task</div>

            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                {isEditingTitle ? (
                  <input
                    className="w-full rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100 dark:text-indigo-400 text-indigo-600"
                    value={titleDraft}
                    autoFocus
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={() => {
                      void saveTitle()
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingTitle(true)}
                    className="w-full truncate text-left text-base font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
                    aria-label="Edit task title"
                  >
                    {task.title}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="mt-0.5 flex items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const ok = window.confirm("Delete this task?")
                if (!ok) return
                await deleteTask(task.id)
                onClose()
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:text-red-400 transition-colors"
              aria-label="Delete task"
              title="Delete task"
            >
              <Trash2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-black/5 text-gray-600 hover:bg-black/10 dark:bg-white/5 dark:text-gray-200 dark:hover:bg-white/10"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="px-5 pb-6 overflow-y-auto">
          {/* Task header */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={[
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                "bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100",
              ].join(" ")}
            >
              <span className={["h-2 w-2 rounded-full", accent.dot].join(" ")} />
              {getColumnLabel(task.status)}
            </div>

            <div className={["inline-flex items-center rounded-full px-3 py-1 text-xs font-medium", getPriorityBadge(task.priority)].join(" ")}>
              {task.priority}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-[#2a2a3d] my-4" />

          {/* Metadata */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">Metadata</div>

            <div className="grid gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Description</label>
                <textarea
                  className="rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
                  placeholder="Add a description..."
                  value={descriptionDraft}
                  rows={4}
                  onChange={(e) => setDescriptionDraft(e.target.value)}
                  onBlur={() => {
                    void saveDescription()
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Priority</label>
                  <select
                    className="rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
                    value={priorityDraft}
                    onChange={(e) => {
                      const next = e.target.value as Task["priority"]
                      void savePriority(next)
                    }}
                  >
                    <option value="low">low</option>
                    <option value="normal">normal</option>
                    <option value="high">high</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-gray-500 dark:text-gray-400">Due date</label>
                  <input
                    type="date"
                    className="rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
                    value={dueDateDraft}
                    onChange={(e) => {
                      void saveDueDate(e.target.value)
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-[#2a2a3d] my-4" />

          {/* Labels */}
          <div>
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">LABELS</div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setLabelsOpen((v) => !v)}
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-indigo-600 px-2 text-xs font-medium text-white hover:bg-indigo-500"
                  aria-label="Add labels"
                >
                  +
                </button>

                {labelsOpen ? (
                  <div
                    className={[
                      "absolute right-0 top-9 w-72 overflow-hidden rounded-lg border shadow-lg z-50",
                      "bg-white border-gray-200 dark:bg-[#1e1e2e] dark:border-[#2a2a3d]",
                    ].join(" ")}
                  >
                    <div className="max-h-52 overflow-y-auto p-2">
                      {userLabels.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-gray-500 dark:text-gray-400">No labels yet. Create one below.</div>
                      ) : (
                        <div className="space-y-1">
                          {userLabels.map((l) => {
                            const already = assignedLabelIds.has(l.id)
                            return (
                              <button
                                key={l.id}
                                type="button"
                                disabled={already}
                                onClick={() => void handleAddLabel(l)}
                                className={[
                                  "flex w-full items-center gap-2 px-3 py-2 text-left text-sm",
                                  "hover:bg-white/5 dark:hover:bg-white/5",
                                  already ? "cursor-default opacity-60" : "cursor-pointer",
                                ].join(" ")}
                              >
                                <span
                                  className="h-5 w-5 rounded-full"
                                  style={{ backgroundColor: l.color }}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1 truncate">{l.name}</span>
                                {already ? <Check className="h-4 w-4 text-indigo-400" /> : <span className="h-4 w-4" />}
                              </button>
                            )
                          })}
                        </div>
                      )}
                    </div>

                    <div className="border-t border-gray-200 dark:border-[#2a2a3d] p-3 space-y-3">
                      <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">New label</div>

                      <input
                        value={newLabelName}
                        onChange={(e) => setNewLabelName(e.target.value)}
                        placeholder="Label name"
                        className="h-9 w-full rounded-lg bg-gray-50 border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-indigo-500 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
                      />

                      <div className="flex gap-2">
                        {LABEL_PRESET_COLORS.map((c) => {
                          const selected = newLabelColor.toLowerCase() === c.toLowerCase()
                          return (
                            <div
                              key={c}
                              role="button"
                              tabIndex={0}
                              onClick={() => setNewLabelColor(c)}
                              style={{ backgroundColor: c }}
                              className={[
                                "h-6 w-6 rounded-full cursor-pointer transition-all",
                                selected
                                  ? "ring-2 ring-white ring-offset-2 ring-offset-[#16161f] scale-110"
                                  : "opacity-70 hover:opacity-100",
                              ].join(" ")}
                            />
                          )
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleCreateAndAddLabel()}
                        className="h-9 w-full rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-60"
                        disabled={taskLabelsLoading}
                      >
                        Add
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {taskLabels.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => void handleRemoveLabel(l.id)}
                  className="text-[11px] px-2 py-0.5 rounded-full font-medium flex items-center gap-1"
                  style={{
                    backgroundColor: hexToRgba(l.color, 0.2),
                    color: l.color,
                  }}
                  aria-label={`Remove label ${l.name}`}
                >
                  <span className="truncate">{l.name}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-[#2a2a3d] my-4" />

          {/* Assignees */}
          <div>
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">ASSIGNEES</div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAssignOpen((v) => !v)}
                  className="inline-flex h-8 items-center justify-center rounded-lg bg-indigo-600 px-2 text-xs font-medium text-white hover:bg-indigo-500"
                  aria-label="Assign members"
                >
                  +
                </button>

                {assignOpen ? (
                  <div
                    className={[
                      "absolute right-0 top-9 w-64 overflow-hidden rounded-lg border shadow-lg z-50",
                      "bg-white border-gray-200 dark:bg-[#1e1e2e] dark:border-[#2a2a3d]",
                    ].join(" ")}
                  >
                    {teamMembersLoading ? (
                      <div className="p-3 text-xs text-gray-500 dark:text-gray-400">Loading...</div>
                    ) : (
                      <div className="p-3">
                        {teamMembers.length === 0 ? (
                          <div className="mb-3 text-xs font-medium text-gray-500 dark:text-gray-400">Add members in the Team tab</div>
                        ) : null}

                        <div className="space-y-2">
                          <input
                            value={newMemberName}
                            onChange={(e) => setNewMemberName(e.target.value)}
                            placeholder="Member name"
                            className="h-9 w-full rounded-lg bg-gray-50 border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-indigo-500 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
                          />

                          <div className="flex gap-2">
                            {PRESET_COLORS.map((color) => (
                              <div
                                key={color}
                                onClick={() => setSelectedColor(color)}
                                role="button"
                                tabIndex={0}
                                className={[
                                  "h-6 w-6 rounded-full cursor-pointer transition-all",
                                  selectedColor.toLowerCase() === color.toLowerCase()
                                    ? "ring-2 ring-white ring-offset-2 ring-offset-white dark:ring-offset-[#1e1e2e] scale-110"
                                    : "opacity-70 hover:opacity-100",
                                ].join(" ")}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              const trimmed = newMemberName.trim()
                              if (!trimmed) return
                              const selectedKey = COLOR_PICKERS.find((p) => p.hex.toLowerCase() === selectedColor.toLowerCase())?.key ?? "indigo"
                              void addMember(trimmed, selectedKey).then(() => {
                                setNewMemberName("")
                                setSelectedColor(DEFAULT_SELECTED_COLOR)
                              })
                            }}
                            className="h-9 w-full rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-500 disabled:opacity-60"
                            disabled={teamMembersLoading}
                          >
                            Add
                          </button>
                        </div>

                        {teamMembers.length > 0 ? (
                          <div className="mt-3 border-t border-gray-200 dark:border-[#2a2a3d] pt-3">
                            {teamMembers.map((m) => {
                              const alreadyAssigned = assignedIds.has(m.id)
                              return (
                                <button
                                  key={m.id}
                                  type="button"
                                  disabled={alreadyAssigned}
                                  onClick={() => void handleAssign(m)}
                                  className={[
                                    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm",
                                    "hover:bg-white/5 dark:hover:bg-white/5",
                                    alreadyAssigned ? "cursor-default opacity-60" : "cursor-pointer",
                                  ].join(" ")}
                                >
                                  <div
                                    className={[
                                      "flex h-6 w-6 items-center justify-center rounded-full text-white text-[10px] font-bold",
                                      MEMBER_COLOR_CLASSES[m.color] ?? "bg-indigo-600",
                                    ].join(" ")}
                                  >
                                    {getInitialsFromName(m.name)}
                                  </div>
                                  <div className="min-w-0 flex-1 truncate">{m.name}</div>
                                  {alreadyAssigned ? <Check className="h-4 w-4 text-indigo-400" /> : <span className="h-4 w-4" />}
                                </button>
                              )
                            })}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {assigneesLoading ? (
                <div className="text-xs text-gray-500 dark:text-gray-400">Loading...</div>
              ) : assignees.length === 0 ? (
                <div className="text-xs text-gray-500 dark:text-gray-400">No assignees yet</div>
              ) : (
                assignees.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    title={m.name}
                    onClick={() => void handleUnassign(m.id, m.name)}
                    className={[
                      "flex h-7 w-7 items-center justify-center rounded-full text-white text-[10px] font-bold",
                      MEMBER_COLOR_CLASSES[m.color] ?? "bg-indigo-600",
                    ].join(" ")}
                    aria-label={`Unassign ${m.name}`}
                  >
                    {getInitialsFromName(m.name)}
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-gray-200 dark:border-[#2a2a3d] my-4" />

          {/* Comments */}
          <div>
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">Comments</div>
              <div className="text-[11px] text-gray-500">{commentsCount}</div>
            </div>

            {commentsLoading ? (
              <div className="py-4 text-xs text-gray-500">Loading...</div>
            ) : commentsCount === 0 ? (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-[#2a2a3d] p-4">
                <div className="flex items-center justify-center gap-2">
                  <Inbox className="h-4 w-4 text-gray-600 dark:text-gray-400" />
                  <div className="text-sm text-gray-500 dark:text-gray-400">No comments yet</div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {comments.map((c: Comment) => {
                  const initials = getInitials(c.user_id)
                  return (
                    <div key={c.id} className="flex items-start gap-3">
                      <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-medium">
                        {initials}
                      </div>
                      <div className="min-w-0">
                    <div className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap">{c.content}</div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-500 mt-1">{formatRelativeTime(c.created_at)}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            <CommentComposer taskId={task.id} addComment={addComment} />
          </div>

          <div className="border-t border-gray-200 dark:border-[#2a2a3d] my-4" />

          {/* Activity */}
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400 mb-2">Activity</div>

            {activityLoading ? (
              <div className="py-4 text-xs text-gray-500">Loading...</div>
            ) : activity.length === 0 ? (
              <div className="py-4 text-sm text-gray-500">No activity yet</div>
            ) : (
              <div className="space-y-3">
                {activity.map((a) => (
                  <div key={a.id} className="flex gap-2">
                    <div className="mt-1.5 h-2 w-2 rounded-full bg-gray-200 dark:bg-[#2a2a3d] flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm text-gray-800 dark:text-gray-200">{a.action}</div>
                      <div className="text-[11px] text-gray-500 mt-1">{formatRelativeTime(a.created_at)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}

function CommentComposer({
  taskId,
  addComment,
}: {
  taskId: string
  addComment: (taskId: string, content: string) => Promise<void>
}) {
  const [content, setContent] = useState("")
  return (
    <div className="mt-4 px-0">
      <div className="space-y-2">
        <textarea
          className="rounded-lg px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none bg-gray-50 border-gray-200 text-gray-800 dark:bg-[#0d0d12] dark:border-[#2a2a3d] dark:text-gray-100"
          placeholder="Write a comment..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={3}
        />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              const trimmed = content.trim()
              if (!trimmed) return
              void addComment(taskId, trimmed).then(() => setContent(""))
            }}
            className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs px-3 py-1.5 rounded-lg"
          >
            Post
          </button>
        </div>
      </div>
    </div>
  )
}

