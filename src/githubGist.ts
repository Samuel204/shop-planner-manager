import { isPlannerState, type PlannerState } from './planner'

export class SyncApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'SyncApiError'
    this.status = status
  }
}

async function request(method: 'GET' | 'POST' | 'PUT', body?: unknown) {
  const response = await fetch('/api/gist', {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    ...(body === undefined
        ? {}
        : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  })

  if (!response.ok) {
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
  await request('POST', { code })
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