import { useState, type KeyboardEvent } from 'react'

interface SyncModalProps {
    open: boolean
    busy: boolean
    configured: boolean
    statusText: string
    statusClass: string
    onClose: () => void
    onSync: (code?: string) => void
    onLogout: () => void
}

type SyncMode = 'access' | 'setup'

const TABS: { id: SyncMode; label: string }[] = [
    { id: 'access', label: 'Accedi con un codice' },
    { id: 'setup', label: 'Crea il tuo Gist' },
]

/** Restituisce l'indice del tab da attivare per il tasto premuto, o null se il tasto non è gestito. */
function nextTabIndex(key: string, currentIndex: number): number | null {
    const lastIndex = TABS.length - 1

    switch (key) {
        case 'ArrowRight':
            return currentIndex === lastIndex ? 0 : currentIndex + 1
        case 'ArrowLeft':
            return currentIndex === 0 ? lastIndex : currentIndex - 1
        case 'Home':
            return 0
        case 'End':
            return lastIndex
        default:
            return null
    }
}

export default function SyncModal({
                                      open,
                                      busy,
                                      configured,
                                      statusText,
                                      statusClass,
                                      onClose,
                                      onSync,
                                      onLogout,
                                  }: SyncModalProps) {

    const [mode, setMode] = useState<SyncMode>('access')
    const [code, setCode] = useState('')

    if (!open) return null

    const accessCode = code.trim()
    const canSubmit = configured || accessCode.length > 0
    const submitLabel = busy
        ? 'Sincronizzazione in corso…'
        : configured
            ? 'Ricarica dal cloud'
            : 'Accedi e carica dal cloud'

    const selectMode = (next: SyncMode) => {
        if (next === 'setup') setCode('')
        setMode(next)
    }

    const handleTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        const currentIndex = TABS.findIndex((tab) => tab.id === mode)
        const nextIndex = nextTabIndex(event.key, currentIndex)
        if (nextIndex === null) return

        event.preventDefault()
        const next = TABS[nextIndex]
        selectMode(next.id)
        document.getElementById(`sync-tab-${next.id}`)?.focus()
    }

    return (
        <>
            <div className="settings-modal-overlay open" onClick={onClose} aria-hidden="true" />

            <section
                className="settings-modal sync-modal open"
                role="dialog"
                aria-modal="true"
                aria-labelledby="sync-modal-title"
            >
                <div className="settings-modal-header">
                    <div className="settings-modal-header-left">
                        <span className="settings-modal-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M20 4v5h-5M4 20v-5h5M5 9a8 8 0 0 1 13-4l2 4M19 15a8 8 0 0 1-13 4l-2-4" />
                            </svg>
                        </span>
                        <h2 id="sync-modal-title" className="settings-modal-title">
                            Sincronizzazione
                        </h2>
                    </div>

                    <button className="settings-modal-close" type="button" aria-label="Chiudi" onClick={onClose}>
                        ×
                    </button>
                </div>

                <div
                    className="sync-modal-tabs"
                    role="tablist"
                    aria-label="Modalità di sincronizzazione"
                    onKeyDown={handleTabKeyDown}
                >
                    {TABS.map((tab) => {
                        const selected = mode === tab.id
                        return (
                            <button
                                key={tab.id}
                                id={`sync-tab-${tab.id}`}
                                className="sync-modal-tab"
                                type="button"
                                role="tab"
                                aria-selected={selected}
                                aria-controls={`sync-panel-${tab.id}`}
                                tabIndex={selected ? 0 : -1}
                                onClick={() => selectMode(tab.id)}
                            >
                                {tab.label}
                            </button>
                        )
                    })}
                </div>

                {mode === 'access' ? (
                    <form
                        id="sync-panel-access"
                        role="tabpanel"
                        aria-labelledby="sync-tab-access"
                        className="sync-modal-form"
                        onSubmit={(event) => {
                            event.preventDefault()
                            if (busy || !canSubmit) return
                            setCode('')
                            onSync(configured ? undefined : accessCode)
                        }}
                    >
                        <div className="settings-modal-body">
                            {configured ? (
                                <>
                                    <p className="sync-help">
                                        Le modifiche vengono salvate nel cloud in automatico.
                                        <br />
                                        <strong>Ricaricare dal cloud sostituisce la copia locale.</strong>
                                    </p>

                                    <div className="sync-connected">
                                        <span className="sync-dot synced" aria-hidden="true" />
                                        Connesso su questo dispositivo
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p id="sync-access-help" className="sync-help">
                                        Usa il codice del planner, non il token GitHub.
                                        <br />
                                        <strong>Caricare dal cloud sostituisce la copia locale.</strong>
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
                                            aria-describedby="sync-access-help"
                                            value={code}
                                            disabled={busy}
                                            required
                                            onChange={(event) => setCode(event.target.value)}
                                        />
                                    </div>
                                </>
                            )}

                            <p className={`sync-status-text ${statusClass}`.trim()} role="status">
                                {statusText}
                            </p>
                        </div>

                        <div className="settings-modal-footer">
                            {configured && (
                                <button
                                    className="settings-modal-cancel"
                                    type="button"
                                    disabled={busy}
                                    onClick={() => {
                                        setCode('')
                                        onLogout()
                                    }}
                                >
                                    Disconnetti
                                </button>
                            )}
                            <button
                                className="settings-modal-save"
                                type="submit"
                                disabled={busy || !canSubmit}
                            >
                                {submitLabel}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div
                        id="sync-panel-setup"
                        role="tabpanel"
                        aria-labelledby="sync-tab-setup"
                        className="settings-modal-body sync-modal-setup"
                    >
                        <p className="sync-help">
                            Hai già un codice? Vai su <strong>Accedi con un codice</strong>.
                            Per collegare un Gist tuo devi poter configurare il server del planner.
                        </p>

                        <ol className="sync-modal-steps">
                            <li>
                                <strong>Crea il Gist.</strong> Apri{' '}
                                <a href="https://gist.github.com/" target="_blank" rel="noreferrer">GitHub Gist</a>,
                                scegli un nome per il file (per esempio <code>mio-planner.json</code>),
                                incolla <code>{'{"cap":3,"items":[]}'}</code> e seleziona{' '}
                                <strong>Create secret gist</strong>.
                                <p>Chiunque abbia il link può leggerlo: non inserire dati riservati.</p>
                            </li>
                            <li>
                                <strong>Collega il planner.</strong> Configura il server con i dettagli
                                qui sotto, poi torna su <strong>Accedi con un codice</strong>.
                                <p>
                                    <details>
                                        <summary>Dettagli per chi gestisce il server</summary>
                                        <p>
                                            Il server deve esporre <code>/api/gist</code> sullo stesso
                                            dominio del planner, in HTTPS. Imposta queste variabili sul server:
                                        </p>
                                        <ul>
                                            <li><code>GITHUB_GIST_ID</code>: l’ultima parte dell’URL del Gist.</li>
                                            <li><code>GITHUB_GIST_FILENAME</code>: il nome esatto del file, incluso <code>.json</code>.</li>
                                            <li>
                                                <code>GITHUB_GIST_TOKEN</code>:{' '}
                                                <a
                                                    href="https://github.com/settings/tokens/new?scopes=gist"
                                                    target="_blank"
                                                    rel="noreferrer"
                                                >
                                                    crea un token GitHub classico
                                                </a>{' '}
                                                con il solo permesso <code>gist</code>.
                                            </li>
                                            <li><code>PLANNER_ORIGIN</code>: l’indirizzo HTTPS del planner, senza percorso né barra finale.</li>
                                            <li><code>PLANNER_ACCESS_CODE</code>: il codice da inserire nel planner.</li>
                                            <li><code>PLANNER_SESSION_SECRET</code>: un segreto diverso dal codice di accesso.</li>
                                        </ul>
                                        <p>
                                            Genera il codice e il segreto separatamente con{' '}
                                            <code>openssl rand -hex 32</code>. Non salvare le credenziali
                                            su Git. Applica le variabili con un nuovo deploy.
                                        </p>
                                    </details>
                                </p>
                            </li>
                        </ol>
                    </div>
                )}
            </section>
        </>
    )
}