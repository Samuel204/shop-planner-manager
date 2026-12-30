import { useCallback, useEffect, useRef, useState } from 'react'
import {
  loadSyncConfig,
  saveSyncConfig,
  type PlannerState,
  type SyncConfig,
} from '../planner'
import { networkErrorMessage, pullGist, pushGist } from '../githubGist'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

interface GistSync {
  config: SyncConfig
  status: SyncStatus
  statusText: string
  statusClass: string
  saveAndSync: (config: SyncConfig, state: PlannerState) => Promise<PlannerState | null>
  pull: () => Promise<PlannerState | null>
  schedulePush: (state: PlannerState) => void
}

export function useGistSync(): GistSync {
  const [config, setConfig] = useState<SyncConfig>(() => loadSyncConfig())
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [statusText, setStatusText] = useState('')
  const timer = useRef<number | null>(null)
  const configRef = useRef(config)

  const persistConfig = useCallback((next: SyncConfig) => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    configRef.current = next
    saveSyncConfig(next)
    setConfig(next)
  }, [])

  const pull = useCallback(async (): Promise<PlannerState | null> => {
    if (!config.token || !config.gistId) return null

    setStatus('syncing')
    setStatusText('Sincronizzazione in corso…')
    try {
      const cloudState = await pullGist(config)
      setStatus('synced')
      setStatusText('Sincronizzato correttamente.')
      return cloudState
    } catch (error) {
      setStatus('error')
      setStatusText(`Errore: ${networkErrorMessage(error)}`)
      return null
    }
  }, [config])

  const push = useCallback(
    async (state: PlannerState): Promise<void> => {
      const currentConfig = configRef.current
      if (!currentConfig.token) {
        setStatus('idle')
        return
      }

      setStatus('syncing')
      setStatusText('Sincronizzazione in corso…')
      try {
        const result = await pushGist(currentConfig, state)
        if (result.created) {
          persistConfig(result.config)
          setStatusText(
            `Gist creato. Copia questo ID (${result.config.gistId}) insieme al token sugli altri dispositivi.`,
          )
        } else {
          setStatusText('Sincronizzato correttamente.')
        }
        setStatus('synced')
      } catch (error) {
        setStatus('error')
        setStatusText(`Errore: ${networkErrorMessage(error)}`)
      }
    },
    [persistConfig],
  )

  const schedulePush = useCallback(
    (state: PlannerState) => {
      if (timer.current !== null) window.clearTimeout(timer.current)
      if (!configRef.current.token) {
        timer.current = null
        return
      }
      timer.current = window.setTimeout(() => {
        timer.current = null
        void push(state)
      }, 900)
    },
    [push],
  )

  const saveAndSync = useCallback(
    async (
      nextConfig: SyncConfig,
      state: PlannerState,
    ): Promise<PlannerState | null> => {
      const normalized = {
        token: nextConfig.token.trim(),
        gistId: nextConfig.gistId.trim(),
      }
      persistConfig(normalized)

      if (!normalized.token) {
        setStatus('idle')
        setStatusText('Nessun token inserito: i dati restano solo su questo dispositivo.')
        return null
      }

      if (normalized.gistId) {
        setStatus('syncing')
        setStatusText('Sincronizzazione in corso…')
        try {
          const cloudState = await pullGist(normalized)
          setStatus('synced')
          setStatusText('Sincronizzato correttamente.')
          return cloudState
        } catch (error) {
          setStatus('error')
          setStatusText(`Errore: ${networkErrorMessage(error)}`)
          return null
        }
      }

      setStatus('syncing')
      setStatusText('Sincronizzazione in corso…')
      try {
        const result = await pushGist(normalized, state)
        persistConfig(result.config)
        setStatus('synced')
        setStatusText(
          `Gist creato. Copia questo ID (${result.config.gistId}) insieme al token sugli altri dispositivi.`,
        )
      } catch (error) {
        setStatus('error')
        setStatusText(`Errore: ${networkErrorMessage(error)}`)
      }
      return null
    },
    [persistConfig],
  )

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current)
    },
    [],
  )

  return {
    config,
    status,
    statusText,
    statusClass:
      status === 'error' ? 'err' : status === 'synced' ? 'ok' : '',
    saveAndSync,
    pull,
    schedulePush,
  }
}
