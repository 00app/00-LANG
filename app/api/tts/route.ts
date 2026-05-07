import { NextRequest, NextResponse } from 'next/server'

type Language = 'french' | 'portuguese-br' | 'portuguese-pt'
type VoiceType = 'tutor' | 'character'
type AudioComplexity = 'slow' | 'moderate' | 'natural' | 'fast'

/** Ordered fallbacks: Neural2 (current), then legacy WaveNet, then Standard (widely enabled). */
const VOICE_FALLBACKS: Record<
  Language,
  { tutor: string[]; character: string[]; languageCode: string }
> = {
  french: {
    languageCode: 'fr-FR',
    tutor: ['fr-FR-Neural2-A', 'fr-FR-Wavenet-C', 'fr-FR-Standard-A'],
    character: ['fr-FR-Neural2-B', 'fr-FR-Wavenet-B', 'fr-FR-Standard-B'],
  },
  'portuguese-br': {
    languageCode: 'pt-BR',
    tutor: ['pt-BR-Neural2-A', 'pt-BR-Wavenet-A', 'pt-BR-Standard-A'],
    character: ['pt-BR-Neural2-B', 'pt-BR-Wavenet-B', 'pt-BR-Standard-B'],
  },
  'portuguese-pt': {
    languageCode: 'pt-PT',
    tutor: ['pt-PT-Neural2-A', 'pt-PT-Wavenet-A', 'pt-PT-Standard-A'],
    character: ['pt-PT-Neural2-B', 'pt-PT-Wavenet-B', 'pt-PT-Standard-B'],
  },
}

const SPEAKING_RATES: Record<AudioComplexity, number> = {
  slow: 0.8,
  moderate: 0.95,
  natural: 1.0,
  fast: 1.15,
}

const MIN_RATE = 0.25
const MAX_RATE = 4.0

function getTtsApiKey(): string | undefined {
  return (
    process.env.GOOGLE_API_KEY ||
    process.env.GOOGLE_CLOUD_API_KEY ||
    process.env.TEXT_TO_SPEECH_API_KEY
  )
}

function resolveSpeakingRate(rate: unknown): number {
  const base =
    typeof rate === 'number' && !Number.isNaN(rate)
      ? rate
      : SPEAKING_RATES[rate as AudioComplexity] ?? 1.0
  return Math.min(MAX_RATE, Math.max(MIN_RATE, base))
}

async function synthesizeOnce(params: {
  apiKey: string
  text: string
  languageCode: string
  voiceName: string
  speakingRate: number
}): Promise<Buffer | null> {
  const { apiKey, text, languageCode, voiceName, speakingRate } = params

  const ttsResponse = await fetch(
    `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text },
        voice: {
          languageCode,
          name: voiceName,
        },
        audioConfig: {
          audioEncoding: 'MP3',
          speakingRate,
          pitch: 0,
        },
      }),
    }
  )

  if (!ttsResponse.ok) {
    const errText = await ttsResponse.text().catch(() => '')
    console.error(
      `[TTS] synthesize failed voice=${voiceName} status=${ttsResponse.status}`,
      errText.slice(0, 500)
    )
    return null
  }

  const data = (await ttsResponse.json()) as { audioContent?: string }
  if (!data.audioContent) {
    return null
  }

  return Buffer.from(data.audioContent, 'base64')
}

export async function POST(request: NextRequest) {
  try {
    const { text, language, voiceType = 'tutor', rate = 'natural' } = await request.json()

    if (!text || typeof text !== 'string' || !language) {
      return NextResponse.json(
        { error: 'Missing required fields: text, language' },
        { status: 400 }
      )
    }

    const lang = language as Language
    const voiceConfig = VOICE_FALLBACKS[lang]
    if (!voiceConfig) {
      return NextResponse.json({ error: `Unsupported language: ${language}` }, { status: 400 })
    }

    const apiKey = getTtsApiKey()
    if (!apiKey) {
      console.warn(
        '[TTS] No API key: set GOOGLE_API_KEY (Cloud Text-to-Speech API enabled) or GOOGLE_CLOUD_API_KEY or TEXT_TO_SPEECH_API_KEY'
      )
      return new NextResponse(null, {
        status: 503,
        headers: {
          'Content-Type': 'application/json',
          'X-TTS-Status': 'missing-api-key',
        },
      })
    }

    const speakingRate = resolveSpeakingRate(rate)
    const voices =
      voiceType === 'character' ? voiceConfig.character : voiceConfig.tutor

    let audioBuffer: Buffer | null = null
    for (const voiceName of voices) {
      audioBuffer = await synthesizeOnce({
        apiKey,
        text: text.slice(0, 4500),
        languageCode: voiceConfig.languageCode,
        voiceName,
        speakingRate,
      })
      if (audioBuffer && audioBuffer.length > 0) break
    }

    if (!audioBuffer || audioBuffer.length === 0) {
      return new NextResponse(null, {
        status: 502,
        headers: {
          'Content-Type': 'application/json',
          'X-TTS-Status': 'synthesis-failed',
        },
      })
    }

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Cache-Control': 'public, max-age=86400',
      },
    })
  } catch (e) {
    console.error('[TTS] route error:', e)
    return new NextResponse(null, {
      status: 500,
      headers: { 'X-TTS-Status': 'server-error' },
    })
  }
}
