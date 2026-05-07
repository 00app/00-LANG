'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/auth-store'
import { useSessionStore } from '@/lib/session-store'
import { DrivingMode } from '@/components/session/driving-mode'
import { ParkedMode } from '@/components/session/parked-mode'
import { SessionComplete } from '@/components/session/session-complete'
import { SessionPlayer } from '@/components/session/session-player'
import type { LessonSegment } from '@/app/api/session/generate/route'

export default function SessionPage() {
  const router = useRouter()
  const { user, setUser } = useAuthStore()
  const { 
    isActive, 
    safetyMode, 
    currentPhase, 
    timeRemaining, 
    isMicActive,
    transcript,
    tick,
    toggleMic,
    toggleSafetyMode,
    endSession,
    resetSession,
    addTranscriptEntry,
  } = useSessionStore()
  
  const [showComplete, setShowComplete] = useState(false)
  const [showRecap, setShowRecap] = useState(false)
  const [currentSegment, setCurrentSegment] = useState<LessonSegment | null>(null)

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
        if (!data?.user?.isAuthenticated) {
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

  // Start session timer
  useEffect(() => {
    if (!isActive) return

    const interval = setInterval(() => {
      tick()
    }, 1000)

    return () => clearInterval(interval)
  }, [isActive, tick])

  // Check for session complete
  useEffect(() => {
    if (isActive && timeRemaining <= 0) {
      endSession()
      setShowComplete(true)
    }
  }, [isActive, timeRemaining, endSession])

  // Handle segment changes from SessionPlayer
  const handleSegmentChange = useCallback((segment: LessonSegment | null) => {
    setCurrentSegment(segment)
    if (!segment) {
      // Lesson complete
      endSession()
      setShowComplete(true)
    }
  }, [endSession])

  // Handle transcript updates from SessionPlayer
  const handleTranscriptUpdate = useCallback((text: string, role: 'user' | 'ai') => {
    addTranscriptEntry({ role, text })
  }, [addTranscriptEntry])

  const handleEndSession = useCallback(() => {
    endSession()
    setShowComplete(true)
  }, [endSession])

  const handleBackToDashboard = useCallback(() => {
    resetSession()
    setShowComplete(false)
    setShowRecap(false)
    router.push('/dashboard')
  }, [resetSession, router])

  const handleShowRecap = useCallback(() => {
    setShowRecap(true)
  }, [])

  if (!user?.isAuthenticated) {
    return null
  }

  // Session Complete Screen
  if (showComplete) {
    return (
      <SessionComplete 
        onBackToDashboard={handleBackToDashboard}
      />
    )
  }

  // Driving Mode (Safety ON)
  if (safetyMode) {
    return (
      <>
        <SessionPlayer 
          onSegmentChange={handleSegmentChange}
          onTranscriptUpdate={handleTranscriptUpdate}
        />
        <DrivingMode
          isMicActive={isMicActive}
          currentPhase={currentPhase}
          timeRemaining={timeRemaining}
          currentSegment={currentSegment}
          onToggleMic={toggleMic}
          onEndSession={handleEndSession}
        />
      </>
    )
  }

  // Parked Mode (Safety OFF)
  return (
    <>
      <SessionPlayer 
        onSegmentChange={handleSegmentChange}
        onTranscriptUpdate={handleTranscriptUpdate}
      />
      <ParkedMode
        currentPhase={currentPhase}
        timeRemaining={timeRemaining}
        transcript={transcript}
        currentSegment={currentSegment}
        showRecap={showRecap}
        onShowRecap={handleShowRecap}
        onToggleSafetyMode={toggleSafetyMode}
        onEndSession={handleEndSession}
      />
    </>
  )
}
