'use client'

import { SessionPhase, formatTime } from '@/lib/session-store'
import type { LessonSegment } from '@/app/api/session/generate/route'
import { useProgressStore } from '@/lib/progress-store'

interface DrivingModeProps {
  isMicActive: boolean
  currentPhase: SessionPhase
  timeRemaining: number
  currentSegment: LessonSegment | null
  onToggleMic: () => void
  onEndSession: () => void
}

export function DrivingMode({
  isMicActive,
  currentPhase: _currentPhase,
  timeRemaining,
  currentSegment,
  onToggleMic,
  onEndSession,
}: DrivingModeProps) {
  const { currentDay } = useProgressStore()
  // Show call-and-response indicator if segment expects a response
  const isWaitingForResponse = currentSegment?.waitForResponse && currentSegment?.isCallAndResponse
  return (
    <main 
      className="flex flex-col min-h-screen bg-black select-none"
      onClick={onToggleMic}
      role="button"
      tabIndex={0}
      aria-label={isMicActive ? 'Tap anywhere to mute microphone' : 'Tap anywhere to unmute microphone'}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onToggleMic()
        }
      }}
    >
      {/* Minimal phase indicator - top */}
      <div className="flex flex-col items-center pt-8 pointer-events-none gap-2">
        <span className="text-sm font-light tracking-[0.3em] text-white/60">
          MISSION: DAY {currentDay}
        </span>
        {/* Call-and-response indicator */}
        {isWaitingForResponse && (
          <span className="text-xs font-light tracking-wider text-white/60 animate-pulse">
            YOUR TURN
          </span>
        )}
      </div>

      {/* Giant mic button area - center */}
      <div className="flex-1 flex items-center justify-center pointer-events-none">
        <div className="relative flex items-center justify-center">
          {/* Pulsing rings when mic is active */}
          {isMicActive && (
            <>
              <div className="absolute w-48 h-48 border-2 border-white/20 rounded-full animate-ping" style={{ animationDuration: '2s' }} />
              <div className="absolute w-64 h-64 border border-white/10 rounded-full animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.5s' }} />
            </>
          )}
          
          {/* Mic icon */}
          <div className={`relative z-10 w-32 h-32 flex items-center justify-center transition-all duration-300 ${isMicActive ? 'scale-110' : 'scale-100'}`}>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className={`w-20 h-20 transition-colors duration-300 ${isMicActive ? 'text-white' : 'text-white/40'}`}
            >
              {isMicActive ? (
                // Mic on
                <>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
                  />
                </>
              ) : (
                // Mic off (with slash)
                <>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 3l18 18"
                  />
                </>
              )}
            </svg>
          </div>
        </div>
      </div>

      {/* Timer and end button - bottom (small, unobtrusive) */}
      <div className="flex flex-col items-center gap-4 pb-8">
        <span className="text-2xl font-light tracking-wider text-white/60 tabular-nums">
          {formatTime(timeRemaining)}
        </span>
        
        {/* End session button - small, requires intentional tap */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onEndSession()
          }}
          className="px-6 py-2 text-sm font-light tracking-wider text-white/30 border border-white/20 hover:text-white/60 hover:border-white/40 transition-all touch-manipulation"
          aria-label="End session early"
        >
          END
        </button>
      </div>
    </main>
  )
}
