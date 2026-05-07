import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthCookieName, verifySessionToken } from '@/lib/server-auth'
import { decryptValue, encryptValue } from '@/lib/vault-crypto'

const getAuthedUserId = async (request: NextRequest): Promise<string | null> => {
  const token = request.cookies.get(getAuthCookieName())?.value
  if (!token) return null
  return await verifySessionToken(token)
}

export async function GET(request: NextRequest) {
  try {
    const userId = await getAuthedUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vault: true, progress: true },
    })

    if (!user) {
      return NextResponse.json({ user: null })
    }

    return NextResponse.json({
      user: {
        id: user.id,
        language: user.language,
        gender: user.gender as 'male' | 'female',
        ageRange: user.ageRange as 'youth' | 'mid' | 'elderly',
        purpose: user.purpose as 'relocation' | 'holiday' | 'business',
        goal: user.goal,
        apiKeys: {
          gemini: typeof user.vault?.encryptedKeys === 'object' && user.vault?.encryptedKeys && 'gemini' in user.vault.encryptedKeys ? decryptValue(String(user.vault.encryptedKeys.gemini ?? '')) : '',
          openai: typeof user.vault?.encryptedKeys === 'object' && user.vault?.encryptedKeys && 'openai' in user.vault.encryptedKeys ? decryptValue(String(user.vault.encryptedKeys.openai ?? '')) : '',
          anthropic: typeof user.vault?.encryptedKeys === 'object' && user.vault?.encryptedKeys && 'anthropic' in user.vault.encryptedKeys ? decryptValue(String(user.vault.encryptedKeys.anthropic ?? '')) : '',
        },
        isAuthenticated: user.isAuthenticated,
        onboardingComplete: user.onboardingComplete,
      },
    })
  } catch (error) {
    console.error('Profile read error:', error)
    return NextResponse.json({ error: 'Failed to read profile' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await getAuthedUserId(request)
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const language = body.language ?? null
    const gender = body.gender ?? 'male'
    const ageRange = body.ageRange ?? 'mid'
    const purpose = body.purpose ?? 'relocation'
    const goal = body.goal ?? ''
    const onboardingComplete = Boolean(body.onboardingComplete)

    await prisma.user.upsert({
      where: { id: userId },
      update: {
        language,
        gender,
        ageRange,
        purpose,
        goal,
        isAuthenticated: true,
        onboardingComplete,
      },
      create: {
        id: userId,
        language,
        gender,
        ageRange,
        purpose,
        goal,
        isAuthenticated: true,
        onboardingComplete,
      },
    })

    await prisma.vault.upsert({
      where: { userId },
      update: {
        encryptedKeys: {
          gemini: encryptValue(body.apiKeys?.gemini ?? ''),
          openai: encryptValue(body.apiKeys?.openai ?? ''),
          anthropic: encryptValue(body.apiKeys?.anthropic ?? ''),
        },
      },
      create: {
        userId,
        encryptedKeys: {
          gemini: encryptValue(body.apiKeys?.gemini ?? ''),
          openai: encryptValue(body.apiKeys?.openai ?? ''),
          anthropic: encryptValue(body.apiKeys?.anthropic ?? ''),
        },
      },
    })

    await prisma.progress.upsert({
      where: { userId },
      update: {
        currentDay: typeof body.currentDay === 'number' ? body.currentDay : 1,
        streak: typeof body.streak === 'number' ? body.streak : 0,
      },
      create: {
        userId,
        currentDay: typeof body.currentDay === 'number' ? body.currentDay : 1,
        streak: typeof body.streak === 'number' ? body.streak : 0,
        completedScenarios: [],
      },
    })

    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error('Profile persistence error:', error)
    return NextResponse.json({ error: 'Failed to persist profile' }, { status: 500 })
  }
}
