import { useState } from 'react'
import { serviceUsage, type PlannerItem } from '../planner'

interface SettingsModalProps {
    open: boolean
    cap: number
    items: PlannerItem[]
    onClose: () => void
    onSave: (cap: number) => void
}

export default function SettingsModal({
  open,
  cap,
  items,
  onClose,
  onSave,
}: SettingsModalProps) {
  const [draftCap, setDraftCap] = useState(cap)
  const usage = serviceUsage(items)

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
        aria-label="Impostazioni limiti"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
        }}
      >
        <div className="settings-modal-header">
          <div className="settings-modal-header-left">
            <div className="settings-modal-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="1" />
                <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24" />
              </svg>
            </div>
            <h2 className="settings-modal-title">Impostazioni limiti</h2>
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
          <div className="settings-field-group">
            <label className="settings-field-label">Acquisti per mese</label>
            <div className="settings-field-help">
              Numero massimo di elementi che puoi aggiungere in ogni mese.
            </div>
            <div className="cap-control">
              <button
                className="cap-button"
                type="button"
                aria-label="Riduci"
                onClick={() => setDraftCap((value) => Math.max(1, value - 1))}
              >
                −
              </button>
              <div className="cap-display">{draftCap}</div>
              <button
                className="cap-button"
                type="button"
                aria-label="Aumenta"
                onClick={() => setDraftCap((value) => Math.min(12, value + 1))}
              >
                +
              </button>
            </div>
          </div>
          <div className="settings-field-group has-divider">
            <label className="settings-field-label">Utilizzo servizi</label>
            <div className="settings-field-help">
              Quante volte ogni servizio è usato nella tabella.
            </div>
            <div className="service-usage">
              {usage.length === 0 ? (
                <div className="service-usage-empty">
                  Nessun servizio ancora utilizzato.
                </div>
              ) : (
                usage.map(([service, count]) => (
                  <div className="service-usage-row" key={service}>
                    <span className="item-service" data-service={service}>
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2" />
                        <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
                      </svg>
                      {service}
                    </span>
                    <span className="service-usage-count">{count}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        <div className="settings-modal-footer">
          <button
            className="settings-modal-cancel"
            type="button"
            onClick={onClose}
          >
            Annulla
          </button>
          <button
            className="settings-modal-save"
            type="button"
            onClick={() => onSave(draftCap)}
          >
            Salva
          </button>
        </div>
      </section>
    </>
  )
}
