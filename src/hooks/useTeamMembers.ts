import { useCallback, useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import type { TeamMember } from "@/types"

export function useTeamMembers() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(false)

  const fetchMembers = useCallback(async () => {
    setLoading(true)
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()

      if (userError) {
        console.error("Supabase getUser error (fetchMembers):", userError)
        throw userError
      }
      if (!user) {
        setMembers([])
        return
      }

      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })

      if (error) {
        console.error("Supabase select team_members error (fetchMembers):", error)
        throw error
      }
      setMembers((data ?? []) as TeamMember[])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchMembers()
  }, [fetchMembers])

  const addMember = useCallback(
    async (name: string, color: string) => {
      setLoading(true)
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()
        if (userError) {
          console.error("Supabase getUser error (addMember):", userError)
          throw userError
        }
        if (!user) throw new Error("Not authenticated")

        const payload = { name, color, user_id: user.id }

        const { error } = await supabase
          .from("team_members")
          .insert(payload)
          .select("*")
          .single()

        if (error) {
          console.error("Supabase insert team_members error (addMember):", error)
          throw error
        }

        // Refetch so the UI and ordering stay consistent.
        await fetchMembers()
      } finally {
        setLoading(false)
      }
    },
    [fetchMembers],
  )

  const deleteMember = useCallback(
    async (id: string) => {
      setLoading(true)
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError) {
          console.error("Supabase getUser error (deleteMember):", userError)
          throw userError
        }
        if (!user) return

        const { error } = await supabase.from("team_members").delete().eq("id", id).eq("user_id", user.id)
        if (error) {
          console.error("Supabase delete team_members error (deleteMember):", error)
          throw error
        }

        await fetchMembers()
      } finally {
        setLoading(false)
      }
    },
    [fetchMembers],
  )

  return { members, loading, fetchMembers, addMember, deleteMember }
}

