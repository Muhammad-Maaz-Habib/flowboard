import { useEffect, useState, type FormEvent } from "react"
import type { Task } from "@/types"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog"

type Props = {
  open: boolean
  onClose: () => void
  onSubmit: (task: Partial<Task>) => void
  columnId: string
}

const priorityOptions: Array<Task["priority"]> = ["low", "normal", "high"]

export default function TaskModal({ open, onClose, onSubmit, columnId }: Props) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState<Task["priority"]>("normal")
  const [dueDate, setDueDate] = useState<string>("")

  const inputClassName =
    "h-10 w-full rounded-lg border border-black/10 bg-gray-50 px-3 text-sm text-gray-800 outline-none focus:border-indigo-500 focus:ring-0 dark:border-[#2a2a3d] dark:bg-[#0d0d12] dark:text-gray-100"

  const textareaClassName =
    "w-full rounded-lg border border-black/10 bg-gray-50 px-3 py-2 text-sm text-gray-800 outline-none focus:border-indigo-500 focus:ring-0 dark:border-[#2a2a3d] dark:bg-[#0d0d12] dark:text-gray-100"

  useEffect(() => {
    if (!open) return
    // Reset form when modal opens, so each column starts fresh.
    Promise.resolve().then(() => {
      setTitle("")
      setDescription("")
      setPriority("normal")
      setDueDate("")
    })
  }, [open, columnId])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()

    const trimmedTitle = title.trim()
    if (!trimmedTitle) return

    onSubmit({
      title: trimmedTitle,
      description: description.trim() ? description.trim() : undefined,
      priority,
      due_date: dueDate ? dueDate : undefined,
      status: columnId as Task["status"],
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
    >
      <DialogContent className="w-[92vw] max-w-xl border border-black/10 bg-white dark:border-[#2a2a3d] dark:bg-[#16161f]">
        <DialogHeader>
          <DialogTitle className="text-gray-900 dark:text-gray-100">Create Task</DialogTitle>
          <DialogDescription>Create a new task in this column.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="task-title">
              Title
            </label>
            <input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className={inputClassName}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="task-description">
              Description
            </label>
            <textarea
              id="task-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className={textareaClassName}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="task-priority">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as Task["priority"])}
                className={inputClassName}
              >
                {priorityOptions.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-900 dark:text-gray-100" htmlFor="task-due">
                Due date
              </label>
              <input
                id="task-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClassName}
              />
            </div>
          </div>

          <DialogFooter className="pt-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-lg px-4 py-2 text-sm font-medium text-gray-500 hover:bg-black/5 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-gray-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-10 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Create
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

