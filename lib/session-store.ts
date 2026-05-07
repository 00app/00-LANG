import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type SessionPhase = 'REVIEW' | 'CORE_LESSON' | 'PRACTICE'

export interface TranscriptEntry {
  role: 'user' | 'ai'
  text: string
  timestamp: number
}

export interface SessionStats {
  streak: number
  lastSessionDate: string | null
  totalSessions: number
}

interface SessionState {
  // Session status
  isActive: boolean
  safetyMode: boolean
  currentPhase: SessionPhase
  timeRemaining: number // in seconds
  totalTime: number // 15 minutes = 900 seconds
  
  // Mic state
  isMicActive: boolean
  
  // Transcript
  transcript: TranscriptEntry[]
  
  // Stats
  stats: SessionStats
  
  // Actions
  startSession: () => void
  endSession: () => void
  toggleSafetyMode: () => void
  toggleMic: () => void
  tick: () => void
  addTranscriptEntry: (entry: Omit<TranscriptEntry, 'timestamp'>) => void
  resetSession: () => void
  updateStreak: () => void
}

const TOTAL_SESSION_TIME = 900 // 15 minutes in seconds

// Phase boundaries in seconds from start
const PHASE_BOUNDARIES = {
  REVIEW: { start: 0, end: 180 }, // 0-3 min
  CORE_LESSON: { start: 180, end: 600 }, // 3-10 min
  PRACTICE: { start: 600, end: 900 }, // 10-15 min
}

const getPhaseFromTime = (elapsedSeconds: number): SessionPhase => {
  if (elapsedSeconds < PHASE_BOUNDARIES.REVIEW.end) return 'REVIEW'
  if (elapsedSeconds < PHASE_BOUNDARIES.CORE_LESSON.end) return 'CORE_LESSON'
  return 'PRACTICE'
}

const isToday = (dateString: string): boolean => {
  const today = new Date().toDateString()
  return new Date(dateString).toDateString() === today
}

const isYesterday = (dateString: string): boolean => {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return new Date(dateString).toDateString() === yesterday.toDateString()
}

export const useSessionStore = create<SessionState>()(
  persist(
    (set, get) => ({
      isActive: false,
      safetyMode: true, // Default to safe mode (driving)
      currentPhase: 'REVIEW',
      timeRemaining: TOTAL_SESSION_TIME,
      totalTime: TOTAL_SESSION_TIME,
      isMicActive: false,
      transcript: [],
      stats: {
        streak: 0,
        lastSessionDate: null,
        totalSessions: 0,
      },

      startSession: () => {
        set({
          isActive: true,
          currentPhase: 'REVIEW',
          timeRemaining: TOTAL_SESSION_TIME,
          isMicActive: false,
          transcript: [],
        })
      },

      endSession: () => {
        const state = get()
        set({
          isActive: false,
          isMicActive: false,
        })
        // Update streak when session completes
        state.updateStreak()
      },

      toggleSafetyMode: () => {
        set((state) => ({ safetyMode: !state.safetyMode }))
      },

      toggleMic: () => {
        set((state) => ({ isMicActive: !state.isMicActive }))
      },

      tick: () => {
        set((state) => {
          if (!state.isActive || state.timeRemaining <= 0) {
            return state
          }
          
          const newTimeRemaining = state.timeRemaining - 1
          const elapsedTime = TOTAL_SESSION_TIME - newTimeRemaining
          const newPhase = getPhaseFromTime(elapsedTime)
          
          return {
            timeRemaining: newTimeRemaining,
            currentPhase: newPhase,
          }
        })
      },

      addTranscriptEntry: (entry) => {
        set((state) => ({
          transcript: [
            ...state.transcript,
            { ...entry, timestamp: Date.now() },
          ],
        }))
      },

      resetSession: () => {
        set({
          isActive: false,
          currentPhase: 'REVIEW',
          timeRemaining: TOTAL_SESSION_TIME,
          isMicActive: false,
          transcript: [],
        })
      },

      updateStreak: () => {
        set((state) => {
          const today = new Date().toISOString()
          const lastDate = state.stats.lastSessionDate
          
          let newStreak = state.stats.streak
          
          if (!lastDate) {
            // First session ever
            newStreak = 1
          } else if (isToday(lastDate)) {
            // Already did a session today, streak unchanged
            newStreak = state.stats.streak
          } else if (isYesterday(lastDate)) {
            // Consecutive day, increment streak
            newStreak = state.stats.streak + 1
          } else {
            // Streak broken, start over
            newStreak = 1
          }
          
          return {
            stats: {
              streak: newStreak,
              lastSessionDate: today,
              totalSessions: state.stats.totalSessions + 1,
            },
          }
        })
      },
    }),
    {
      name: 'zero-zero-session',
      partialize: (state) => ({
        safetyMode: state.safetyMode,
        stats: state.stats,
      }),
    }
  )
)

// Helper to format time as MM:SS
export const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
}

// Get phase display name
export const getPhaseDisplayName = (phase: SessionPhase): string => {
  switch (phase) {
    case 'REVIEW':
      return 'REVIEW'
    case 'CORE_LESSON':
      return 'CORE LESSON'
    case 'PRACTICE':
      return 'PRACTICE'
  }
}
