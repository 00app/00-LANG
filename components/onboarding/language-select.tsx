'use client'

import { Check } from 'lucide-react'
import type { Language } from '@/lib/auth-store'

interface LanguageOption {
  id: Language
  label: string
  flag: string
}

const languages: LanguageOption[] = [
  { id: 'french', label: 'French', flag: 'FR' },
  { id: 'portuguese-br', label: 'Portuguese (Brazil)', flag: 'BR' },
  { id: 'portuguese-pt', label: 'Portuguese (Portugal)', flag: 'PT' },
]

interface LanguageSelectProps {
  selected: Language
  onSelect: (language: Language) => void
  onContinue: () => void
}

export function LanguageSelect({ selected, onSelect, onContinue }: LanguageSelectProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 gap-12">
      <div className="text-center">
        <h1 className="text-3xl font-light tracking-wide text-white mb-2">
          SELECT LANGUAGE
        </h1>
        <p className="text-lg text-white/70 font-light">
          What do you want to learn?
        </p>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-sm">
        {languages.map((lang) => (
          <button
            key={lang.id}
            onClick={() => onSelect(lang.id)}
            className={`flex items-center justify-between w-full p-6 border-2 transition-all touch-manipulation ${
              selected === lang.id
                ? 'border-white bg-white text-black'
                : 'border-white/30 bg-transparent text-white hover:border-white/60'
            }`}
          >
            <div className="flex items-center gap-4">
              <span className="text-sm font-mono tracking-wider opacity-60">
                {lang.flag}
              </span>
              <span className="text-xl font-light">{lang.label}</span>
            </div>
            {selected === lang.id && (
              <Check className="w-6 h-6" strokeWidth={2} />
            )}
          </button>
        ))}
      </div>

      <button
        onClick={onContinue}
        disabled={!selected}
        className={`px-12 py-5 text-xl font-light tracking-wider transition-all touch-manipulation ${
          selected
            ? 'bg-white text-black hover:bg-white/90'
            : 'bg-white/20 text-white/40 cursor-not-allowed'
        }`}
      >
        CONTINUE
      </button>
    </div>
  )
}
