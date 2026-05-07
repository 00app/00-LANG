'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useSessionStore } from '@/lib/session-store'
import { useMistakeStore } from '@/lib/mistake-store'
import { useAuthStore } from '@/lib/auth-store'
import { useProgressStore } from '@/lib/progress-store'
import type { LessonSegment, GeneratedLesson } from '@/app/api/session/generate/route'
import type { Language } from '@/lib/curriculum'

type BrowserSpeechRecognition = any

// ═══════════════════════════════════════════════════════════════
// STATE MACHINE DEFINITION
// ═══════════════════════════════════════════════════════════════
export type PlayerState = 
  | 'IDLE'           // Waiting for session to start
  | 'GENERATING'     // Fetching lesson from API
  | 'TUTOR_SPEAKING' // Playing TTS audio
  | 'LISTENING'      // Waiting for user speech input
  | 'EVALUATING'     // Comparing user input to expected response

interface SessionPlayerProps {
  onSegmentChange?: (segment: LessonSegment | null) => void
  onTranscriptUpdate?: (text: string, role: 'user' | 'ai') => void
  onStateChange?: (state: PlayerState) => void
}

export function SessionPlayer({ 
  onSegmentChange, 
  onTranscriptUpdate,
  onStateChange 
}: SessionPlayerProps) {
  const { user } = useAuthStore()
  const { isActive, isMicActive, addTranscriptEntry, toggleMic } = useSessionStore()
  const { entries: mistakes, addMistake, markReviewed } = useMistakeStore()
  const { currentDay, language: progressLanguage } = useProgressStore()
  
  // State Machine
  const [playerState, setPlayerState] = useState<PlayerState>('IDLE')
  
  // Lesson State
  const [lesson, setLesson] = useState<GeneratedLesson | null>(null)
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0)
  const [error, setError] = useState<string | null>(null)
  
  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null)
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const prefetchedAudioRef = useRef<string | null>(null)
  const prefetchingRef = useRef<boolean>(false)
  const currentTranscriptRef = useRef<string>('')

  // Voice commands for hands-free driving
  const SKIP_COMMANDS = ['next', 'skip', 'continue', 'suivant', 'próximo', 'próxima', 'pular']

  const language = (user?.language || progressLanguage || 'french') as Language

  // Notify parent of state changes
  useEffect(() => {
    onStateChange?.(playerState)
  }, [playerState, onStateChange])

  // ═══════════════════════════════════════════════════════════════
  // STATE MACHINE TRANSITIONS
  // ═══════════════════════════════════════════════════════════════
  
  const transitionTo = useCallback((newState: PlayerState) => {
    setPlayerState(newState)
  }, [])

  // IDLE → GENERATING: When session becomes active
  useEffect(() => {
    if (isActive && playerState === 'IDLE' && !lesson) {
      transitionTo('GENERATING')
      fetchLesson()
    }
  }, [isActive, playerState, lesson])

  // GENERATING → TUTOR_SPEAKING: When lesson is loaded
  useEffect(() => {
    if (playerState === 'GENERATING' && lesson && lesson.segments.length > 0) {
      transitionTo('TUTOR_SPEAKING')
    }
  }, [playerState, lesson])

  // TUTOR_SPEAKING: Process current segment
  useEffect(() => {
    if (playerState !== 'TUTOR_SPEAKING' || !lesson) return
    
    const segment = lesson.segments[currentSegmentIndex]
    if (!segment) {
      // Lesson complete
      onSegmentChange?.(null)
      transitionTo('IDLE')
      return
    }

    playSegment(segment)
  }, [playerState, currentSegmentIndex, lesson])

  // Handle segment changes notification
  useEffect(() => {
    if (lesson && lesson.segments[currentSegmentIndex]) {
      onSegmentChange?.(lesson.segments[currentSegmentIndex])
    }
  }, [currentSegmentIndex, lesson, onSegmentChange])

  // LISTENING: Handle mic toggle
  useEffect(() => {
    if (playerState !== 'LISTENING') return

    if (isMicActive) {
      startListening()
    } else {
      // Auto-enable mic when entering LISTENING state
      toggleMic()
    }
  }, [playerState, isMicActive])

  // ═══════════════════════════════════════════════════════════════
  // SPEECH RECOGNITION SETUP
  // ═══════════════════════════════════════════════════════════════
  
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognitionCtor) return

    const recognition = new SpeechRecognitionCtor()
    recognition.continuous = false
    recognition.interimResults = true
    
    const langMap: Record<Language, string> = {
      french: 'fr-FR',
      'portuguese-br': 'pt-BR',
      'portuguese-pt': 'pt-PT',
    }
    recognition.lang = langMap[language]

    recognition.onresult = (event: any) => {
      const result = event.results[event.results.length - 1]
      const transcript = result[0].transcript
      
      if (result.isFinal) {
        handleUserSpeech(transcript)
      } else {
        // Store interim result for display
        currentTranscriptRef.current = transcript
      }
    }

    recognition.onerror = (event: any) => {
      const code = event.error as string
      // no-speech / aborted: normal. network: browser cannot reach Google STT (offline, VPN, HTTP).
      if (code === 'no-speech' || code === 'aborted' || code === 'network') {
        return
      }
      console.warn('Speech recognition error:', code)
    }

    recognition.onend = () => {
      // If still in LISTENING state and mic is active, restart
      if (playerState === 'LISTENING' && isMicActive) {
        try {
          recognition.start()
        } catch {
          // Already started
        }
      }
    }

    recognitionRef.current = recognition

    return () => {
      recognition.abort()
    }
  }, [language, playerState, isMicActive])

  // ═══════════════════════════════════════════════════════════════
  // LESSON GENERATION (GENERATING STATE)
  // ═══════════════════════════════════════════════════════════════
  
  const fetchLesson = async () => {
    setError(null)

    try {
      const mistakesToReview = mistakes
        .filter(m => m.language === language && m.mastery < 100)
        .slice(0, 3)
        .map(m => ({ phrase: m.phrase, correction: m.correction, id: m.id }))

      const response = await fetch('/api/session/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          day: currentDay,
          language,
          userGoal: user?.goal || '',
          gender: user?.gender || 'male',
          ageRange: user?.ageRange || 'mid',
          purpose: user?.purpose || 'relocation',
          mistakesToReview,
          apiKey: user?.apiKeys?.gemini || null,
        }),
      })

      if (!response.ok) {
        throw new Error('Failed to generate lesson')
      }

      const data: GeneratedLesson = await response.json()
      setLesson(data)
      setCurrentSegmentIndex(0)
    } catch (err) {
      console.error('Lesson fetch error:', err)
      setError('Failed to load lesson.')
      transitionTo('IDLE')
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // AUDIO PLAYBACK (TUTOR_SPEAKING STATE)
  // ═══════════════════════════════════════════════════════════════
  
  const prefetchNextAudio = async (nextIndex: number) => {
    if (!lesson || prefetchingRef.current) return
    const nextSegment = lesson.segments[nextIndex]
    if (!nextSegment) return

    prefetchingRef.current = true
    try {
      const response = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: nextSegment.text,
          language,
          voiceType: nextSegment.voiceType,
          rate: lesson?.speakingRate ?? lesson?.theme.audioComplexity ?? 'natural',
        }),
      })

      if (response.ok) {
        const audioBlob = await response.blob()
        if (audioBlob.size > 0) {
          if (prefetchedAudioRef.current) {
            URL.revokeObjectURL(prefetchedAudioRef.current)
          }
          prefetchedAudioRef.current = URL.createObjectURL(audioBlob)
        }
      }
    } catch {
      // Prefetch failed silently
    } finally {
      prefetchingRef.current = false
    }
  }

  const playSegment = async (segment: LessonSegment) => {
    // Add tutor text to transcript
    addTranscriptEntry({ role: 'ai', text: segment.text })
    onTranscriptUpdate?.(segment.text, 'ai')

    // Pre-fetch next segment's audio
    prefetchNextAudio(currentSegmentIndex + 1)

    try {
      let audioUrl: string | null = null
      
      if (prefetchedAudioRef.current) {
        audioUrl = prefetchedAudioRef.current
        prefetchedAudioRef.current = null
      } else {
        const response = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: segment.text,
            language,
            voiceType: segment.voiceType,
            rate: lesson?.speakingRate ?? lesson?.theme.audioComplexity ?? 'natural',
          }),
        })

        if (response.ok) {
          const audioBlob = await response.blob()
          if (audioBlob.size > 0) {
            audioUrl = URL.createObjectURL(audioBlob)
          }
        }
      }

      if (audioUrl) {
        await playAudio(audioUrl)
        URL.revokeObjectURL(audioUrl)
      } else {
        await speakWithWebSpeech(segment.text)
      }
    } catch {
      await speakWithWebSpeech(segment.text)
    }

    // TUTOR_SPEAKING → LISTENING or → next TUTOR_SPEAKING
    if (segment.waitForResponse) {
      transitionTo('LISTENING')
      startSilenceTimer(segment)
    } else {
      setTimeout(() => moveToNextSegment(), 500)
    }
  }

  const playAudio = (url: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!audioRef.current) {
        audioRef.current = new Audio()
      }
      audioRef.current.src = url
      audioRef.current.onended = () => resolve()
      audioRef.current.onerror = () => reject(new Error('Audio playback failed'))
      audioRef.current.play().catch(reject)
    })
  }

  const speakWithWebSpeech = (text: string): Promise<void> => {
    return new Promise((resolve) => {
      if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text)
        
        const langMap: Record<Language, string> = {
          french: 'fr-FR',
          'portuguese-br': 'pt-BR',
          'portuguese-pt': 'pt-PT',
        }
        utterance.lang = langMap[language]
        utterance.rate = lesson?.speakingRate
          ? lesson.speakingRate
          : lesson?.theme.audioComplexity === 'slow'
            ? 0.8
            : lesson?.theme.audioComplexity === 'fast'
              ? 1.2
              : 1
        
        utterance.onend = () => resolve()
        utterance.onerror = () => resolve()
        
        speechSynthesis.speak(utterance)
      } else {
        setTimeout(resolve, 2000)
      }
    })
  }

  // ═══════════════════════════════════════════════════════════════
  // SPEECH RECOGNITION (LISTENING STATE)
  // ═══════════════════════════════════════════════════════════════
  
  const startListening = () => {
    if (!recognitionRef.current) return

    try {
      recognitionRef.current.start()
    } catch {
      // Already started
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Already stopped
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // RESPONSE EVALUATION (EVALUATING STATE)
  // ═══════════════════════════════════════════════════════════════
  
  const handleUserSpeech = (transcript: string) => {
    clearSilenceTimer()
    stopListening()
    
    const normalizedTranscript = transcript.toLowerCase().trim()
    
    // Check for voice commands (hands-free skip)
    const isSkipCommand = SKIP_COMMANDS.some(cmd => 
      normalizedTranscript.includes(cmd) || 
      normalizedTranscript === cmd
    )
    
    if (isSkipCommand) {
      moveToNextSegment()
      return
    }
    
    // Transition to EVALUATING
    transitionTo('EVALUATING')
    
    // Add user speech to transcript
    addTranscriptEntry({ role: 'user', text: transcript })
    onTranscriptUpdate?.(transcript, 'user')

    const segment = lesson?.segments[currentSegmentIndex]
    if (!segment) {
      moveToNextSegment()
      return
    }

    // Evaluate if call-and-response
    if (segment.expectedResponse && segment.isCallAndResponse) {
      const { isCorrect, similarity } = evaluateResponse(transcript, segment.expectedResponse)
      
      if (!isCorrect) {
        // Log mistake silently (no "Wrong!" feedback)
        addMistake({
          phrase: transcript,
          correction: segment.expectedResponse,
          explanation: `A more natural way to say this is "${segment.expectedResponse}"`,
          category: similarity > 0.5 ? 'pronunciation' : 'vocabulary',
          language,
        })
      }
    }

    // EVALUATING → TUTOR_SPEAKING (next segment)
    moveToNextSegment()
  }

  const evaluateResponse = (userSaid: string, expected: string): { isCorrect: boolean; similarity: number } => {
    const normalize = (s: string) => 
      s.toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Remove accents for comparison
        .replace(/[.,!?']/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    
    const userNorm = normalize(userSaid)
    const expectedNorm = normalize(expected)
    
    if (userNorm === expectedNorm) return { isCorrect: true, similarity: 1 }
    
    // Word-level similarity
    const userWords = userNorm.split(' ')
    const expectedWords = expectedNorm.split(' ')
    const matches = userWords.filter(w => expectedWords.includes(w)).length
    const similarity = matches / Math.max(userWords.length, expectedWords.length)
    
    return { isCorrect: similarity >= 0.7, similarity }
  }

  // ═══════════════════════════════════════════════════════════════
  // SEGMENT NAVIGATION
  // ═══════════════════════════════════════════════════════════════
  
  const moveToNextSegment = useCallback(() => {
    if (!lesson) return
    
    const nextIndex = currentSegmentIndex + 1
    if (nextIndex < lesson.segments.length) {
      setCurrentSegmentIndex(nextIndex)
      transitionTo('TUTOR_SPEAKING')
    } else {
      // Lesson complete
      onSegmentChange?.(null)
      transitionTo('IDLE')
    }
  }, [currentSegmentIndex, lesson, onSegmentChange, transitionTo])

  // ═══════════════════════════════════════════════════════════════
  // SILENCE HANDLING
  // ═══════════════════════════════════════════════════════════════
  
  const startSilenceTimer = (segment: LessonSegment) => {
    clearSilenceTimer()
    
    // After 10 seconds of silence, gently prompt
    silenceTimeoutRef.current = setTimeout(async () => {
      if (segment.expectedResponse) {
        const prompt = getGentlePrompt(language, segment.expectedResponse)
        await speakWithWebSpeech(prompt)
        
        // Restart silence timer after prompt
        silenceTimeoutRef.current = setTimeout(() => {
          // After another 10 seconds, move on
          moveToNextSegment()
        }, 10000)
      }
    }, 10000)
  }

  const clearSilenceTimer = () => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current)
      silenceTimeoutRef.current = null
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // CLEANUP
  // ═══════════════════════════════════════════════════════════════
  
  useEffect(() => {
    return () => {
      clearSilenceTimer()
      if (audioRef.current) {
        audioRef.current.pause()
      }
      if (prefetchedAudioRef.current) {
        URL.revokeObjectURL(prefetchedAudioRef.current)
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort()
      }
    }
  }, [])

  // ═══════════════════════════════════════════════════════════════
  // RENDER (Screen reader accessible status)
  // ═══════════════════════════════════════════════════════════════
  
  return (
    <div className="sr-only" aria-live="polite" role="status">
      {playerState === 'GENERATING' && <span>Loading lesson...</span>}
      {playerState === 'TUTOR_SPEAKING' && <span>Tutor is speaking...</span>}
      {playerState === 'LISTENING' && <span>Listening for your response...</span>}
      {playerState === 'EVALUATING' && <span>Processing...</span>}
      {error && <span role="alert">{error}</span>}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

function getGentlePrompt(language: Language, expectedWord: string): string {
  const prompts: Record<Language, string> = {
    french: `Essayez de dire "${expectedWord}"...`,
    'portuguese-br': `Tenta falar "${expectedWord}"...`,
    'portuguese-pt': `Tente dizer "${expectedWord}"...`,
  }
  return prompts[language]
}

// Type declarations for Web Speech API
declare global {
  interface Window {
    SpeechRecognition: BrowserSpeechRecognition
    webkitSpeechRecognition: BrowserSpeechRecognition
  }
}
