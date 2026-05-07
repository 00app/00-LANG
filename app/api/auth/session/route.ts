import { NextRequest, NextResponse } from 'next/server'
import { createSessionToken, getAuthCookieName, verifySessionToken } from '@/lib/server-auth'

export async function POST(request: NextRequest) {
  try {
    const { credentialId } = await request.json()
    if (!credentialId || typeof credentialId !== 'string') {
      return NextResponse.json({ error: 'Missing credential id' }, { status: 400 })
    }

    const token = await createSessionToken(credentialId)
    const response = NextResponse.json({ ok: true, userId: credentialId })
    response.cookies.set(getAuthCookieName(), token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    })
    return response
  } catch (error) {
    console.error('Session creation error:', error)
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get(getAuthCookieName())?.value
  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  const userId = await verifySessionToken(token)
  if (!userId) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  return NextResponse.json({ authenticated: true, userId })
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true })
  response.cookies.set(getAuthCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
  return response
}
