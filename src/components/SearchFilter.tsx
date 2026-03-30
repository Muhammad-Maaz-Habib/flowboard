import { Search, X } from "lucide-react"
import type { Label } from "@/types"

type Props = {
  labels: Label[]
  searchQuery: string
  setSearchQuery: (v: string) => void
  priorityFilter: "all" | "low" | "normal" | "high"
  setPriorityFilter: (v: "all" | "low" | "normal" | "high") => void
  labelFilter: "all" | string
  setLabelFilter: (v: "all" | string) => void
  onClear: () => void
  isClearVisible: boolean
}

export default function SearchFilter({
  labels,
  searchQuery,
  setSearchQuery,
  priorityFilter,
  setPriorityFilter,
  labelFilter,
  setLabelFilter,
  onClear,
  isClearVisible,
}: Props) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="relative w-64">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search tasks..."
          className="w-full rounded-lg border-gray-200 bg-white px-10 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-[#2a2a3d] dark:bg-[#1a1a24] dark:text-gray-100"
        />
      </div>

      <div className="flex items-center gap-3">
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as Props["priorityFilter"])}
          className="w-36 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-[#2a2a3d] dark:bg-[#1a1a24] dark:text-gray-100"
        >
          <option value="all">All priorities</option>
          <option value="low">Low</option>
          <option value="normal">Normal</option>
          <option value="high">High</option>
        </select>

        <select
          value={labelFilter}
          onChange={(e) => setLabelFilter(e.target.value)}
          className="w-36 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-[#2a2a3d] dark:bg-[#1a1a24] dark:text-gray-100"
        >
          <option value="all">All labels</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>

        {isClearVisible ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center justify-center rounded-lg p-2 text-gray-400 hover:text-red-400"
            aria-label="Clear filters"
            title="Clear filters"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  )
}

