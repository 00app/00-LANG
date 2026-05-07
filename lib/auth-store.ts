import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Language = 'french' | 'portuguese-br' | 'portuguese-pt' | null
export type Gender = 'male' | 'female'
export type AgeRange = 'youth' | 'mid' | 'elderly'
export type Purpose = 'relocation' | 'holiday' | 'business'

export interface ApiKeys {
  gemini: string
  openai: string
  anthropic: string
}

export interface UserProfile {
  id: string
  language: Language
  gender: Gender
  ageRange: AgeRange
  purpose: Purpose
  goal: string
  apiKeys: ApiKeys
  isAuthenticated: boolean
  onboardingComplete: boolean
}

interface AuthState {
  user: UserProfile | null
  setUser: (user: UserProfile | null) => void
  updateUser: (updates: Partial<UserProfile>) => void
  logout: () => void
}

const initialUser: UserProfile = {
  id: '',
  language: null,
  gender: 'male',
  ageRange: 'mid',
  purpose: 'relocation',
  goal: '',
  apiKeys: {
    gemini: '',
    openai: '',
    anthropic: '',
  },
  isAuthenticated: false,
  onboardingComplete: false,
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (user) => set({ user }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      logout: () => set({ user: null }),
    }),
    {
      name: 'zero-zero-auth',
      partialize: (state) => ({
        user: state.user
          ? {
              ...state.user,
              apiKeys: {
                gemini: '',
                openai: '',
                anthropic: '',
              },
              isAuthenticated: false,
            }
          : null,
      }),
    }
  )
)

export { initialUser }
