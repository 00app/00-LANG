import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Language } from './curriculum'

export interface DayProgress {
  day: number
  completed: boolean
  completedAt: number | null
  sessionCount: number
}

interface ProgressState {
  currentDay: number
  language: Language | null
  dayProgress: DayProgress[]
  
  // Actions
  setLanguage: (language: Language) => void
  completeDay: () => void
  getCurrentDay: () => number
  getDayProgress: (day: number) => DayProgress | undefined
  resetProgress: () => void
}

// Initialize 30 days of progress
const initializeDayProgress = (): DayProgress[] => {
  return Array.from({ length: 30 }, (_, i) => ({
    day: i + 1,
    completed: false,
    completedAt: null,
    sessionCount: 0,
  }))
}

export const useProgressStore = create<ProgressState>()(
  persist(
    (set, get) => ({
      currentDay: 1,
      language: null,
      dayProgress: initializeDayProgress(),

      setLanguage: (language) => {
        set({ language })
      },

      completeDay: () => {
        const currentDay = get().currentDay
        set((state) => ({
          currentDay: Math.min(currentDay + 1, 30),
          dayProgress: state.dayProgress.map((dp) =>
            dp.day === currentDay
              ? {
                  ...dp,
                  completed: true,
                  completedAt: Date.now(),
                  sessionCount: dp.sessionCount + 1,
                }
              : dp
          ),
        }))
      },

      getCurrentDay: () => get().currentDay,

      getDayProgress: (day) => get().dayProgress.find((dp) => dp.day === day),

      resetProgress: () => {
        set({
          currentDay: 1,
          dayProgress: initializeDayProgress(),
        })
      },
    }),
    {
      name: 'zero-zero-progress',
    }
  )
)
