import { useCallback, useState } from "react"
import { supabase } from "@/lib/supabase"

export type Comment = {
  id: string
  task_id: string
  content: string
  user_id: string
  created_at: string
}

export async function fetchComments(taskId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true })

  if (error) {
    console.error("Supabase select comments error (fetchComments):", error)
    throw error
  }
  return (data ?? []) as Comment[]
}

export async function addComment(taskId: string, content: string): Promise<void> {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) {
    console.error("Supabase getUser error (addComment):", userError)
    throw userError
  }
  if (!user) throw new Error("Not authenticated")

  const payload = { task_id: taskId, content, user_id: user.id }

  const { error: insertError } = await supabase.from("comments").insert(payload)
  if (insertError) {
    console.error("Supabase insert comments error (addComment):", insertError)
    throw insertError
  }

  await fetchComments(taskId)
}

export function useComments() {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)

  const doFetchComments = useCallback(async (taskId: string) => {
    setLoading(true)
    try {
      const items = await fetchComments(taskId)
      setComments(items)
    } finally {
      setLoading(false)
    }
  }, [])

  const doAddComment = useCallback(
    async (taskId: string, content: string) => {
      setLoading(true)
      try {
        await addComment(taskId, content)
        const items = await fetchComments(taskId)
        setComments(items)
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  return { comments, loading, fetchComments: doFetchComments, addComment: doAddComment }
}

