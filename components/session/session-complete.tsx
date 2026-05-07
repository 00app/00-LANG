'use client'

import { useSessionStore } from '@/lib/session-store'

interface SessionCompleteProps {
  onBackToDashboard: () => void
}

export function SessionComplete({ onBackToDashboard }: SessionCompleteProps) {
  const { stats } = useSessionStore()

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-black p-6">
      <div className="flex flex-col items-center gap-12 text-center max-w-sm">
        {/* Completion indicator */}
        <div className="w-24 h-24 border-2 border-white flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            className="w-12 h-12 text-white"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
        </div>

        {/* Message */}
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-light tracking-wider text-white">
            SESSION COMPLETE
          </h1>
          <p className="text-lg font-light text-white/60">
            15 minutes of focused learning
          </p>
        </div>

        {/* Streak */}
        <div className="flex flex-col items-center gap-2 py-6 px-12 border-2 border-white/30">
          <span className="text-5xl font-light text-white">
            {stats.streak}
          </span>
          <span className="text-sm font-light tracking-[0.3em] text-white/50">
            DAY STREAK
          </span>
        </div>

        {/* Stats */}
        <div className="flex flex-col gap-2 w-full">
          <div className="flex justify-between py-3 border-b border-white/20">
            <span className="text-sm font-light text-white/50 tracking-wider">
              TOTAL SESSIONS
            </span>
            <span className="text-lg font-light text-white tabular-nums">
              {stats.totalSessions}
            </span>
          </div>
        </div>

        {/* Back button */}
        <button
          onClick={onBackToDashboard}
          className="w-full py-4 text-lg font-light tracking-wider text-black bg-white border-2 border-white touch-manipulation hover:bg-white/90 transition-all"
        >
          DONE
        </button>
      </div>
    </main>
  )
}
