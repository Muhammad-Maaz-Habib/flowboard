export type Task = {
  id: string
  title: string
  description?: string
  status: "todo" | "in_progress" | "in_review" | "done"
  priority: "low" | "normal" | "high"
  due_date?: string
  user_id: string
  created_at: string
  labels?: Label[]
  assignees?: TeamMember[]
}

export type Label = {
  id: string
  name: string
  color: string
  user_id: string
}

export type TeamMember = {
  id: string
  name: string
  color: string
  user_id: string
  created_at: string
}

export type TaskLabel = {
  task_id: string
  label_id: string
}

export type Column = {
  id: string
  title: string
  status: Task["status"]
}

