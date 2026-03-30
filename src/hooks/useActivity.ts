import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabase"

export type ActivityLogEntry = {
  id: string
  task_id: string
  action: string
  user_id?: string | null
  created_at: string
}

export async function fetchActivity(taskId: string): Promise<ActivityLogEntry[]> {
  const { data, error } = await supabase
    .from("activity_log")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at", { ascending: false })

  if (error) {
    console.error("Supabase select activity_log error (fetchActivity):", error)
    throw error
  }
  return (data ?? []) as ActivityLogEntry[]
}

export async function logActivity(taskId: string, action: string): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) {
    console.error("Supabase getUser error (logActivity):", userError)
    throw userError
  }

  const payload = {
    task_id: taskId,
    action,
    user_id: user?.id ?? null,
  }

  const { error } = await supabase.from("activity_log").insert(payload)
  if (error) {
    console.error("Supabase insert activity_log error (logActivity):", error)
    throw error
  }
}

export function useActivity() {
  const [activity, setActivity] = useState<ActivityLogEntry[]>([])
  const [loading, setLoading] = useState(false)

  const doFetchActivity = useCallback(async (taskId: string) => {
    setLoading(true)
    try {
      const entries = await fetchActivity(taskId)
      setActivity(entries)
    } finally {
      setLoading(false)
    }
  }, [])

  const doLogActivity = useCallback(async (taskId: string, action: string) => {
    await logActivity(taskId, action)
  }, [])

  return { activity, loading, fetchActivity: doFetchActivity, logActivity: doLogActivity }
}

