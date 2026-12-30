import { formatEuro } from '../planner'
import type { SyncStatus } from '../hooks/useGistSync'

interface PlannerHeaderProps {
  yearTotal: number
  syncStatus: SyncStatus
  syncConfigured: boolean
  onOpenSettings: () => void
  onOpenSync: () => void
  onScrollBoard: (direction: -1 | 1) => void
  arrows: { previous: boolean; next: boolean }
}

const syncLabels: Record<SyncStatus, string> = {
  idle: 'Sincronizzazione',
  syncing: 'Sincronizzazione…',
  synced: 'Sincronizzato',
  error: 'Errore sync',
}

export default function PlannerHeader({
  yearTotal,
  syncStatus,
  syncConfigured,
  onOpenSettings,
  onOpenSync,
  onScrollBoard,
  arrows,
}: PlannerHeaderProps) {
  return (
    <header>
      <div className="header-container">
        <div className="header-content">
          <p className="eyebrow">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            Pianificazione acquisti
          </p>
          <h1>
            Un oggetto per volta,
            <br />
            un mese alla volta
          </h1>
          <p className="subtitle">
            Le idee nascono libere in "In sospeso". Diventano un acquisto solo
            quando decidi consapevolmente in quale mese metterle — e ogni mese ha
            un tetto.
          </p>

          <div className="header-controls">
            <div className="controls-cluster">
              <span className="year-total-with-settings">
                <span className="year-total-icons">
                  <span className="settings-wrap">
                    <button
                      className="settings-toggle"
                      type="button"
                      aria-label="Impostazioni"
                      onClick={onOpenSettings}
                    >
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                      </svg>
                    </button>
                    <span className="settings-tooltip">Impostazioni limiti</span>
                  </span>
                </span>
                <div className="year-total-display">
                  <span className="year-total-stack">
                    <span className="year-total-caption">Tot.Pagamento</span>
                    <b className={yearTotal >= 1500 ? 'is-threshold' : ''}>
                      {formatEuro(yearTotal)}
                    </b>
                  </span>
                </div>
              </span>
              <span className="cluster-divider" aria-hidden="true" />
              <button
                className="sync-toggle"
                type="button"
                onClick={onOpenSync}
              >
                <span className={`sync-dot${syncStatus !== 'idle' ? ` ${syncStatus}` : ''}`} />
                <span>
                  {syncStatus === 'idle' && syncConfigured
                    ? 'Configurato'
                    : syncLabels[syncStatus]}
                </span>
              </button>
              <span className="cluster-divider" aria-hidden="true" />
              <span className="board-nav">
                <button
                  className={`board-arrow${arrows.previous ? '' : ' is-disabled'}`}
                  type="button"
                  aria-label="Colonna precedente"
                  onClick={() => onScrollBoard(-1)}
                >
                  ‹
                </button>
                <button
                  className={`board-arrow${arrows.next ? '' : ' is-disabled'}`}
                  type="button"
                  aria-label="Colonna successiva"
                  onClick={() => onScrollBoard(1)}
                >
                  ›
                </button>
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
