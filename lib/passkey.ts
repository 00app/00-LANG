// WebAuthn/Passkey utilities for zero-friction authentication

function generateChallenge(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32))
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export interface PasskeyCredential {
  id: string
  rawId: string
  type: string
}

// Register a new passkey (Discoverable Credential / Resident Key)
export async function registerPasskey(): Promise<PasskeyCredential | null> {
  if (!window.PublicKeyCredential) {
    throw new Error('WebAuthn not supported')
  }

  const challenge = generateChallenge()
  
  const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
    challenge,
    rp: {
      name: '00 → FR/PT',
      id: window.location.hostname,
    },
    user: {
      id: crypto.getRandomValues(new Uint8Array(16)),
      name: `user-${Date.now()}`,
      displayName: 'Language Learner',
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 },   // ES256
      { type: 'public-key', alg: -257 }, // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'required',
      requireResidentKey: true,
      userVerification: 'required',
    },
    timeout: 60000,
    attestation: 'none',
  }

  try {
    const credential = await navigator.credentials.create({
      publicKey: publicKeyCredentialCreationOptions,
    }) as PublicKeyCredential | null

    if (!credential) return null

    return {
      id: credential.id,
      rawId: arrayBufferToBase64(credential.rawId),
      type: credential.type,
    }
  } catch (error) {
    console.error('Passkey registration failed:', error)
    throw error
  }
}

// Authenticate with existing passkey (Discoverable - no username needed)
export async function authenticateWithPasskey(): Promise<PasskeyCredential | null> {
  if (!window.PublicKeyCredential) {
    throw new Error('WebAuthn not supported')
  }

  const challenge = generateChallenge()

  const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
    challenge,
    rpId: window.location.hostname,
    userVerification: 'required',
    timeout: 60000,
    // Empty allowCredentials = discoverable credential flow
    allowCredentials: [],
  }

  try {
    const credential = await navigator.credentials.get({
      publicKey: publicKeyCredentialRequestOptions,
    }) as PublicKeyCredential | null

    if (!credential) return null

    return {
      id: credential.id,
      rawId: arrayBufferToBase64(credential.rawId),
      type: credential.type,
    }
  } catch (error) {
    console.error('Passkey authentication failed:', error)
    throw error
  }
}

// Check if passkeys are available
export async function isPasskeyAvailable(): Promise<boolean> {
  if (!window.PublicKeyCredential) return false
  
  try {
    const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
    return available
  } catch {
    return false
  }
}

// Check if user has stored credentials
export function getStoredCredentialId(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('zero-zero-credential-id')
}

export function setStoredCredentialId(id: string): void {
  localStorage.setItem('zero-zero-credential-id', id)
}

export function clearStoredCredentialId(): void {
  localStorage.removeItem('zero-zero-credential-id')
}

const ANONYMOUS_DEVICE_KEY = 'zero-zero-device-id'

/** Stable per-browser id when WebAuthn / passkeys are unavailable. */
export function getOrCreateAnonymousUserId(): string {
  if (typeof window === 'undefined') {
    return `ssr-${Date.now()}`
  }
  let id = localStorage.getItem(ANONYMOUS_DEVICE_KEY)
  if (!id) {
    id = `local-${crypto.randomUUID()}`
    localStorage.setItem(ANONYMOUS_DEVICE_KEY, id)
  }
  return id
}
