import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { Label } from "@/types"

const COLOR_PRESETS = [
  "#6366f1", // indigo
  "#3b82f6", // blue
  "#10b981", // emerald
  "#f59e0b", // amber
  "#f43f5e", // rose
  "#8b5cf6", // violet
  "#0ea5e9", // sky
  "#84cc16", // lime
] as const

export function useLabels() {
  const [labels, setLabels] = useState<Label[]>([])
  const [loading, setLoading] = useState(false)

  const fetchLabels = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      console.log("fetching labels for user:", user.id)

      const { data, error } = await supabase
        .from("labels")
        .select("*")
        .eq("user_id", user.id)

      if (error) {
        console.error("labels fetch error:", error.message, error.details, error.hint)
        return
      }

      setLabels((data ?? []) as Label[])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchLabels()
  }, [fetchLabels])

  const createLabel = useCallback(
    async (name: string, color: string): Promise<Label | null> => {
      setLoading(true)
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (!user) throw new Error("Not authenticated")

        const { data, error } = await supabase
          .from("labels")
          .insert({ name, color, user_id: user.id })
          .select()
          .single()

        if (error) {
          console.error("labels create error:", error.message, error.details, error.hint)
          throw error
        }

        if (data) {
          setLabels((prev) => [...prev, data as Label])
          return data as Label
        }
        return null
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const deleteLabel = useCallback(
    async (id: string) => {
      setLoading(true)
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError) {
          console.error("Supabase getUser error (deleteLabel):", userError)
          throw userError
        }
        if (!user) return

        const { error } = await supabase.from("labels").delete().eq("id", id).eq("user_id", user.id)
        if (error) {
          console.error("Supabase delete labels error (deleteLabel):", error)
          throw error
        }

        setLabels((prev) => prev.filter((l) => l.id !== id))
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  return { labels, loading, fetchLabels, createLabel, deleteLabel, COLOR_PRESETS }
}


