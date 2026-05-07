'use client'

import { useState } from 'react'
import { Fingerprint } from 'lucide-react'

interface EnterButtonProps {
  onEnter: () => Promise<void>
  isLoading?: boolean
}

export function EnterButton({ onEnter, isLoading }: EnterButtonProps) {
  const [isPressed, setIsPressed] = useState(false)

  const handleClick = async () => {
    setIsPressed(true)
    try {
      await onEnter()
    } finally {
      setIsPressed(false)
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={isLoading}
      className="group relative flex flex-col items-center justify-center gap-6 min-w-[200px] min-h-[200px] p-12 transition-transform active:scale-95 touch-manipulation"
      aria-label="Enter with biometric authentication"
    >
      {/* Outer ring */}
      <div 
        className={`absolute inset-0 border-2 border-white transition-all duration-300 ${
          isPressed || isLoading ? 'scale-110 opacity-50' : 'scale-100 opacity-100'
        }`}
        style={{ borderRadius: '50%' }}
      />
      
      {/* Inner content */}
      <Fingerprint 
        className={`w-16 h-16 text-white transition-opacity ${
          isLoading ? 'animate-pulse' : ''
        }`}
        strokeWidth={1}
      />
      
      <span className="text-white text-2xl font-light tracking-[0.3em] uppercase">
        {isLoading ? 'VERIFYING' : 'ENTER'}
      </span>
    </button>
  )
}
