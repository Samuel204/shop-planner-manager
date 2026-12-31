import { isPlannerState, type PlannerState } from './planner'

export class SyncApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'SyncApiError'
    this.status = status
  }
}

const TOKEN_KEY = 'planner_session'
let memoryToken: string | null = null

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? memoryToken
  } catch {
    return memoryToken
  }
}

function saveToken(token: string) {
  memoryToken = token
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // Storage non disponibile: il token resta solo in memoria.
  }
}

function clearToken() {
  memoryToken = null
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Nessuna azione necessaria.
  }
}

async function request(method: 'GET' | 'POST' | 'PUT', body?: unknown) {
  const token = readToken()
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch('/api/gist', {
    method,
    cache: 'no-store',
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })

  if (!response.ok) {
    if (response.status === 401 && method !== 'POST') clearToken()
    const data: { error?: unknown } | null = await response.json().catch(() => null)
    const fallback = response.status === 404
        ? 'La sincronizzazione non è disponibile su questo indirizzo. Apri il planner all’indirizzo fornito da chi lo gestisce. Se lo gestisci tu, verifica che il server esponga /api/gist sullo stesso dominio.'
        : `Errore HTTP ${response.status}`
    const message = typeof data?.error === 'string' ? data.error : fallback
    throw new SyncApiError(response.status, message)
  }

  return response
}

export async function loginGist(code: string): Promise<void> {
  const response = await request('POST', { code })
  const data: { token?: unknown } | null = await response.json().catch(() => null)
  if (typeof data?.token !== 'string') {
    throw new Error('Risposta di accesso non valida.')
  }
  saveToken(data.token)
}

export async function pullGist(): Promise<PlannerState> {
  const response = await request('GET')
  const state: unknown = await response.json()

  if (!isPlannerState(state)) {
    throw new Error('Risposta del planner non valida.')
  }

  return state
}

export async function pushGist(state: PlannerState): Promise<void> {
  await request('PUT', state)
}

export function logoutGist(): void {
  clearToken()
}