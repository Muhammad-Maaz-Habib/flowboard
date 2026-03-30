import { BarChart2, Calendar, Info, LayoutDashboard, Trash2, Users, User, Zap } from "lucide-react"
import { useEffect, useRef, useState, type Dispatch, type SetStateAction, type ReactNode } from "react"
import { supabase } from "@/lib/supabase"
import ThemeToggle from "./ThemeToggle"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog"

type Page = "board" | "calendar" | "team" | "stats"

type Props = {
  activePage: Page
  setActivePage: Dispatch<SetStateAction<Page>>
}

const navItems: Array<{
  key: Page
  label: string
  icon: ReactNode
}> = [
  { key: "board", label: "Board", icon: <LayoutDashboard className="w-4 h-4 flex-shrink-0" /> },
  { key: "calendar", label: "Calendar", icon: <Calendar className="w-4 h-4 flex-shrink-0" /> },
  { key: "team", label: "Team", icon: <Users className="w-4 h-4 flex-shrink-0" /> },
  { key: "stats", label: "Stats", icon: <BarChart2 className="w-4 h-4 flex-shrink-0" /> },
]

export default function Sidebar({ activePage, setActivePage }: Props) {
  const [profileOpen, setProfileOpen] = useState(false)
  const [aboutOpen, setAboutOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!profileOpen) return

    const onMouseDown = (e: MouseEvent) => {
      const el = dropdownRef.current
      if (!el) return
      const target = e.target as Node | null
      if (target && !el.contains(target)) setProfileOpen(false)
    }

    document.addEventListener("mousedown", onMouseDown)
    return () => document.removeEventListener("mousedown", onMouseDown)
  }, [profileOpen])

  const clearAllTasks = async () => {
    const ok = window.confirm("Clear all your tasks? This cannot be undone.")
    if (!ok) return

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError) {
      console.error("Supabase getUser error (clearAllTasks):", userError)
      return
    }
    const user = userData.user
    if (!user) return

    const { error } = await supabase.from("tasks").delete().eq("user_id", user.id)
    if (error) {
      console.error("Supabase delete tasks error (clearAllTasks):", error)
      return
    }

    window.dispatchEvent(new Event("flowboard:tasksCleared"))
  }

  return (
    <aside className="w-[220px] flex-shrink-0 border-r border-gray-200 bg-white dark:border-[#2a2a3d] dark:bg-[#13131a] h-full flex flex-col relative">
      <div
        role="button"
        tabIndex={0}
        className="flex items-center gap-2 px-4 py-5 mb-2 cursor-pointer"
        onClick={() => setActivePage("board")}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") setActivePage("board")
        }}
        aria-label="Go to board"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <Zap className="w-4 h-4 text-white fill-white" />
        </div>
        <span className="font-bold text-[15px] tracking-tight bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 dark:from-indigo-400 dark:via-violet-400 dark:to-purple-400 bg-clip-text text-transparent">
          FlowBoard
        </span>
      </div>

      <nav className="flex-1 px-2">
        <div className="space-y-1">
          {navItems.map((item) => {
            const isActive = item.key === activePage
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActivePage(item.key)}
                className={[
                  "flex items-center gap-3 px-4 py-2.5 rounded-lg mx-2 text-sm font-medium transition-colors duration-150 w-[calc(100%-1rem)]",
                  isActive
                    ? "bg-indigo-500/15 text-indigo-400"
                    : "text-gray-400 dark:text-gray-400 hover:bg-white/5 hover:text-gray-200 dark:hover:bg-white/5 dark:hover:text-gray-200",
                ].join(" ")}
              >
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <div className="px-4 pb-4">
        <div className="flex items-center justify-between gap-3 relative">
          <ThemeToggle />
          <button
            type="button"
            aria-label="Open profile menu"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5 dark:bg-white/5"
            onClick={() => setProfileOpen((v) => !v)}
          >
            <User className="h-4 w-4 text-gray-600 dark:text-gray-200" />
          </button>
        </div>

        {profileOpen ? (
          <div
            ref={dropdownRef}
            className="absolute bottom-16 left-4 z-50 w-56 rounded-xl border border-gray-200 bg-white shadow-xl dark:border-[#2a2a3d] dark:bg-[#1e1e2e]"
          >
            <div className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600">
                  <User className="h-5 w-5 text-white" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-medium text-sm text-gray-900 dark:text-gray-100">Guest User</div>
                  <div className="truncate text-xs text-gray-400">Anonymous Session</div>
                </div>
              </div>
            </div>

            <div className="h-px bg-gray-200 dark:bg-[#2a2a3d]" />

            <div className="p-2">
              <button
                type="button"
                onClick={async () => {
                  await clearAllTasks()
                  setProfileOpen(false)
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-black/5 dark:text-gray-200 dark:hover:bg-white/5"
              >
                <Trash2 className="h-4 w-4 text-gray-600 dark:text-gray-200" />
                <span>Clear Board</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false)
                  setAboutOpen(true)
                }}
                className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-black/5 dark:text-gray-200 dark:hover:bg-white/5"
              >
                <Info className="h-4 w-4 text-gray-600 dark:text-gray-200" />
                <span>About FlowBoard</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <Dialog open={aboutOpen} onOpenChange={setAboutOpen}>
        <DialogContent className="border border-gray-200 bg-white dark:border-[#2a2a3d] dark:bg-[#1e1e2e]">
          <DialogHeader>
            <DialogTitle>About FlowBoard</DialogTitle>
            <DialogDescription>
              FlowBoard v1.0 — Built with React, TypeScript, Supabase. A full-featured Kanban board.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </aside>
  )
}

