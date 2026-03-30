import { useCallback, useEffect, useRef, useState } from "react"
import type { Task } from "@/types"
import type { Label, TeamMember } from "@/types"
import { supabase } from "@/lib/supabase"
import { logActivity } from "./useActivity"

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const tasksRef = useRef<Task[]>([])

  useEffect(() => {
    tasksRef.current = tasks
  }, [tasks])

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // Equivalent of SQL auth.uid(): fetch current user id.
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) {
        console.error("Supabase getUser error (fetchTasks):", userError)
        throw userError
      }
      if (!user) throw new Error("Not authenticated")

      const { data, error: tasksError } = await supabase
        .from("tasks")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })

      if (tasksError) {
        console.error("Supabase tasks select error (fetchTasks):", tasksError)
        throw tasksError
      }

      const taskList = (data ?? []) as Task[]

      // Attach assignees for each task (task_assignees joined with team_members).
      const taskIds = taskList.map((t) => t.id)
      if (taskIds.length === 0) {
        setTasks(taskList)
        return
      }

      const { data: assigneeRows, error: assigneesError } = await supabase
        .from("task_assignees")
        .select("task_id, team_members(id,name,color,user_id,created_at)")
        .in("task_id", taskIds)

      if (assigneesError) {
        console.error("Supabase assignees join error (fetchTasks):", assigneesError)
        throw assigneesError
      }

      const rows = (assigneeRows ?? []) as unknown[]
      const byTask: Record<string, TeamMember[]> = {}
      for (const row of rows) {
        const rowObj = row as { task_id?: unknown; team_members?: unknown }
        const taskId = rowObj.task_id != null ? String(rowObj.task_id) : ""
        const tm = rowObj.team_members
        const members = Array.isArray(tm)
          ? (tm as TeamMember[])
          : tm && typeof tm === "object"
            ? ([tm as TeamMember] as TeamMember[])
            : []
        if (members.length === 0) continue
        byTask[taskId] = byTask[taskId] ?? []
        byTask[taskId].push(...members)
      }

      setTasks(
        taskList.map((t) => ({
          ...t,
          assignees: byTask[t.id] ?? [],
        })),
      )

      // Attach task labels
      const { data: labelRows, error: labelsError } = await supabase
        .from("task_labels")
        .select("task_id, labels(id,name,color,user_id)")
        .in("task_id", taskIds)

      if (labelsError) {
        console.error("Supabase task_labels join error (fetchTasks):", labelsError)
        setTasks((prev) =>
          prev.map((t) => ({
            ...t,
            labels: [],
          })),
        )
        return
      }

      const labelRowArr = (labelRows ?? []) as unknown[]
      const byTaskLabels: Record<string, Label[]> = {}
      for (const row of labelRowArr) {
        const r = row as { task_id?: unknown; labels?: unknown }
        const taskId = r.task_id != null ? String(r.task_id) : ""
        const labelsObj = r.labels
        const labelsArr = Array.isArray(labelsObj)
          ? (labelsObj as unknown[]).filter(Boolean) as Label[]
          : labelsObj && typeof labelsObj === "object"
            ? ([labelsObj] as Label[])
            : []
        if (labelsArr.length === 0) continue
        byTaskLabels[taskId] = byTaskLabels[taskId] ?? []
        byTaskLabels[taskId].push(...labelsArr)
      }

      setTasks((prev) =>
        prev.map((t) => ({
          ...t,
          labels: byTaskLabels[t.id] ?? [],
        })),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
      setTasks([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchTasks()
  }, [fetchTasks])

  const updateTaskStatus = useCallback(async (id: string, status: string) => {
    setError(null)

    try {
      const { error: updateError } = await supabase.from("tasks").update({ status }).eq("id", id)
      if (updateError) {
        console.error("Supabase update task status error (updateTaskStatus):", updateError)
        throw updateError
      }

      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status: status as Task["status"],
              }
            : t,
        ),
      )

      await logActivity(id, `Moved to ${status}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const updateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    setError(null)

    try {
      const prevTask = tasksRef.current.find((t) => t.id === id)
      const prevPriority = prevTask?.priority

      const { error: updateError } = await supabase.from("tasks").update(updates).eq("id", id)
      if (updateError) {
        console.error("Supabase update task error (updateTask):", updateError)
        throw updateError
      }

      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      )

      // Activity logging rules
      if (updates.priority && prevPriority && updates.priority !== prevPriority) {
        await logActivity(id, `Priority changed to ${updates.priority}`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const createTask = useCallback(async (task: Partial<Task>) => {
    setError(null)

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) {
        console.error("Supabase getUser error (createTask):", userError)
        throw userError
      }
      if (!user) throw new Error("Not authenticated")

      const payload = {
        ...task,
        user_id: user.id,
      }

      const { data, error: insertError } = await supabase
        .from("tasks")
        .insert(payload)
        .select("*")
        .single()

      if (insertError) {
        console.error("Supabase insert task error (createTask):", insertError)
        throw insertError
      }

      setTasks((prev) => [...prev, data as Task])
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  const deleteTask = useCallback(async (id: string) => {
    setError(null)

    try {
      const { error: delError } = await supabase.from("tasks").delete().eq("id", id)
      if (delError) {
        console.error("Supabase delete task error (deleteTask):", delError)
        throw delError
      }

      setTasks((prev) => prev.filter((t) => t.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }, [])

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    updateTaskStatus,
    updateTask,
    createTask,
    deleteTask,
  }
}

