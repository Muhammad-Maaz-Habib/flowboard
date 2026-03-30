import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    Promise.resolve().then(() => {
      setIsDark(document.documentElement.classList.contains("dark"))
    })
  }, [])

  return (
    <button
      type="button"
      aria-label="Toggle theme"
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-transparent text-gray-600 hover:bg-black/5 hover:text-gray-400 dark:text-gray-200 dark:hover:bg-white/5 dark:hover:text-gray-100"
      onClick={() => {
        document.documentElement.classList.toggle("dark")
        setIsDark(document.documentElement.classList.contains("dark"))
      }}
    >
      {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </button>
  )
}

