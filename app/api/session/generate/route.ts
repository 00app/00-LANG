import { NextRequest, NextResponse } from 'next/server'
import { getDayTheme, type Language, type DayTheme } from '@/lib/curriculum'
import type { Gender, AgeRange, Purpose } from '@/lib/auth-store'
import { getAuthCookieName, verifySessionToken } from '@/lib/server-auth'
import { prisma } from '@/lib/prisma'
import { decryptValue } from '@/lib/vault-crypto'

export interface LessonSegment {
  id: string
  phase: 'REVIEW' | 'CORE' | 'PRACTICE'
  text: string                    // What the tutor says
  expectedResponse?: string       // What user should say (for practice)
  voiceType: 'tutor' | 'character'
  waitForResponse: boolean        // Should we pause for user input?
  isCallAndResponse: boolean      // True if user needs to repeat
}

export interface GeneratedLesson {
  day: number
  theme: DayTheme
  segments: LessonSegment[]
  totalDuration: number // estimated minutes
  speakingRate: number
}

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get(getAuthCookieName())?.value
    const userId = token ? await verifySessionToken(token) : null
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { 
      day, 
      language, 
      userGoal, 
      gender = 'male',
      ageRange = 'mid',
      purpose = 'relocation',
      mistakesToReview = [],
      apiKey
    } = await request.json()

    if (!day || !language) {
      return NextResponse.json(
        { error: 'Missing required fields: day, language' },
        { status: 400 }
      )
    }

    const theme = getDayTheme(day)
    if (!theme) {
      return NextResponse.json(
        { error: `Invalid day: ${day}. Must be 1-30.` },
        { status: 400 }
      )
    }

    // Generate lesson using AI or fallback to structured template
    let segments: LessonSegment[]
    
    const vault = await prisma.vault.findUnique({ where: { userId } })
    const persistedGeminiKey =
      typeof vault?.encryptedKeys === 'object' &&
      vault?.encryptedKeys &&
      'gemini' in vault.encryptedKeys
        ? decryptValue(String(vault.encryptedKeys.gemini ?? ''))
        : ''
    const resolvedApiKey =
      (typeof apiKey === 'string' && apiKey.trim() ? apiKey.trim() : '') ||
      persistedGeminiKey ||
      process.env.GEMINI_API_KEY ||
      ''

    if (resolvedApiKey) {
      segments = await generateWithAI(theme, language, userGoal, gender, ageRange, purpose, mistakesToReview, resolvedApiKey)
    } else {
      segments = generateStructuredLesson(theme, language, userGoal, mistakesToReview)
    }

    const lesson: GeneratedLesson = {
      day,
      theme,
      segments,
      totalDuration: 15,
      speakingRate: ageRange === 'elderly' ? 0.85 : 1.0,
    }

    return NextResponse.json(lesson)
  } catch (error) {
    console.error('Session Generate Error:', error)
    return NextResponse.json(
      { error: 'Failed to generate lesson' },
      { status: 500 }
    )
  }
}

// Generate lesson using Gemini AI
async function generateWithAI(
  theme: DayTheme,
  language: Language,
  userGoal: string,
  gender: Gender,
  ageRange: AgeRange,
  purpose: Purpose,
  mistakesToReview: Array<{ phrase: string; correction: string }>,
  apiKey: string
): Promise<LessonSegment[]> {
  const languageNames: Record<Language, string> = {
    french: 'French',
    'portuguese-br': 'Brazilian Portuguese',
    'portuguese-pt': 'European Portuguese',
  }

  const systemPrompt = `You are an expert language tutor creating a 15-minute audio lesson for someone learning ${languageNames[language]}.

The user's learning goal: "${userGoal || 'General conversation skills'}"
User is ${gender}, ${ageRange}, and is ${purpose} to the country.
Instruction: Adjust grammar to match ${gender}. Adjust vocabulary/slang to match ${ageRange}. Focus scenarios on ${purpose}.
Voice Instruction: If age is 'elderly', set TTS speakingRate to 0.85.

Today's lesson is Day ${theme.day}: "${theme.title}" - Focus: ${theme.theme}
Scenario: ${theme.scenario}
Key vocabulary: ${theme.keywords[language].join(', ')}
Audio complexity: ${theme.audioComplexity} pace

CRITICAL RULES:
1. NEVER say "Correct!" or "Wrong!" - instead naturally continue or gently rephrase
2. If correcting, say "In ${languageNames[language]}, we'd more likely say..."
3. Use call-and-response format suitable for someone driving
4. Structure as a phone conversation - natural, warm, not robotic
5. Generate EXACTLY 15 segments total

Generate a JSON array of EXACTLY 15 lesson segments following this structure:
- Segments 1-3 (REVIEW phase, 3 minutes): Review these past mistakes: ${JSON.stringify(mistakesToReview.slice(0, 3))}
- Segments 4-10 (CORE phase, 7 minutes): Teach the day's theme with new vocabulary  
- Segments 11-15 (PRACTICE phase, 5 minutes): Roleplay the scenario

Each segment must have this exact structure:
{
  "phase": "REVIEW" | "CORE" | "PRACTICE",
  "text": "What the tutor says in ${languageNames[language]}",
  "expectedResponse": "Optional: What the user should say back",
  "voiceType": "tutor" | "character",
  "waitForResponse": true/false,
  "isCallAndResponse": true/false
}

IMPORTANT: Return ONLY a valid JSON array with exactly 15 segments. No markdown, no explanation.`

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: systemPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4096,
        },
      }),
    })

    if (!response.ok) {
      console.error('Gemini API error:', await response.text())
      return generateStructuredLesson(theme, language, userGoal, mistakesToReview)
    }

    const data = await response.json()
    const content = data.candidates?.[0]?.content?.parts?.[0]?.text

    if (!content) {
      return generateStructuredLesson(theme, language, userGoal, mistakesToReview)
    }

    // Parse JSON from response (handle markdown code blocks)
    const jsonMatch = content.match(/\[[\s\S]*\]/)
    if (jsonMatch) {
      const segments = JSON.parse(jsonMatch[0])
      return segments.map((s: Omit<LessonSegment, 'id'>, i: number) => ({
        ...s,
        id: `segment-${i}`,
      }))
    }

    return generateStructuredLesson(theme, language, userGoal, mistakesToReview)
  } catch (error) {
    console.error('AI generation failed:', error)
    return generateStructuredLesson(theme, language, userGoal, mistakesToReview)
  }
}

// Fallback: Generate structured lesson without AI - EXACTLY 15 segments
function generateStructuredLesson(
  theme: DayTheme,
  language: Language,
  userGoal: string,
  mistakesToReview: Array<{ phrase: string; correction: string }>
): LessonSegment[] {
  const segments: LessonSegment[] = []
  const keywords = theme.keywords[language]
  const phrases = getLanguagePhrases(language)

  // ═══════════════════════════════════════════════════════════════
  // REVIEW PHASE: Segments 1-3 (3 minutes)
  // ═══════════════════════════════════════════════════════════════
  
  // Segment 1: Greeting
  segments.push({
    id: 'segment-1',
    phase: 'REVIEW',
    text: phrases.greeting,
    voiceType: 'tutor',
    waitForResponse: false,
    isCallAndResponse: false,
  })

  // Segment 2: Review intro or warmup
  if (mistakesToReview.length > 0) {
    segments.push({
      id: 'segment-2',
      phase: 'REVIEW',
      text: `${phrases.reviewIntro} ${phrases.rememberThis} "${mistakesToReview[0]?.correction || keywords[0]}"`,
      expectedResponse: mistakesToReview[0]?.correction || keywords[0],
      voiceType: 'tutor',
      waitForResponse: true,
      isCallAndResponse: true,
    })
  } else {
    segments.push({
      id: 'segment-2',
      phase: 'REVIEW',
      text: phrases.noMistakes,
      voiceType: 'tutor',
      waitForResponse: false,
      isCallAndResponse: false,
    })
  }

  // Segment 3: Second review item
  segments.push({
    id: 'segment-3',
    phase: 'REVIEW',
    text: `${phrases.rememberThis} "${mistakesToReview[1]?.correction || keywords[1] || keywords[0]}"`,
    expectedResponse: mistakesToReview[1]?.correction || keywords[1] || keywords[0],
    voiceType: 'tutor',
    waitForResponse: true,
    isCallAndResponse: true,
  })

  // ═══════════════════════════════════════════════════════════════
  // CORE PHASE: Segments 4-10 (7 minutes)
  // ═══════════════════════════════════════════════════════════════
  
  // Segment 4: Core intro
  segments.push({
    id: 'segment-4',
    phase: 'CORE',
    text: `${phrases.todayTopic} ${theme.title}. ${theme.scenario}.`,
    voiceType: 'tutor',
    waitForResponse: false,
    isCallAndResponse: false,
  })

  // Segments 5-9: Teach keywords with call-and-response
  for (let i = 0; i < 5; i++) {
    const keyword = keywords[i] || keywords[0]
    segments.push({
      id: `segment-${5 + i}`,
      phase: 'CORE',
      text: i % 2 === 0 
        ? `${phrases.repeat}: "${keyword}"`
        : getUsageExample(keyword, language, theme),
      expectedResponse: i % 2 === 0 ? keyword : undefined,
      voiceType: 'tutor',
      waitForResponse: i % 2 === 0,
      isCallAndResponse: i % 2 === 0,
    })
  }

  // Segment 10: Core summary
  segments.push({
    id: 'segment-10',
    phase: 'CORE',
    text: `${phrases.repeat}: "${keywords[2] || keywords[0]}"`,
    expectedResponse: keywords[2] || keywords[0],
    voiceType: 'tutor',
    waitForResponse: true,
    isCallAndResponse: true,
  })

  // ═══════════════════════════════════════════════════════════════
  // PRACTICE PHASE: Segments 11-15 (5 minutes)
  // ═══════════════════════════════════════════════════════════════
  
  // Segment 11: Practice intro
  segments.push({
    id: 'segment-11',
    phase: 'PRACTICE',
    text: `${phrases.practiceIntro} ${phrases.scenarioSetup} ${theme.scenario}.`,
    voiceType: 'tutor',
    waitForResponse: false,
    isCallAndResponse: false,
  })

  // Segments 12-14: Roleplay exchanges
  const roleplayPhrases = getRoleplayPhrases(language, theme)
  for (let i = 0; i < 3; i++) {
    const rp = roleplayPhrases[i] || roleplayPhrases[0]
    segments.push({
      id: `segment-${12 + i}`,
      phase: 'PRACTICE',
      text: rp.prompt,
      expectedResponse: rp.expected,
      voiceType: 'character',
      waitForResponse: true,
      isCallAndResponse: false,
    })
  }

  // Segment 15: Closing
  segments.push({
    id: 'segment-15',
    phase: 'PRACTICE',
    text: phrases.sessionEnd,
    voiceType: 'tutor',
    waitForResponse: false,
    isCallAndResponse: false,
  })

  return segments
}

// Language-specific UI phrases
function getLanguagePhrases(language: Language) {
  const phrases: Record<Language, Record<string, string>> = {
    french: {
      greeting: 'Bonjour ! Bienvenue à votre leçon d\'aujourd\'hui.',
      reviewIntro: 'Commençons par réviser quelques mots de la dernière fois.',
      rememberThis: 'Souvenez-vous, on dit',
      noMistakes: 'Excellent travail hier ! Pas d\'erreurs à revoir. Passons à la nouvelle leçon.',
      todayTopic: 'Aujourd\'hui, nous allons apprendre :',
      repeat: 'Répétez après moi',
      practiceIntro: 'Maintenant, pratiquons avec un dialogue réel.',
      scenarioSetup: 'Imaginez que vous êtes en France.',
      sessionEnd: 'Excellent travail aujourd\'hui ! À demain pour la prochaine leçon.',
    },
    'portuguese-br': {
      greeting: 'Oi! Bem-vindo à sua lição de hoje.',
      reviewIntro: 'Vamos começar revisando algumas palavras da última vez.',
      rememberThis: 'Lembra, a gente fala',
      noMistakes: 'Ótimo trabalho ontem! Nenhum erro pra revisar. Vamos pra lição nova.',
      todayTopic: 'Hoje, vamos aprender:',
      repeat: 'Repete comigo',
      practiceIntro: 'Agora, vamos praticar com um diálogo real.',
      scenarioSetup: 'Imagina que você tá no Brasil.',
      sessionEnd: 'Muito bom hoje! Até amanhã pra próxima lição.',
    },
    'portuguese-pt': {
      greeting: 'Olá! Bem-vindo à sua lição de hoje.',
      reviewIntro: 'Vamos começar por rever algumas palavras da última vez.',
      rememberThis: 'Lembre-se, diz-se',
      noMistakes: 'Excelente trabalho ontem! Nenhum erro para rever. Passemos à nova lição.',
      todayTopic: 'Hoje, vamos aprender:',
      repeat: 'Repita comigo',
      practiceIntro: 'Agora, vamos praticar com um diálogo real.',
      scenarioSetup: 'Imagine que está em Portugal.',
      sessionEnd: 'Excelente trabalho hoje! Até amanhã para a próxima lição.',
    },
  }
  return phrases[language]
}

// Get usage example for a keyword
function getUsageExample(keyword: string, language: Language, theme: DayTheme): string {
  // Simple contextual examples - in production, AI would generate these
  const examples: Record<Language, Record<string, string>> = {
    french: {
      default: `Par exemple : "Je voudrais ${keyword}, s'il vous plaît."`,
    },
    'portuguese-br': {
      default: `Por exemplo: "Eu quero ${keyword}, por favor."`,
    },
    'portuguese-pt': {
      default: `Por exemplo: "Queria ${keyword}, por favor."`,
    },
  }
  return examples[language].default
}

// Get roleplay phrases for practice
function getRoleplayPhrases(language: Language, theme: DayTheme): Array<{ prompt: string; expected: string }> {
  const keywords = theme.keywords[language]
  
  const roleplay: Record<Language, Array<{ prompt: string; expected: string }>> = {
    french: [
      { prompt: 'Bonjour ! Qu\'est-ce que vous désirez ?', expected: keywords[0] || 'Bonjour' },
      { prompt: 'Et avec ceci ?', expected: keywords[1] || 'C\'est tout' },
      { prompt: 'Très bien. Autre chose ?', expected: 'Non merci' },
    ],
    'portuguese-br': [
      { prompt: 'Oi! O que você gostaria?', expected: keywords[0] || 'Olá' },
      { prompt: 'Mais alguma coisa?', expected: keywords[1] || 'Só isso' },
      { prompt: 'Beleza. Algo mais?', expected: 'Não, obrigado' },
    ],
    'portuguese-pt': [
      { prompt: 'Olá! O que deseja?', expected: keywords[0] || 'Olá' },
      { prompt: 'E mais?', expected: keywords[1] || 'É só' },
      { prompt: 'Muito bem. Mais alguma coisa?', expected: 'Não, obrigado' },
    ],
  }
  
  return roleplay[language]
}
