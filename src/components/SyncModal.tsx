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
    const [mode, setMode] = useState<'access' | 'setup'>('access')
    const [code, setCode] = useState('')

    if (!open) return null

    const accessCode = code.trim()
    const submitLabel = busy
        ? 'Sincronizzazione in corso…'
        : accessCode
            ? 'Accedi e carica dal cloud'
            : 'Ricarica dal cloud'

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

                <div className="sync-modal-modes" role="group" aria-label="Modalità di sincronizzazione">
                    <button
                        className="settings-modal-cancel"
                        type="button"
                        aria-pressed={mode === 'access'}
                        onClick={() => setMode('access')}
                    >
                        Accedi con un codice
                    </button>
                    <button
                        className="settings-modal-cancel"
                        type="button"
                        aria-pressed={mode === 'setup'}
                        onClick={() => {
                            setCode('')
                            setMode('setup')
                        }}
                    >
                        Crea il tuo Gist
                    </button>
                </div>

                {mode === 'access' ? (
                    <form
                        className="sync-modal-form"
                        onSubmit={(event) => {
                            event.preventDefault()
                            if (busy) return
                            setCode('')
                            onSync(accessCode || undefined)
                        }}
                    >
                        <div className="settings-modal-body">
                            <p id="sync-access-help" className="sync-help">
                                Usa il codice del planner, non il token GitHub. Se hai già effettuato
                                l’accesso su questo dispositivo, puoi lasciare il campo vuoto.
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
                                    onChange={(event) => setCode(event.target.value)}
                                />
                            </div>

                            <p className={`sync-status-text ${statusClass}`.trim()} role="status">
                                {statusText}
                            </p>
                        </div>

                        <div className="settings-modal-footer">
                            <button className="settings-modal-save" type="submit" disabled={busy}>
                                {submitLabel}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="settings-modal-body sync-modal-setup">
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