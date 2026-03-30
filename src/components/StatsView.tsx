import { useEffect, useMemo, useState } from "react"
import { Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { useTasks } from "@/hooks/useTasks"

type ActivityLogEntry = {
  id: string
  task_id: string
  action: string
  user_id?: string | null
  created_at: string
}

function toDateKey(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

function dueToKey(dueDate?: string) {
  if (!dueDate) return null
  if (dueDate.length === 10 && dueDate[4] === "-" && dueDate[7] === "-") return dueDate
  const d = new Date(dueDate)
  if (Number.isNaN(d.getTime())) return null
  return toDateKey(d)
}

function BarRow({
  label,
  colorClass,
  count,
  total,
}: {
  label: string
  colorClass: string
  count: number
  total: number
}) {
  const width = total > 0 ? (count / total) * 100 : 0
  return (
    <div className="flex items-center gap-3">
      <div className="w-28 text-sm text-gray-600 dark:text-gray-300">{label}</div>
      <div className="flex-1">
        <div className="h-3 rounded-full bg-black/5 dark:bg-white/5 overflow-hidden">
          <div className={`h-3 ${colorClass}`} style={{ width: `${width}%` }} />
        </div>
      </div>
      <div className="w-10 text-right text-sm font-medium text-gray-900 dark:text-gray-100">{count}</div>
    </div>
  )
}

export default function StatsView() {
  const { tasks, loading: tasksLoading, fetchTasks } = useTasks()
  const [activity, setActivity] = useState<ActivityLogEntry[]>([])
  const [activityLoading, setActivityLoading] = useState(false)

  const todayKey = useMemo(() => toDateKey(new Date()), [])

  const summary = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter((t) => t.status === "done").length
    const inProgress = tasks.filter((t) => t.status === "in_progress").length
    const overdue = tasks.filter((t) => {
      const key = dueToKey(t.due_date)
      return key != null && key < todayKey && t.status !== "done"
    }).length

    return { total, completed, inProgress, overdue }
  }, [tasks, todayKey])

  const priorityCounts = useMemo(() => {
    const low = tasks.filter((t) => t.priority === "low").length
    const normal = tasks.filter((t) => t.priority === "normal").length
    const high = tasks.filter((t) => t.priority === "high").length
    return { low, normal, high }
  }, [tasks])

  const statusCounts = useMemo(() => {
    const todo = tasks.filter((t) => t.status === "todo").length
    const in_progress = tasks.filter((t) => t.status === "in_progress").length
    const in_review = tasks.filter((t) => t.status === "in_review").length
    const done = tasks.filter((t) => t.status === "done").length
    return { todo, in_progress, in_review, done }
  }, [tasks])

  useEffect(() => {
    let cancelled = false
    Promise.resolve().then(() => {
      if (!cancelled) setActivityLoading(true)
    })
    ;(async () => {
      try {
        const { data, error } = await supabase
          .from("activity_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10)

        if (cancelled) return
        if (error) {
          console.error("Supabase select activity_log error (StatsView):", error)
          setActivity([])
        } else {
          setActivity((data ?? []) as ActivityLogEntry[])
        }
      } catch (e: unknown) {
        console.error("Supabase activity_log load exception (StatsView):", e)
        if (!cancelled) setActivity([])
      } finally {
        if (!cancelled) setActivityLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const onTasksCleared = () => {
      void fetchTasks()
    }
    window.addEventListener("flowboard:tasksCleared", onTasksCleared)
    return () => window.removeEventListener("flowboard:tasksCleared", onTasksCleared)
  }, [fetchTasks])

  const priorityTotal = priorityCounts.low + priorityCounts.normal + priorityCounts.high
  const statusTotal = statusCounts.todo + statusCounts.in_progress + statusCounts.in_review + statusCounts.done

  const formatRelative = (iso: string) => {
    const date = new Date(iso)
    const diffMs = new Date().getTime() - date.getTime()
    const diffMin = Math.round(diffMs / (1000 * 60))
    const diffHour = Math.round(diffMin / 60)
    if (Math.abs(diffMin) < 60) return `${Math.abs(diffMin)}m ago`
    return `${Math.abs(diffHour)}h ago`
  }

  if (tasksLoading && activityLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-xs font-semibold uppercase tracking-widest text-gray-500">Total Tasks</div>
          <div className="mt-2 text-2xl font-semibold text-indigo-600 dark:text-indigo-400">{summary.total}</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-xs font-semibold uppercase tracking-widest text-gray-500">Completed</div>
          <div className="mt-2 text-2xl font-semibold text-emerald-600 dark:text-emerald-400">{summary.completed}</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-xs font-semibold uppercase tracking-widest text-gray-500">In Progress</div>
          <div className="mt-2 text-2xl font-semibold text-blue-600 dark:text-blue-400">{summary.inProgress}</div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-xs font-semibold uppercase tracking-widest text-gray-500">Overdue</div>
          <div className="mt-2 text-2xl font-semibold text-red-600 dark:text-red-400">{summary.overdue}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Tasks by Priority</div>
          <div className="mt-4 space-y-4">
            <BarRow label="Low" colorClass="bg-slate-500/40" count={priorityCounts.low} total={priorityTotal} />
            <BarRow
              label="Normal"
              colorClass="bg-blue-500/40"
              count={priorityCounts.normal}
              total={priorityTotal}
            />
            <BarRow label="High" colorClass="bg-red-500/40" count={priorityCounts.high} total={priorityTotal} />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
          <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Tasks by Status</div>
          <div className="mt-4 space-y-4">
            <BarRow label="To Do" colorClass="bg-indigo-500/40" count={statusCounts.todo} total={statusTotal} />
            <BarRow
              label="In Progress"
              colorClass="bg-blue-500/40"
              count={statusCounts.in_progress}
              total={statusTotal}
            />
            <BarRow
              label="In Review"
              colorClass="bg-amber-500/40"
              count={statusCounts.in_review}
              total={statusTotal}
            />
            <BarRow label="Done" colorClass="bg-emerald-500/40" count={statusCounts.done} total={statusTotal} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-[#2a2a3d] dark:bg-[#1a1a24]">
        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Recent Activity</div>
        <div className="mt-4">
          {activityLoading ? (
            <div className="text-sm text-gray-500">Loading...</div>
          ) : activity.length === 0 ? (
            <div className="text-sm text-gray-500">No activity yet</div>
          ) : (
            <div className="space-y-3">
              {activity.map((a) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-[#2a2a3d] dark:bg-white/20 flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-sm text-gray-800 dark:text-gray-200">{a.action}</div>
                    <div className="text-[11px] text-gray-500 mt-1">{formatRelative(a.created_at)}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

