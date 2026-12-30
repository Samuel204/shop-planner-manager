import { useEffect, useRef, useState } from 'react'
import type { IdeaProduct, PlannerItem } from './planner'

interface IdeasModalProps {
    item: PlannerItem | null
    onClose: () => void
    onSave: (products: IdeaProduct[], listTitle: string) => void
}

interface IdeaDraft {
    title: string
    url: string
}

function initialProducts(item: PlannerItem | null): IdeaDraft[] {
    if (!item) return [{ title: '', url: '' }]

    if (item.products?.length) {
        return item.products.map((product) => ({
            title: product.title,
            url: product.url ?? '',
        }))
    }

    return [{ title: item.title, url: item.url ?? '' }]
}

function normalizeUrl(value: string): string | null {
    const trimmed = value.trim()
    if (!trimmed) return null
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

export default function IdeasModal({
                                       item,
                                       onClose,
                                       onSave,
                                   }: IdeasModalProps) {
    const [listTitle, setListTitle] = useState(item?.listTitle ?? '')
    const [products, setProducts] = useState(() => initialProducts(item))
    const [invalidField, setInvalidField] = useState<string | null>(null)

    const listTitleRef = useRef<HTMLInputElement>(null)
    const titleRefs = useRef<Array<HTMLInputElement | null>>([])
    const urlRefs = useRef<Array<HTMLInputElement | null>>([])
    const formRef = useRef<HTMLFormElement>(null)
    const invalidTimer = useRef<number | null>(null)

    useEffect(() => {
        const timer = window.setTimeout(() => listTitleRef.current?.focus(), 250)
        return () => {
            window.clearTimeout(timer)
            if (invalidTimer.current !== null) {
                window.clearTimeout(invalidTimer.current)
            }
        }
    }, [])

    function flagInvalid(field: string, input: HTMLInputElement | null) {
        setInvalidField(field)
        input?.focus()

        if (invalidTimer.current !== null) {
            window.clearTimeout(invalidTimer.current)
        }

        invalidTimer.current = window.setTimeout(() => {
            setInvalidField(null)
            invalidTimer.current = null
        }, 1400)
    }

    function updateProduct(index: number, patch: Partial<IdeaDraft>) {
        setProducts((current) =>
            current.map((product, productIndex) =>
                productIndex === index ? { ...product, ...patch } : product,
            ),
        )
    }

    function addProduct() {
        const nextIndex = products.length
        setProducts((current) => [...current, { title: '', url: '' }])
        window.requestAnimationFrame(() => {
            titleRefs.current[nextIndex]?.focus()
            titleRefs.current[nextIndex]?.scrollIntoView({
                block: 'nearest',
                behavior: 'smooth',
            })
        })
    }

    function submit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const filled = products
            .map((product, index) => ({
                index,
                title: product.title.trim(),
                url: normalizeUrl(product.url),
            }))
            .filter((product) => product.title || product.url)

        if (filled.length === 0) {
            flagInvalid('title-0', titleRefs.current[0] ?? null)
            return
        }

        const missingTitle = filled.find((product) => !product.title)
        if (missingTitle) {
            flagInvalid(
                `title-${missingTitle.index}`,
                titleRefs.current[missingTitle.index] ?? null,
            )
            return
        }

        const trimmedListTitle = listTitle.trim()
        if (filled.length > 1 && !trimmedListTitle) {
            flagInvalid('list-title', listTitleRef.current)
            return
        }

        onSave(
            filled.map(({ title, url }) => ({ title, url })),
            trimmedListTitle,
        )
    }

    return (
        <>
            <div className="ideas-overlay open" onClick={onClose} />

            <section
                className="ideas-modal open"
                role="dialog"
                aria-modal="true"
                aria-labelledby="ideasTitle"
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') onClose()
                }}
            >
                <div className="ideas-header">
                    <div className="ideas-header-top">
                        <div className="ideas-header-icon" aria-hidden="true">
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5" />
                                <path d="M9 18h6M10 22h4" />
                            </svg>
                        </div>
                        <h2 className="ideas-title" id="ideasTitle">
                            Idee in sospeso
                        </h2>
                        <span className="ideas-count">
              {products.length} {products.length === 1 ? 'prodotto' : 'prodotti'}
            </span>
                        <button
                            className="ideas-close"
                            type="button"
                            aria-label="Chiudi"
                            onClick={onClose}
                        >
                            ×
                        </button>
                    </div>
                </div>

                <form ref={formRef} className="ideas-body" noValidate onSubmit={submit}>
                    <div className="ideas-listtitle">
                        <label className="ideas-section-label" htmlFor="ideasListTitle">
                            Titolo della lista
                        </label>
                        <input
                            ref={listTitleRef}
                            id="ideasListTitle"
                            className={`ideas-input${invalidField === 'list-title' ? ' is-invalid' : ''}`}
                            value={listTitle}
                            placeholder="Es. Regali di Natale"
                            autoComplete="off"
                            onChange={(event) => setListTitle(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') {
                                    event.preventDefault()
                                    titleRefs.current[0]?.focus()
                                }
                            }}
                        />
                    </div>

                    <div className="ideas-section-head">
                        <span className="ideas-section-label">La tua lista dei desideri</span>
                        <span className="ideas-section-hint">Titolo e link, nient’altro.</span>
                    </div>

                    <div className="ideas-list">
                        {products.map((product, index) => (
                            <div className="ideas-row" key={index}>
                                <div className="ideas-row-head">
                  <span className="ideas-row-label">
                    Prodotto {String(index + 1).padStart(2, '0')}
                  </span>
                                    <button
                                        className="ideas-row-delete"
                                        type="button"
                                        title="Rimuovi prodotto"
                                        aria-label="Rimuovi prodotto"
                                        disabled={products.length === 1}
                                        onClick={() => {
                                            setProducts((current) =>
                                                current.filter((_, productIndex) => productIndex !== index),
                                            )
                                            titleRefs.current.splice(index, 1)
                                            urlRefs.current.splice(index, 1)
                                        }}
                                    >
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <polyline points="3 6 5 6 21 6" />
                                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                                            <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                                        </svg>
                                    </button>
                                </div>

                                <div className="ideas-field">
                                    <span className="ideas-field-icon" aria-hidden="true">
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M12 20h9" />
                                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                                        </svg>
                                    </span>
                                    <input
                                        ref={(node) => {
                                            titleRefs.current[index] = node
                                        }}
                                        className={`ideas-input ideas-title-input${invalidField === `title-${index}` ? ' is-invalid' : ''}`}
                                        value={product.title}
                                        placeholder="Titolo del prodotto"
                                        autoComplete="off"
                                        onChange={(event) =>
                                            updateProduct(index, { title: event.target.value })
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key === 'Enter') {
                                                event.preventDefault()
                                                urlRefs.current[index]?.focus()
                                            }
                                        }}
                                    />
                                </div>

                                <div className="ideas-field">
                                    <span className="ideas-field-icon" aria-hidden="true">
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                                        </svg>
                                    </span>
                                    <input
                                        ref={(node) => {
                                            urlRefs.current[index] = node
                                        }}
                                        className="ideas-input ideas-url-input"
                                        type="url"
                                        value={product.url}
                                        placeholder="https://"
                                        autoComplete="off"
                                        onChange={(event) =>
                                            updateProduct(index, { url: event.target.value })
                                        }
                                        onKeyDown={(event) => {
                                            if (event.key !== 'Enter') return
                                            event.preventDefault()

                                            if (index < products.length - 1) {
                                                titleRefs.current[index + 1]?.focus()
                                            } else {
                                                formRef.current?.requestSubmit()
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>

                    <button
                        className="ideas-add"
                        type="button"
                        onClick={addProduct}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            aria-hidden="true"
                        >
                            <line x1="12" y1="5" x2="12" y2="19" />
                            <line x1="5" y1="12" x2="19" y2="12" />
                        </svg>
                        Aggiungi un prodotto
                    </button>

                    <div className="ideas-note">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <circle cx="12" cy="12" r="10" />
                            <line x1="12" y1="8" x2="12" y2="12" />
                            <line x1="12" y1="16" x2="12.01" y2="16" />
                        </svg>
                        <span>Le idee restano in sospeso e non incidono sul totale delle rate.</span>
                    </div>

                    <div className="ideas-footer">
                        <div className="ideas-actions">
                            <button
                                className="ideas-cancel"
                                type="button"
                                onClick={onClose}
                            >
                                Annulla
                            </button>
                            <button className="ideas-save" type="submit">
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                                    <polyline points="17 21 17 13 7 13 7 21" />
                                    <polyline points="7 3 7 8 15 8" />
                                </svg>
                                {item ? 'Salva modifiche' : 'Salva idee'}
                            </button>
                        </div>
                    </div>
                </form>
            </section>
        </>
    )
}