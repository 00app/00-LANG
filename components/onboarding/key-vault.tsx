'use client'

import { useState } from 'react'
import { Eye, EyeOff, Key, Lock } from 'lucide-react'
import type { ApiKeys } from '@/lib/auth-store'

interface KeyVaultProps {
  initialKeys?: ApiKeys
  onSubmit: (keys: ApiKeys) => void
  onBack: () => void
  isOnboarding?: boolean
}

interface KeyInputProps {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder: string
}

function KeyInput({ label, value, onChange, placeholder }: KeyInputProps) {
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-light tracking-wider text-white/70 uppercase">
        {label}
      </label>
      <div className="relative">
        <input
          type={isVisible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-5 pr-14 bg-transparent border-2 border-white/30 text-white text-lg font-mono placeholder:text-white/20 focus:border-white focus:outline-none touch-manipulation"
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-white/50 hover:text-white touch-manipulation p-2"
          aria-label={isVisible ? 'Hide key' : 'Show key'}
        >
          {isVisible ? (
            <EyeOff className="w-5 h-5" />
          ) : (
            <Eye className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  )
}

export function KeyVault({ initialKeys, onSubmit, onBack, isOnboarding = true }: KeyVaultProps) {
  const [keys, setKeys] = useState<ApiKeys>(
    initialKeys || {
      gemini: '',
      openai: '',
      anthropic: '',
    }
  )

  const handleSubmit = () => {
    onSubmit(keys)
  }

  const hasAtLeastOneKey = keys.gemini || keys.openai || keys.anthropic

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 gap-8">
      <div className="text-center flex flex-col items-center gap-4">
        <div className="w-16 h-16 border-2 border-white flex items-center justify-center">
          <Lock className="w-8 h-8 text-white" strokeWidth={1} />
        </div>
        <h1 className="text-3xl font-light tracking-wide text-white">
          KEY VAULT
        </h1>
        <p className="text-lg text-white/70 font-light max-w-sm">
          Your API keys are stored locally and never sent to our servers.
        </p>
      </div>

      <div className="w-full max-w-md flex flex-col gap-6">
        <KeyInput
          label="Google Gemini"
          value={keys.gemini}
          onChange={(value) => setKeys((prev) => ({ ...prev, gemini: value }))}
          placeholder="AIza..."
        />
        <KeyInput
          label="OpenAI"
          value={keys.openai}
          onChange={(value) => setKeys((prev) => ({ ...prev, openai: value }))}
          placeholder="sk-..."
        />
        <KeyInput
          label="Anthropic"
          value={keys.anthropic}
          onChange={(value) => setKeys((prev) => ({ ...prev, anthropic: value }))}
          placeholder="sk-ant-..."
        />
      </div>

      <p className="text-sm text-white/40 font-light text-center max-w-sm">
        Add at least one API key to power your AI language tutor.
      </p>

      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-8 py-5 text-lg font-light tracking-wider border-2 border-white/30 text-white/70 hover:border-white hover:text-white transition-all touch-manipulation"
        >
          BACK
        </button>
        <button
          onClick={handleSubmit}
          disabled={!hasAtLeastOneKey}
          className={`flex items-center gap-3 px-12 py-5 text-lg font-light tracking-wider transition-all touch-manipulation ${
            hasAtLeastOneKey
              ? 'bg-white text-black hover:bg-white/90'
              : 'bg-white/20 text-white/40 cursor-not-allowed'
          }`}
        >
          <Key className="w-5 h-5" strokeWidth={1.5} />
          {isOnboarding ? 'COMPLETE SETUP' : 'SAVE KEYS'}
        </button>
      </div>
    </div>
  )
}
