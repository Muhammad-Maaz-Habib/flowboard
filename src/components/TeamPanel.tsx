import { useMemo, useState } from "react"
import { Trash2 } from "lucide-react"
import { useTeamMembers } from "@/hooks/useTeamMembers"
import type { TeamMember } from "@/types"

const COLOR_OPTIONS = [
  { key: "indigo", label: "Indigo", className: "bg-indigo-500" },
  { key: "blue", label: "Blue", className: "bg-blue-500" },
  { key: "emerald", label: "Emerald", className: "bg-emerald-500" },
  { key: "amber", label: "Amber", className: "bg-amber-500" },
  { key: "rose", label: "Rose", className: "bg-rose-500" },
  { key: "violet", label: "Violet", className: "bg-violet-500" },
] as const

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const a = (parts[0]?.[0] ?? "").toUpperCase()
  const b = (parts[1]?.[0] ?? parts[0]?.[1] ?? "").toUpperCase()
  return `${a}${b}`.trim() || "U"
}

function getMemberColorClass(colorKey: string) {
  const found = COLOR_OPTIONS.find((c) => c.key === colorKey)
  return found?.className ?? "bg-indigo-500"
}

export default function TeamPanel() {
  const { members, loading, addMember, deleteMember } = useTeamMembers()

  const [name, setName] = useState("")
  const [color, setColor] = useState<(typeof COLOR_OPTIONS)[number]["key"]>("indigo")

  const hasMembers = members.length > 0
  const memberCountLabel = useMemo(() => `${members.length} member${members.length === 1 ? "" : "s"}`, [members.length])

  return (
    <div className="min-h-screen bg-[#f4f5f7] text-gray-900 dark:bg-[#0f0f13] dark:text-gray-100">
      <div className="mx-auto max-w-3xl px-6 py-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-lg font-semibold">Team</div>
            <div className="mt-1 text-sm text-gray-500 dark:text-gray-400">{memberCountLabel}</div>
          </div>
        </div>

        <div className="rounded-xl border border-black/5 bg-white p-4 shadow-sm dark:border-white/10 dark:bg-[#1a1a24]">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alex"
                className="h-10 w-full rounded-lg border border-gray-200 bg-gray-50 px-3 text-sm text-gray-800 outline-none focus:border-indigo-500 dark:border-[#2a2a3d] dark:bg-[#0d0d12] dark:text-gray-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-widest text-gray-500 dark:text-gray-400">
                Color
              </label>
              <div className="flex gap-2">
                {COLOR_OPTIONS.map((c) => {
                  const selected = c.key === color
                  return (
                    <button
                      key={c.key}
                      type="button"
                      aria-label={`Pick ${c.label}`}
                      onClick={() => setColor(c.key)}
                      className={[
                        "h-6 w-6 rounded-full cursor-pointer",
                        c.className,
                        selected
                          ? "ring-2 ring-white ring-offset-2 ring-offset-[#16161f]"
                          : "",
                      ].join(" ")}
                    />
                  )
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => {
                const trimmed = name.trim()
                if (!trimmed) return
                void addMember(trimmed, color).then(() => setName(""))
              }}
              className="h-10 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              Add
            </button>
          </div>

          <div className="mt-5">
            {!hasMembers ? (
              <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 p-6 text-center text-sm text-gray-500 dark:border-[#2a2a3d] dark:bg-[#0d0d12] dark:text-gray-400">
                No team members yet
              </div>
            ) : (
              <div className="space-y-2">
                {members.map((m: TeamMember) => (
                  <div key={m.id} className="flex items-center justify-between rounded-lg border border-black/5 bg-white px-3 py-2 dark:border-white/10 dark:bg-[#0d0d12]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={[
                          "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white",
                          getMemberColorClass(m.color),
                        ].join(" ")}
                      >
                        {getInitials(m.name)}
                      </div>
                      <div className="truncate text-sm font-medium">{m.name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteMember(m.id)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-black/5 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white"
                      aria-label={`Delete ${m.name}`}
                      disabled={loading}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

