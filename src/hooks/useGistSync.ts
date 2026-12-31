import { useCallback, useEffect, useRef, useState } from 'react'
import {loginGist, logoutGist, pullGist, pushGist, SyncApiError} from '../githubGist'
import type { PlannerState } from '../planner'

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error'

export function useGistSync() {
  const [status, setStatus] = useState<SyncStatus>('idle')
  const [statusText, setStatusText] = useState('')
  const [configured, setConfigured] = useState(false)
  const canPush = useRef(false)
  const timer = useRef<number | null>(null)
  const pendingWrite = useRef(Promise.resolve())

  const reportError = useCallback((error: unknown) => {
    setStatus('error')
    setStatusText(error instanceof Error ? error.message : 'Sincronizzazione non riuscita.')
  }, [])

  const pull = useCallback(async (code?: string): Promise<PlannerState | null> => {
    setStatus('syncing')
    setStatusText('Caricamento dal cloud…')
    canPush.current = false

    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }

    try {
      await pendingWrite.current
      if (code) await loginGist(code)
      const state = await pullGist()
      canPush.current = true
      setConfigured(true)
      setStatus('synced')
      setStatusText('Sincronizzato correttamente.')
      return state
    } catch (error) {
      setConfigured(false)
      if (!code && error instanceof SyncApiError && error.status === 401) {
        setStatus('idle')
        setStatusText('Accedi per sincronizzare. I dati locali sono ancora disponibili.')
      } else {
        reportError(error)
      }
      return null
    }
  }, [reportError])

  const schedulePush = useCallback((state: PlannerState) => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    if (!canPush.current) return

    timer.current = window.setTimeout(() => {
      timer.current = null
      pendingWrite.current = pendingWrite.current.then(async () => {
        if (!canPush.current) return

        setStatus('syncing')
        setStatusText('Salvataggio nel cloud…')
        try {
          await pushGist(state)
          setStatus('synced')
          setStatusText('Sincronizzato correttamente.')
        } catch (error) {
          if (error instanceof SyncApiError && error.status === 401) {
            canPush.current = false
            setConfigured(false)
          }
          reportError(error)
        }
      })
    }, 900)
  }, [reportError])



  const logout = useCallback(async () => {
    canPush.current = false

    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }

    // Attende un eventuale salvataggio già in corso prima di rimuovere il token
    await pendingWrite.current
    logoutGist()

    setConfigured(false)
    setStatus('idle')
    setStatusText('Disconnesso. I dati locali sono stati rimossi: accedi per ricaricarli dal cloud.')
  }, [])

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
  }, [])

  return {
    configured,
    status,
    statusText,
    statusClass: status === 'error' ? 'err' : status === 'synced' ? 'ok' : '',
    pull,
    logout,
    schedulePush,
  }
}