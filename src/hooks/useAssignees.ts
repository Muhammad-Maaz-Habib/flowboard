import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { TeamMember } from "@/types"

export function useAssignees() {
  const [assignees, setAssignees] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(false)

  const fetchAssignees = useCallback(async (taskId: string) => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from("task_assignees")
        .select("member_id, team_members(*)")
        .eq("task_id", taskId)

      if (error) {
        console.error("Supabase select assignees error (fetchAssignees):", error)
        throw error
      }

      const rows = (data ?? []) as unknown[]
      const mapped = rows
        .map((row) => {
          const r = row as { team_members?: unknown }
          return r.team_members
        })
        .filter(Boolean) as TeamMember[]

      setAssignees(mapped)
    } finally {
      setLoading(false)
    }
  }, [])

  const assignMember = useCallback(
    async (taskId: string, memberId: string) => {
      setLoading(true)
      try {
        const { error } = await supabase.from("task_assignees").insert({ task_id: taskId, member_id: memberId })
        if (error) {
          console.error("Supabase insert task_assignees error (assignMember):", error)
          throw error
        }
        await fetchAssignees(taskId)
      } finally {
        setLoading(false)
      }
    },
    [fetchAssignees],
  )

  const unassignMember = useCallback(
    async (taskId: string, memberId: string) => {
      setLoading(true)
      try {
        const { error } = await supabase
          .from("task_assignees")
          .delete()
          .eq("task_id", taskId)
          .eq("member_id", memberId)
        if (error) {
          console.error("Supabase delete task_assignees error (unassignMember):", error)
          throw error
        }
        await fetchAssignees(taskId)
      } finally {
        setLoading(false)
      }
    },
    [fetchAssignees],
  )

  return { assignees, loading, fetchAssignees, assignMember, unassignMember }
}

