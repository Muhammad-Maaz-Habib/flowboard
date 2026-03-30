import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"
import type { Session } from "@supabase/supabase-js"
import { getSession, signInAnonymously } from "./lib/supabase"
import KanbanBoard from "./components/Board/KanbanBoard"
import Sidebar from "./components/Sidebar"
import CalendarView from "./components/CalendarView"
import TeamPanel from "./components/TeamPanel"
import StatsView from "./components/StatsView"

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activePage, setActivePage] = useState<"board" | "calendar" | "team" | "stats">("board")

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      setIsLoading(true)
      setErrorMessage(null)
      try {
        const { data: sessionData, error: sessionError } = await getSession()
        if (sessionError) throw sessionError
        if (cancelled) return

        const existingSession = sessionData.session as Session | null

        if (!existingSession) {
          const { data: anonData, error: anonError } = await signInAnonymously()
          if (anonError) {
            console.error("Supabase signInAnonymously error:", anonError)
            setErrorMessage(
              anonError.message ? anonError.message : typeof anonError === "string" ? anonError : JSON.stringify(anonError),
            )
            return
          }
          if (cancelled) return
          setSession(anonData.session ?? null)
        } else {
          setSession(existingSession)
        }
      } catch (err) {
        console.error(err)
        if (!cancelled) {
          setSession(null)
          setErrorMessage(err instanceof Error ? err.message : String(err))
        }
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  if (isLoading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#f4f5f7] text-indigo-500 dark:bg-[#0f0f13]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] text-gray-900 dark:bg-[#0f0f13] dark:text-gray-100">
        <div className="flex h-full flex-col items-center justify-center px-6">
          <div className="w-full max-w-2xl rounded-xl border border-black/5 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#1a1a24]">
            <div className="text-sm font-medium">Supabase error</div>
            <div className="mt-2 break-words rounded-md border border-black/5 bg-gray-50 p-4 text-sm text-gray-700 dark:border-white/10 dark:bg-[#0f0f13] dark:text-gray-100">
              {errorMessage}
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#f4f5f7] text-gray-900 dark:bg-[#0f0f13] dark:text-gray-100">
        <div className="flex h-full flex-col items-center justify-center px-6 text-center">
          <div className="rounded-xl border border-black/5 bg-white px-6 py-5 shadow-sm dark:border-white/10 dark:bg-[#1a1a24]">
            <div className="text-sm font-medium">Session unavailable</div>
            <div className="mt-1 text-sm text-gray-500 dark:text-gray-300">
              Check the Supabase console logs for the root cause.
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-row h-screen overflow-hidden bg-[#f4f5f7] dark:bg-[#0f0f13]">
      <Sidebar activePage={activePage} setActivePage={setActivePage} />
      <div className="flex-1 flex flex-col overflow-hidden">
        {activePage === "board" ? (
          <div className="flex-1 overflow-hidden">
            <KanbanBoard />
          </div>
        ) : (
          <div className="flex-1 overflow-auto p-6">
            {activePage === "calendar" ? <CalendarView /> : null}
            {activePage === "team" ? <TeamPanel /> : null}
            {activePage === "stats" ? <StatsView /> : null}
          </div>
        )}
      </div>
    </div>
  )
}
