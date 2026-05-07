'use client'

import { SessionPhase, TranscriptEntry, formatTime, getPhaseDisplayName } from '@/lib/session-store'
import { useMistakeStore } from '@/lib/mistake-store'
import { useAuthStore } from '@/lib/auth-store'
import { useState, useEffect, useRef } from 'react'
import type { LessonSegment } from '@/app/api/session/generate/route'
import type { Language } from '@/lib/curriculum'

interface ParkedModeProps {
  currentPhase: SessionPhase
  timeRemaining: number
  transcript: TranscriptEntry[]
  currentSegment: LessonSegment | null
  showRecap: boolean
  onShowRecap: () => void
  onToggleSafetyMode: () => void
  onEndSession: () => void
}

// Mock roleplay choices based on current phase
const getRoleplayChoices = (phase: SessionPhase): string[] => {
  switch (phase) {
    case 'REVIEW':
      return [
        'I remember this one',
        'Can you repeat that?',
        'Show me an example',
      ]
    case 'CORE_LESSON':
      return [
        'Je voudrais...',
        'Could you slow down?',
        'What does that mean?',
      ]
    case 'PRACTICE':
      return [
        'Un café, s\'il vous plaît',
        'Je voudrais l\'addition',
        'Merci beaucoup',
      ]
  }
}

// Mock recap data
const mockRecap = {
  phrasesLearned: [
    { phrase: 'Je voudrais commander', translation: 'I would like to order' },
    { phrase: 'L\'addition, s\'il vous plaît', translation: 'The check, please' },
    { phrase: 'C\'était délicieux', translation: 'It was delicious' },
  ],
  mistakesToReview: [
    { mistake: 'Je veux un café', correction: 'Je voudrais un café', note: 'Use "voudrais" for politeness' },
  ],
  progress: 'Great session! Your restaurant vocabulary is improving.',
}

const getRelocationTips = (phase: SessionPhase): string[] => {
  switch (phase) {
    case 'REVIEW':
      return [
        'Repeat key address and ID phrases before any office visit.',
        'Keep one sentence ready to ask for slower speech politely.',
      ]
    case 'CORE_LESSON':
      return [
        'Practice one housing or utility sentence you can use today.',
        'Save two keywords from this lesson to use in a real errand.',
      ]
    case 'PRACTICE':
      return [
        'Rehearse your first line for landlord, bank, or registration desks.',
        'Use short confirmation phrases to avoid costly misunderstandings.',
      ]
  }
}

export function ParkedMode({
  currentPhase,
  timeRemaining,
  transcript,
  currentSegment,
  showRecap,
  onShowRecap,
  onToggleSafetyMode,
  onEndSession,
}: ParkedModeProps) {
  const { user } = useAuthStore()
  const { entries: mistakes } = useMistakeStore()
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null)
  const transcriptEndRef = useRef<HTMLDivElement>(null)
  
  const language = (user?.language || 'french') as Language
  const languageMistakes = mistakes.filter(m => m.language === language)
  
  // Auto-scroll transcript
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [transcript])
  
  // Get dynamic roleplay choices based on current segment
  const roleplayChoices = currentSegment?.expectedResponse 
    ? [currentSegment.expectedResponse, ...getRoleplayChoices(currentPhase).slice(0, 2)]
    : getRoleplayChoices(currentPhase)

  // Recap View
  if (showRecap) {
    return (
      <main className="flex flex-col min-h-screen bg-black">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b-2 border-white/20">
          <span className="text-lg font-light tracking-wider text-white">
            SESSION RECAP
          </span>
          <button
            onClick={onEndSession}
            className="text-sm font-light tracking-wider text-white/50 hover:text-white transition-colors"
          >
            DONE
          </button>
        </div>

        {/* Recap Content */}
        <div className="flex-1 overflow-auto p-6">
          {/* Phrases Learned */}
          <section className="mb-8">
            <h2 className="text-sm font-light tracking-[0.3em] text-white/50 mb-4">
              PHRASES LEARNED
            </h2>
            <div className="flex flex-col gap-3">
              {mockRecap.phrasesLearned.map((item, i) => (
                <div key={i} className="p-4 border-2 border-white/30">
                  <p className="text-lg font-light text-white mb-1">{item.phrase}</p>
                  <p className="text-sm font-light text-white/50">{item.translation}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Mistakes to Review */}
          {languageMistakes.length > 0 && (
            <section className="mb-8">
              <h2 className="text-sm font-light tracking-[0.3em] text-white/50 mb-4">
                REVIEW THESE
              </h2>
              <div className="flex flex-col gap-3">
                {languageMistakes.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-4 border-2 border-white">
                    <p className="text-base font-light text-white/50 line-through mb-1">
                      {item.phrase}
                    </p>
                    <p className="text-lg font-light text-white mb-2">{item.correction}</p>
                    <p className="text-sm font-light text-white/70">{item.explanation}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Progress Note */}
          <section>
            <p className="text-base font-light text-white/70 text-center italic">
              {mockRecap.progress}
            </p>
          </section>

          <section className="mt-8">
            <h2 className="text-sm font-light tracking-[0.3em] text-white/50 mb-4">
              RELOCATION TIPS
            </h2>
            <div className="flex flex-col gap-3">
              {getRelocationTips(currentPhase).map((tip, i) => (
                <div key={i} className="p-4 border-2 border-white/40">
                  <p className="text-base font-light text-white">{tip}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="flex flex-col min-h-screen bg-black">
      {/* Header with phase and timer */}
      <div className="flex items-center justify-between px-6 py-4 border-b-2 border-white/20">
        <span className="text-sm font-light tracking-[0.3em] text-white/50">
          {getPhaseDisplayName(currentPhase)}
        </span>
        <span className="text-lg font-light tracking-wider text-white tabular-nums">
          {formatTime(timeRemaining)}
        </span>
      </div>

      {/* Scrollable Transcript */}
      <div className="flex-1 overflow-auto p-6">
        <div className="flex flex-col gap-4">
          {transcript.length === 0 ? (
            <p className="text-center text-white/30 font-light py-8">
              Session starting...
            </p>
          ) : (
            <>
              {transcript.map((entry, i) => (
                <div
                  key={i}
                  className={`p-4 ${
                    entry.role === 'ai'
                      ? 'border-l-2 border-white/50 pl-4'
                      : 'border-l-2 border-white ml-8 pl-4'
                  }`}
                >
                  <span className="text-xs font-light tracking-wider text-white/40 block mb-1">
                    {entry.role === 'ai' ? 'TUTOR' : 'YOU'}
                  </span>
                  <p className="text-lg font-light text-white leading-relaxed">
                    {entry.text}
                  </p>
                </div>
              ))}
              <div ref={transcriptEndRef} />
            </>
          )}
        </div>
      </div>

      {/* Roleplay Choices */}
      {currentPhase === 'PRACTICE' && (
        <div className="px-6 py-4 border-t-2 border-white/20">
          <div className="flex flex-wrap gap-3 justify-center">
            {roleplayChoices.map((choice, i) => (
              <button
                key={i}
                onClick={() => setSelectedChoice(choice)}
                className={`px-5 py-3 text-base font-light tracking-wide border-2 transition-all touch-manipulation ${
                  selectedChoice === choice
                    ? 'border-white bg-white text-black'
                    : 'border-white/50 text-white hover:border-white'
                }`}
              >
                {choice}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom Actions */}
      <div className="flex flex-col gap-3 p-6 border-t-2 border-white/20">
        <button
          onClick={onShowRecap}
          className="w-full py-4 text-lg font-light tracking-wider text-black bg-white border-2 border-white touch-manipulation hover:bg-white/90 transition-all"
        >
          I AM PARKED
        </button>
        
        <div className="flex gap-3">
          <button
            onClick={onToggleSafetyMode}
            className="flex-1 py-3 text-sm font-light tracking-wider text-white/50 border-2 border-white/30 hover:border-white/50 hover:text-white/70 transition-all touch-manipulation"
          >
            SWITCH TO DRIVING
          </button>
          <button
            onClick={onEndSession}
            className="px-6 py-3 text-sm font-light tracking-wider text-white/30 border-2 border-white/20 hover:border-white/40 hover:text-white/50 transition-all touch-manipulation"
          >
            END
          </button>
        </div>
      </div>
    </main>
  )
}
