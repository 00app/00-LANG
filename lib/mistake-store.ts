import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Language } from './curriculum'

export type MistakeCategory = 'grammar' | 'vocabulary' | 'pronunciation' | 'idiom'

export interface MistakeEntry {
  id: string
  phrase: string           // What user attempted
  correction: string       // Correct version
  explanation: string      // Why it was wrong (natural, not robotic)
  category: MistakeCategory
  language: Language
  reviewCount: number      // Times reviewed
  lastReviewed: number     // Timestamp
  createdAt: number        // When mistake was made
  mastery: number          // 0-100, drives spaced repetition
}

interface MistakeState {
  entries: MistakeEntry[]
  
  // Actions
  addMistake: (entry: Omit<MistakeEntry, 'id' | 'reviewCount' | 'lastReviewed' | 'createdAt' | 'mastery'>) => void
  markReviewed: (id: string, success: boolean) => void
  getDueForReview: (language: Language) => MistakeEntry[]
  getMistakesByCategory: (language: Language) => Record<MistakeCategory, MistakeEntry[]>
  clearMistakes: () => void
}

// SM-2 inspired spaced repetition intervals (in hours)
const REVIEW_INTERVALS = [1, 6, 24, 72, 168, 336, 720] // 1h, 6h, 1d, 3d, 1w, 2w, 1m

const generateId = (): string => {
  return `mistake-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

// Calculate next review time based on mastery
const getNextReviewTime = (mastery: number): number => {
  // Mastery 0-100 maps to intervals 0-6
  const intervalIndex = Math.min(Math.floor(mastery / 15), REVIEW_INTERVALS.length - 1)
  const hoursUntilReview = REVIEW_INTERVALS[intervalIndex]
  return Date.now() + (hoursUntilReview * 60 * 60 * 1000)
}

export const useMistakeStore = create<MistakeState>()(
  persist(
    (set, get) => ({
      entries: [],

      addMistake: (entry) => {
        const newEntry: MistakeEntry = {
          ...entry,
          id: generateId(),
          reviewCount: 0,
          lastReviewed: 0,
          createdAt: Date.now(),
          mastery: 0,
        }
        
        // Check if similar mistake already exists (prevent duplicates)
        const existing = get().entries.find(
          (e) => e.phrase.toLowerCase() === entry.phrase.toLowerCase() && e.language === entry.language
        )
        
        if (existing) {
          // Reset mastery for repeated mistake
          set((state) => ({
            entries: state.entries.map((e) =>
              e.id === existing.id
                ? { ...e, mastery: Math.max(0, e.mastery - 20), reviewCount: 0 }
                : e
            ),
          }))
          return
        }
        
        set((state) => ({
          entries: [...state.entries, newEntry],
        }))
      },

      markReviewed: (id, success) => {
        set((state) => ({
          entries: state.entries.map((entry) => {
            if (entry.id !== id) return entry
            
            // Adjust mastery based on success
            const masteryDelta = success ? 15 : -10
            const newMastery = Math.max(0, Math.min(100, entry.mastery + masteryDelta))
            
            return {
              ...entry,
              reviewCount: entry.reviewCount + 1,
              lastReviewed: Date.now(),
              mastery: newMastery,
            }
          }),
        }))
      },

      getDueForReview: (language) => {
        const now = Date.now()
        return get()
          .entries
          .filter((entry) => {
            if (entry.language !== language) return false
            if (entry.mastery >= 100) return false // Mastered
            
            // Never reviewed = always due
            if (entry.lastReviewed === 0) return true
            
            // Check if review interval has passed
            const nextReview = getNextReviewTime(entry.mastery)
            const timeSinceLastReview = now - entry.lastReviewed
            const requiredInterval = nextReview - entry.lastReviewed
            
            return timeSinceLastReview >= requiredInterval * 0.8 // 80% of interval = due soon
          })
          .sort((a, b) => {
            // Prioritize: never reviewed > lower mastery > older
            if (a.lastReviewed === 0 && b.lastReviewed !== 0) return -1
            if (b.lastReviewed === 0 && a.lastReviewed !== 0) return 1
            if (a.mastery !== b.mastery) return a.mastery - b.mastery
            return a.createdAt - b.createdAt
          })
          .slice(0, 5) // Max 5 items for 3-min review
      },

      getMistakesByCategory: (language) => {
        const result: Record<MistakeCategory, MistakeEntry[]> = {
          grammar: [],
          vocabulary: [],
          pronunciation: [],
          idiom: [],
        }
        
        get()
          .entries
          .filter((e) => e.language === language)
          .forEach((entry) => {
            result[entry.category].push(entry)
          })
        
        return result
      },

      clearMistakes: () => {
        set({ entries: [] })
      },
    }),
    {
      name: 'zero-zero-mistakes',
    }
  )
)
