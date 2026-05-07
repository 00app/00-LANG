import { SignJWT, jwtVerify } from 'jose'

const AUTH_COOKIE_NAME = 'zero_zero_session'

const getAuthSecret = () => {
  const secret = process.env.AUTH_SECRET
  if (!secret) {
    throw new Error('AUTH_SECRET is not configured')
  }
  return new TextEncoder().encode(secret)
}

export const getAuthCookieName = () => AUTH_COOKIE_NAME

export async function createSessionToken(userId: string): Promise<string> {
  const key = getAuthSecret()
  return await new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key)
}

export async function verifySessionToken(token: string): Promise<string | null> {
  try {
    const key = getAuthSecret()
    const { payload } = await jwtVerify(token, key)
    if (!payload.sub || typeof payload.sub !== 'string') {
      return null
    }
    return payload.sub
  } catch {
    return null
  }
}
