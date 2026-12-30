import { useState } from 'react'
import type { SyncConfig } from '../planner'

interface SyncModalProps {
  open: boolean
  config: SyncConfig
  statusText: string
  statusClass: string
  onClose: () => void
  onSave: (config: SyncConfig) => void
  onPull: () => void
}

export default function SyncModal({
  open,
  config,
  statusText,
  statusClass,
  onClose,
  onSave,
  onPull,
}: SyncModalProps) {
  const [draft, setDraft] = useState(config)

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
        aria-label="Sincronizzazione"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      >
        <div className="settings-modal-header">
          <div className="settings-modal-header-left">
            <div className="settings-modal-icon">
              <svg
                viewBox="0 0 24 24"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
              </svg>
            </div>
            <h2 className="settings-modal-title">Sincronizzazione</h2>
          </div>
          <button
            className="settings-modal-close"
            type="button"
            aria-label="Chiudi"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <div className="settings-modal-body">
          <p className="sync-help">
            Sincronizza tra dispositivi tramite un{' '}
            <a href="https://gist.github.com" target="_blank" rel="noopener">
              Gist privato di GitHub
            </a>
            . Crea un token con permesso "gist"{' '}
            <a
              href="https://github.com/settings/tokens/new?scopes=gist&description=Acquisti%20Planner"
              target="_blank"
              rel="noopener"
            >
              da questo link
            </a>{' '}
            (scope già preselezionato), copialo e incollalo qui sotto. Lascia
            vuoto "Gist ID" la prima volta: verrà creato in automatico un gist
            privato con i tuoi dati — copia poi l'ID mostrato per usarlo,
            insieme allo stesso token, sugli altri dispositivi.
          </p>
          <div className="settings-field-group">
            <label className="settings-field-label" htmlFor="syncToken">
              GitHub Token (scope gist)
            </label>
            <input
              id="syncToken"
              className="sync-modal-input"
              type="password"
              placeholder="ghp_..."
              autoComplete="off"
              value={draft.token}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  token: event.target.value,
                }))
              }
            />
          </div>
          <div className="settings-field-group">
            <label className="settings-field-label" htmlFor="syncGistId">
              Gist ID
            </label>
            <input
              id="syncGistId"
              className="sync-modal-input"
              type="text"
              placeholder="generato automaticamente al primo salvataggio"
              value={draft.gistId}
              onChange={(event) =>
                setDraft((current) => ({
                  ...current,
                  gistId: event.target.value,
                }))
              }
            />
          </div>
          <p className={`sync-status-text ${statusClass}`.trim()}>
            {statusText}
          </p>
        </div>
        <div className="settings-modal-footer">
          <button
            className="settings-modal-cancel"
            type="button"
            onClick={onPull}
          >
            Sincronizza ora ↓
          </button>
          <button
            className="settings-modal-save"
            type="button"
            onClick={() => onSave(draft)}
          >
            Salva e sincronizza
          </button>
        </div>
      </section>
    </>
  )
}
