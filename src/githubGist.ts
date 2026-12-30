import {
  DEFAULT_MONTHLY_CAP,
  GIST_FILENAME,
  isPlannerItem,
  isPlannerState,
  type PlannerState,
  type SyncConfig,
} from './planner'

interface GistResponse {
  id: string
  files?: Record<
    string,
    { content: string; truncated?: boolean; raw_url?: string }
  >
}

interface GistFile {
  content: string
  truncated?: boolean
  raw_url?: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseGistResponse(value: unknown): GistResponse {
  if (!isRecord(value) || typeof value.id !== 'string') {
    throw new Error('GitHub ha restituito una risposta Gist non valida.')
  }

  const files: Record<string, GistFile> = {}
  if (isRecord(value.files)) {
    for (const [name, file] of Object.entries(value.files)) {
      if (!isRecord(file) || typeof file.content !== 'string') continue
      files[name] = {
        content: file.content,
        ...(typeof file.truncated === 'boolean'
          ? { truncated: file.truncated }
          : {}),
        ...(typeof file.raw_url === 'string' ? { raw_url: file.raw_url } : {}),
      }
    }
  }
  return { id: value.id, files }
}

function headers(config: SyncConfig, extra?: HeadersInit): Headers {
  const result = new Headers(extra)
  result.set('Authorization', `token ${config.token}`)
  result.set('Accept', 'application/vnd.github+json')
  return result
}

async function describeFailedResponse(response: Response): Promise<string> {
  let body = ''
  try {
    body = await response.text()
  } catch {
    // The HTTP status remains useful even if the response body is unreadable.
  }

  try {
    const parsed: unknown = JSON.parse(body)
    if (isRecord(parsed) && typeof parsed.message === 'string') {
      body = parsed.message
    }
  } catch {
    // GitHub may return a plain-text or empty response body.
  }

  return `HTTP ${response.status} — ${
    body ? body.slice(0, 160) : response.statusText
  }`
}

async function checkedResponse(response: Response): Promise<Response> {
  if (!response.ok) {
    throw new Error(await describeFailedResponse(response))
  }
  return response
}

function networkErrorMessage(error: unknown): string {
  if (error instanceof TypeError && error.message === 'Failed to fetch') {
    return 'richiesta di rete bloccata (probabile restrizione dell’iframe di Notion, prova ad aprire il file HTML direttamente nel browser).'
  }
  return error instanceof Error ? error.message : String(error)
}

export async function pullGist(config: SyncConfig): Promise<PlannerState | null> {
  const response = await checkedResponse(
    await fetch(`https://api.github.com/gists/${config.gistId}`, {
      headers: headers(config),
    }),
  )
  const gist = parseGistResponse(await response.json())
  const file = gist.files?.[GIST_FILENAME]
  if (!file) return null

  let content = file.content
  if (file.truncated && file.raw_url) {
    const rawResponse = await checkedResponse(
      await fetch(file.raw_url, { headers: headers(config) }),
    )
    content = await rawResponse.text()
  }

  const parsed: unknown = JSON.parse(content)
  if (!isRecord(parsed) || !Array.isArray(parsed.items)) {
    throw new Error('Il Gist non contiene dati validi del planner.')
  }

  const cap =
    typeof parsed.cap === 'number' &&
    Number.isFinite(parsed.cap) &&
    parsed.cap !== 0
      ? parsed.cap
      : DEFAULT_MONTHLY_CAP
  const candidate = { cap, items: parsed.items }
  if (!isPlannerState(candidate)) {
    const invalidItemIndex = parsed.items.findIndex((item) => !isPlannerItem(item))
    throw new Error(
      invalidItemIndex >= 0
        ? `L’elemento ${invalidItemIndex + 1} nel Gist non ha un formato valido.`
        : 'Il Gist non contiene dati validi del planner.',
    )
  }

  return candidate
}

export interface PushGistResult {
  config: SyncConfig
  created: boolean
}

export async function pushGist(
  config: SyncConfig,
  state: PlannerState,
): Promise<PushGistResult> {
  const creating = !config.gistId
  const response = await checkedResponse(
    await fetch(
      creating
        ? 'https://api.github.com/gists'
        : `https://api.github.com/gists/${config.gistId}`,
      {
        method: creating ? 'POST' : 'PATCH',
        headers: headers(config, { 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          ...(creating
            ? {
                description: 'Acquisti Planner - dati sincronizzati',
                public: false,
              }
            : {}),
          files: {
            [GIST_FILENAME]: { content: JSON.stringify(state) },
          },
        }),
      },
    ),
  )

  if (!creating) return { config, created: false }

  const gist = parseGistResponse(await response.json())
  if (!gist.id) {
    throw new Error('GitHub non ha restituito l’ID del Gist creato.')
  }

  return {
    config: { ...config, gistId: gist.id },
    created: true,
  }
}

export { networkErrorMessage }
