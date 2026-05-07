'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { EnterButton } from '@/components/enter-button'
import { LanguageSelect } from '@/components/onboarding/language-select'
import { GoalInput } from '@/components/onboarding/goal-input'
import { KeyVault } from '@/components/onboarding/key-vault'
import {
  useAuthStore,
  initialUser,
  type Language,
  type ApiKeys,
  type Gender,
  type AgeRange,
  type Purpose,
} from '@/lib/auth-store'
import {
  registerPasskey,
  authenticateWithPasskey,
  isPasskeyAvailable,
  getStoredCredentialId,
  setStoredCredentialId,
  getOrCreateAnonymousUserId,
} from '@/lib/passkey'

type View = 'landing' | 'language' | 'identify' | 'lifeStage' | 'mission' | 'goal' | 'vault'

export default function Home() {
  const router = useRouter()
  const { user, setUser, updateUser } = useAuthStore()
  const [currentView, setCurrentView] = useState<View>('landing')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Check passkey support and existing auth on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const sessionRes = await fetch('/api/auth/session', { method: 'GET' })
        if (!sessionRes.ok) return

        const sessionData = await sessionRes.json()
        if (!sessionData?.authenticated || !sessionData?.userId) return

        const profileRes = await fetch('/api/profile', { method: 'GET' })
        if (profileRes.ok) {
          const profileData = await profileRes.json()
          if (profileData?.user) {
            setUser(profileData.user)
            if (profileData.user.onboardingComplete) {
              router.push('/dashboard')
            }
          }
        }
      } catch {
        // Keep user on landing if session check fails
      }
    }
    checkAuth()
  }, [user, router, setUser])

  const establishServerSession = async (credentialId: string): Promise<boolean> => {
    const res = await fetch('/api/auth/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credentialId }),
    })
    if (!res.ok) {
      throw new Error('Session failed')
    }

    const profileRes = await fetch('/api/profile', { method: 'GET' })
    if (profileRes.ok) {
      const data = await profileRes.json()
      if (data?.user) {
        setUser(data.user)
        return Boolean(data.user.onboardingComplete)
      }
    }

    setUser({
      ...initialUser,
      id: credentialId,
      isAuthenticated: true,
    })
    return false
  }

  const continueWithoutPasskey = async () => {
    const deviceId = getOrCreateAnonymousUserId()
    const onboarded = await establishServerSession(deviceId)
    if (onboarded) {
      router.push('/dashboard')
      return
    }
    setCurrentView('language')
  }

  const handleEnter = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const passkeyReady = await isPasskeyAvailable()

      if (!passkeyReady) {
        await continueWithoutPasskey()
        return
      }

      const existingCredential = getStoredCredentialId()

      if (existingCredential) {
        const credential = await authenticateWithPasskey()
        if (credential) {
          const onboarded = await establishServerSession(credential.id)
          if (onboarded) {
            router.push('/dashboard')
          } else {
            setCurrentView('language')
          }
          return
        }
        setError('Passkey sign-in was cancelled.')
        return
      }

      try {
        const credential = await registerPasskey()
        if (credential) {
          const onboarded = await establishServerSession(credential.id)
          setStoredCredentialId(credential.id)
          if (onboarded) {
            router.push('/dashboard')
          } else {
            setCurrentView('language')
          }
          return
        }
      } catch (registerErr) {
        console.warn('Passkey registration skipped:', registerErr)
      }

      await continueWithoutPasskey()
    } catch (err) {
      console.error('Enter flow error:', err)
      try {
        await continueWithoutPasskey()
      } catch {
        setError('Could not start. Check your connection and try again.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleLanguageSelect = (language: Language) => {
    updateUser({ language })
  }

  const handleLanguageContinue = () => {
    if (user?.language) {
      setCurrentView('identify')
    }
  }

  const handleGenderSelect = (gender: Gender) => {
    updateUser({ gender })
  }

  const handleGenderContinue = () => {
    setCurrentView('lifeStage')
  }

  const handleAgeRangeSelect = (ageRange: AgeRange) => {
    updateUser({ ageRange })
  }

  const handleAgeRangeContinue = () => {
    setCurrentView('mission')
  }

  const handlePurposeSelect = (purpose: Purpose) => {
    updateUser({
      purpose,
      ...(purpose === 'relocation' ? { goal: user?.goal?.trim() ? user.goal : 'Long-term integration.' } : {}),
    })
  }

  const handlePurposeContinue = () => {
    setCurrentView('goal')
  }

  const handleGoalSubmit = (goal: string) => {
    updateUser({ goal })
    setCurrentView('vault')
  }

  const handleGoalBack = () => {
    setCurrentView('mission')
  }

  const handleVaultSubmit = async (apiKeys: ApiKeys) => {
    const nextUser = user
      ? {
          ...user,
          apiKeys,
          onboardingComplete: true,
        }
      : null

    updateUser({ apiKeys, onboardingComplete: true })

    try {
      if (nextUser) {
        await fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(nextUser),
        })
      }
    } catch (profileError) {
      console.error('Failed to persist profile:', profileError)
    } finally {
      router.push('/dashboard')
    }
  }

  const handleVaultBack = () => {
    setCurrentView('goal')
  }

  const handleMissionBack = () => {
    setCurrentView('lifeStage')
  }

  // Landing view with ENTER button
  if (currentView === 'landing') {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen bg-black p-6">
        <div className="flex flex-col items-center gap-8">
          <h1 className="text-4xl font-light tracking-[0.2em] text-white">
            00 → FR/PT
          </h1>
          
          <EnterButton onEnter={handleEnter} isLoading={isLoading} />
          
          {error && (
            <p className="text-white/70 text-sm font-light text-center max-w-xs">
              {error}
            </p>
          )}
        </div>
      </main>
    )
  }

  // Language selection
  if (currentView === 'language') {
    return (
      <main className="min-h-screen bg-black">
        <LanguageSelect
          selected={user?.language || null}
          onSelect={handleLanguageSelect}
          onContinue={handleLanguageContinue}
        />
      </main>
    )
  }

  // Goal input
  if (currentView === 'goal') {
    return (
      <main className="min-h-screen bg-black">
        <GoalInput
          initialGoal={user?.goal || ''}
          onSubmit={handleGoalSubmit}
          onBack={handleGoalBack}
        />
      </main>
    )
  }

  if (currentView === 'identify') {
    return (
      <SelectionStep
        title="IDENTIFY"
        subtitle="Critical for grammar agreement"
        options={[
          { id: 'male', label: 'MALE' },
          { id: 'female', label: 'FEMALE' },
        ]}
        selected={user?.gender || null}
        onSelect={(value) => handleGenderSelect(value as Gender)}
        onContinue={handleGenderContinue}
        onBack={() => setCurrentView('language')}
      />
    )
  }

  if (currentView === 'lifeStage') {
    return (
      <SelectionStep
        title="LIFE STAGE"
        subtitle="Adjusts speech speed and tone"
        options={[
          { id: 'youth', label: 'YOUTH' },
          { id: 'mid', label: 'MID-LIFE' },
          { id: 'elderly', label: 'SENIOR' },
        ]}
        selected={user?.ageRange || null}
        onSelect={(value) => handleAgeRangeSelect(value as AgeRange)}
        onContinue={handleAgeRangeContinue}
        onBack={() => setCurrentView('identify')}
      />
    )
  }

  if (currentView === 'mission') {
    return (
      <SelectionStep
        title="THE MISSION"
        subtitle="Choose your primary context"
        options={[
          { id: 'relocation', label: 'RELOCATION' },
          { id: 'holiday', label: 'HOLIDAY' },
          { id: 'business', label: 'BUSINESS' },
        ]}
        selected={user?.purpose || null}
        onSelect={(value) => handlePurposeSelect(value as Purpose)}
        onContinue={handlePurposeContinue}
        onBack={handleMissionBack}
      />
    )
  }

  // Key vault
  if (currentView === 'vault') {
    return (
      <main className="min-h-screen bg-black">
        <KeyVault
          initialKeys={user?.apiKeys}
          onSubmit={handleVaultSubmit}
          onBack={handleVaultBack}
          isOnboarding={true}
        />
      </main>
    )
  }

  return null
}

interface SelectionStepProps {
  title: string
  subtitle: string
  options: Array<{ id: string; label: string }>
  selected: string | null
  onSelect: (value: string) => void
  onContinue: () => void
  onBack: () => void
}

function SelectionStep({
  title,
  subtitle,
  options,
  selected,
  onSelect,
  onContinue,
  onBack,
}: SelectionStepProps) {
  return (
    <main className="min-h-screen bg-black flex flex-col items-center justify-center p-6 gap-10">
      <div className="text-center">
        <h1 className="text-3xl font-light tracking-[0.2em] text-white mb-2">{title}</h1>
        <p className="text-lg font-light text-white/70">{subtitle}</p>
      </div>

      <div className="flex flex-col gap-4 w-full max-w-sm">
        {options.map((option) => (
          <button
            key={option.id}
            onClick={() => onSelect(option.id)}
            className={`w-full p-6 border-2 text-xl font-light tracking-[0.12em] transition-all ${
              selected === option.id
                ? 'bg-white text-black border-white'
                : 'bg-black text-white border-white hover:bg-white hover:text-black'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="flex gap-4">
        <button
          onClick={onBack}
          className="px-8 py-5 text-lg font-light tracking-wider border-2 border-white/30 text-white/70 hover:border-white hover:text-white transition-all"
        >
          BACK
        </button>
        <button
          onClick={onContinue}
          disabled={!selected}
          className={`px-12 py-5 text-lg font-light tracking-wider transition-all ${
            selected ? 'bg-white text-black hover:bg-white/90' : 'bg-white/20 text-white/40 cursor-not-allowed'
          }`}
        >
          CONTINUE
        </button>
      </div>
    </main>
  )
}
