import { useState } from 'react'

interface SyncModalProps {
  open: boolean
  busy: boolean
  statusText: string
  statusClass: string
  onClose: () => void
  onSync: (code?: string) => void
}

export default function SyncModal({
                                    open,
                                    busy,
                                    statusText,
                                    statusClass,
                                    onClose,
                                    onSync,
                                  }: SyncModalProps) {
  const [code, setCode] = useState('')

  if (!open) return null

  return (
      <>
        <div
            className="settings-modal-overlay open"
            onClick={onClose}
            aria-hidden="true"
        />
        <section
            className="settings-modal open"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sync-modal-title"
        >
          <div className="settings-modal-header">
            <h2 id="sync-modal-title" className="settings-modal-title">
              Sincronizzazione
            </h2>
            <button
                className="settings-modal-close"
                type="button"
                aria-label="Chiudi"
                onClick={onClose}
            >
              ×
            </button>
          </div>

          <form
              onSubmit={(event) => {
                event.preventDefault()
                if (busy) return
                const accessCode = code.trim()
                setCode('')
                onSync(accessCode || undefined)
              }}
          >
            <div className="settings-modal-body">
              <p className="sync-help">
                Inserisci il codice di accesso del planner, non il token GitHub.
                Se hai già effettuato l’accesso, lascia il campo vuoto.
                La ricarica dal cloud sostituisce la copia locale.
              </p>
              <div className="settings-field-group">
                <label className="settings-field-label" htmlFor="plannerAccessCode">
                  Codice di accesso
                </label>
                <input
                    id="plannerAccessCode"
                    className="sync-modal-input"
                    type="password"
                    autoComplete="current-password"
                    value={code}
                    disabled={busy}
                    onChange={(event) => setCode(event.target.value)}
                />
              </div>
              <p className={`sync-status-text ${statusClass}`.trim()} role="status">
                {statusText}
              </p>
            </div>

            <div className="settings-modal-footer">
              <button className="settings-modal-save" type="submit" disabled={busy}>
                {code.trim() ? 'Accedi e carica dal cloud' : 'Ricarica dal cloud'}
              </button>
            </div>
          </form>
        </section>
      </>
  )
}