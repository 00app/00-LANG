'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/auth-store'
import { useSessionStore } from '@/lib/session-store'

export default function DashboardPage() {
  const router = useRouter()
  const { user, setUser } = useAuthStore()
  const { safetyMode, toggleSafetyMode, startSession, stats } = useSessionStore()

  // Redirect if not authenticated
  useEffect(() => {
    const validateSession = async () => {
      try {
        const sessionRes = await fetch('/api/auth/session', { method: 'GET' })
        if (!sessionRes.ok) {
          router.push('/')
          return
        }
        const profileRes = await fetch('/api/profile', { method: 'GET' })
        if (!profileRes.ok) {
          router.push('/')
          return
        }
        const data = await profileRes.json()
        if (!data?.user?.onboardingComplete) {
          router.push('/')
          return
        }
        setUser(data.user)
      } catch {
        router.push('/')
      }
    }
    validateSession()
  }, [router, setUser])

  const handleStartSession = () => {
    startSession()
    router.push('/session')
  }

  if (!user?.isAuthenticated) {
    return null
  }

  return (
    <main className="flex flex-col items-center justify-between min-h-screen bg-black p-6">
      {/* Streak Counter - Top */}
      <div className="flex flex-col items-center pt-12">
        <span className="text-6xl font-light text-white tracking-wide">
          {stats.streak}
        </span>
        <span className="text-lg font-light tracking-[0.3em] text-white/70 mt-2">
          {stats.streak === 1 ? 'DAY' : 'DAYS'}
        </span>
      </div>

      {/* Start Button - Center */}
      <div className="flex flex-col items-center gap-4">
        <button
          onClick={handleStartSession}
          className="relative w-64 h-64 flex items-center justify-center touch-manipulation group"
          aria-label="Start 15 minute session"
        >
          {/* Outer ring */}
          <div className="absolute inset-0 border-2 border-white rounded-full transition-all duration-300 group-hover:border-white/80 group-active:scale-95" />
          
          {/* Inner content */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-2xl font-light tracking-wider text-white">
              START
            </span>
            <span className="text-sm font-light tracking-[0.2em] text-white/70">
              15-MIN SESSION
            </span>
          </div>
        </button>
      </div>

      {/* Safety Mode Toggle - Bottom */}
      <div className="flex flex-col items-center gap-6 pb-12 w-full max-w-xs">
        <button
          onClick={toggleSafetyMode}
          className="w-full flex items-center justify-between px-6 py-5 border-2 border-white touch-manipulation transition-all active:scale-98"
          aria-label={`Safety mode ${safetyMode ? 'on' : 'off'}`}
          aria-pressed={safetyMode}
        >
          <span className="text-lg font-light tracking-wider text-white">
            SAFETY MODE
          </span>
          
          {/* Toggle indicator */}
          <div className="relative w-16 h-8 flex items-center">
            <div className={`absolute inset-0 border-2 border-white transition-colors ${safetyMode ? 'bg-white' : 'bg-black'}`} />
            <div 
              className={`absolute w-6 h-6 transition-all duration-200 ${
                safetyMode 
                  ? 'left-[calc(100%-1.75rem)] bg-black' 
                  : 'left-1 bg-white'
              }`} 
            />
          </div>
        </button>
        
        <p className="text-sm font-light text-white/50 text-center tracking-wide">
          {safetyMode 
            ? 'DRIVING MODE — AUDIO ONLY' 
            : 'PARKED MODE — FULL INTERFACE'
          }
        </p>
      </div>
    </main>
  )
}
