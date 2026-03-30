import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Label } from "@/types"

export function useTaskLabels() {
  const [taskLabels, setTaskLabels] = useState<Label[]>([])
  const [loading, setLoading] = useState(false)

  const fetchTaskLabels = useCallback(async (taskId: string) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("task_labels")
        .select("label_id, labels(*)")
        .eq("task_id", taskId)

      if (error) {
        console.error("Supabase select task_labels error (fetchTaskLabels):", error)
        throw error
      }

      const rows = (data ?? []) as unknown[]
      const mapped = rows.flatMap((row) => {
        const r = row as { labels?: unknown }
        const lbl = r.labels
        if (Array.isArray(lbl)) return lbl as Label[]
        if (lbl && typeof lbl === "object") return [lbl as Label]
        return []
      })

      setTaskLabels(mapped.filter(Boolean))
    } finally {
      setLoading(false)
    }
  }, [])

  const addLabelToTask = useCallback(
    async (taskId: string, labelId: string) => {
      setLoading(true)
      try {
        const { error } = await supabase.from("task_labels").insert({ task_id: taskId, label_id: labelId })
        if (error) {
          console.error("Supabase insert task_labels error (addLabelToTask):", error)
          throw error
        }
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const removeLabelFromTask = useCallback(
    async (taskId: string, labelId: string) => {
      setLoading(true)
      try {
        const { error } = await supabase.from("task_labels").delete().eq("task_id", taskId).eq("label_id", labelId)
        if (error) {
          console.error("Supabase delete task_labels error (removeLabelFromTask):", error)
          throw error
        }
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  return { taskLabels, loading, fetchTaskLabels, addLabelToTask, removeLabelFromTask }
}

