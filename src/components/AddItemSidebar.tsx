import { useEffect, useMemo, useRef, useState } from 'react'
import {
  maxRatesFor,
  monthLabel,
  monthsForRates,
  type PlannerItem,
} from '../planner'

export interface SidebarItemDraft {
  title: string
  price: string
  service: string
  day: string
  url: string
  month: string
  isPrivate: boolean
  rates: string
}

interface AddItemSidebarProps {
  open: boolean
  targetKey: string
  item: PlannerItem | null
  months: string[]
  onClose: () => void
  onSave: (draft: SidebarItemDraft) => void
}

function dateValue(item: PlannerItem | null): string {
  if (!item?.month || item.month === 'backlog' || !item.day) return ''
  const [year, month] = item.month.split('-')
  return `${year}-${month}-${String(item.day).padStart(2, '0')}`
}

function initialDraft(
  targetKey: string,
  item: PlannerItem | null,
): SidebarItemDraft {
  return {
    title: item?.title ?? '',
    price: item?.price == null ? '' : String(item.price),
    service: item?.service ?? '',
    day: dateValue(item),
    url: item?.url ?? '',
    month: targetKey,
    isPrivate: Boolean(item?.private),
    rates: '',
  }
}

function rateHint(key: string, rates: string, months: string[]): string {
  const max = maxRatesFor(key, months)
  if (key === 'backlog') {
    return "Assegna l'elemento a un mese per ripeterlo nei mesi successivi."
  }
  if (max === 0) {
    return 'Non ci sono mesi successivi disponibili dopo questo.'
  }

  const count = Number.parseInt(rates, 10) || 0
  if (count === 0) {
    return `Ripetizioni nei mesi successivi (massimo ${max}).`
  }

  const startYear = Number(key.split('-')[0])
  const selectedMonths = monthsForRates(key, count, months).slice(1)
  const names = selectedMonths.map((month) => {
    const [year, monthNumber] = month.split('-').map(Number)
    return new Date(year, monthNumber - 1, 1).toLocaleDateString(
      'it-IT',
      year !== startYear
        ? { month: 'long', year: 'numeric' }
        : { month: 'long' },
    )
  })
  const [year, monthNumber] = key.split('-').map(Number)
  const startName = new Date(year, monthNumber - 1, 1).toLocaleDateString(
    'it-IT',
    { month: 'long' },
  )
  return `Verrà messo in ${startName} e ripetuto in: ${names.join(', ')} (${count + 1} elementi in tutto).`
}

function FieldIcon({ children }: { children: React.ReactNode }) {
  return <div className="sb-field-icon">{children}</div>
}

export default function AddItemSidebar({
  open,
  targetKey,
  item,
  months,
  onClose,
  onSave,
}: AddItemSidebarProps) {
  const [draft, setDraft] = useState(() => initialDraft(targetKey, item))
  const [dayType, setDayType] = useState<'text' | 'date'>(
    item?.day && item.month !== 'backlog' ? 'date' : 'text',
  )
  const [invalidTitle, setInvalidTitle] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null)
  const invalidTimer = useRef<number | null>(null)
  const monthOptions = useMemo(() => {
    const keys = ['backlog', ...months]
    if (targetKey && !keys.includes(targetKey)) keys.push(targetKey)
    return keys
  }, [months, targetKey])
  const maxRates = maxRatesFor(draft.month, months)
  const ratesDisabled =
    Boolean(item) || draft.month === 'backlog' || maxRates === 0

  useEffect(
    () => () => {
      if (invalidTimer.current !== null) {
        window.clearTimeout(invalidTimer.current)
      }
    },
    [],
  )

  if (!open) return null

  function update<K extends keyof SidebarItemDraft>(
    key: K,
    value: SidebarItemDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    saveDraft()
  }

  function saveDraft() {
    if (!draft.title.trim()) {
      setInvalidTitle(true)
      titleRef.current?.focus()
      if (invalidTimer.current !== null) {
        window.clearTimeout(invalidTimer.current)
      }
      invalidTimer.current = window.setTimeout(() => {
        setInvalidTitle(false)
        invalidTimer.current = null
      }, 1200)
      return
    }
    setInvalidTitle(false)
    onSave({ ...draft, title: draft.title.trim() })
  }

  return (
    <>
      <div
        className="sidebar-overlay open"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="add-sidebar open"
        aria-label={item ? 'Modifica elemento' : 'Aggiungi un elemento'}
        role="dialog"
        aria-modal="true"
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
          if (
            event.key === 'Enter' &&
            event.target instanceof HTMLElement &&
            !['BUTTON', 'SELECT'].includes(event.target.tagName)
          ) {
            event.preventDefault()
            saveDraft()
          }
        }}
      >
        <div className="sidebar-header">
          <div className="sidebar-header-left">
            <div className="sidebar-header-icon">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <line x1="8" y1="3" x2="8" y2="13" />
                <line x1="3" y1="8" x2="13" y2="8" />
              </svg>
            </div>
            <p className="sidebar-title">
              {item ? 'Modifica elemento' : 'Aggiungi un elemento'}
            </p>
          </div>
          <button
            className="sidebar-close"
            type="button"
            aria-label="Chiudi"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <form className="sidebar-body" onSubmit={submit}>
          <div className="sb-field-row">
            <FieldIcon>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
              </svg>
            </FieldIcon>
            <div className="sb-field-body">
              <input
                className={`sb-input${invalidTitle ? ' is-invalid' : ''}`}
                type="text"
                placeholder="Nome oggetto *"
                autoComplete="off"
                autoFocus
                required
                ref={titleRef}
                style={
                  invalidTitle
                    ? { borderColor: 'var(--full)' }
                    : undefined
                }
                value={draft.title}
                onChange={(event) => update('title', event.target.value)}
              />
            </div>
          </div>

          <div className="sb-field-row">
            <FieldIcon>
              <span
                className="sb-euro-icon"
                style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '0.75rem',
                  color: 'var(--ink-soft)',
                  marginTop: '0.45rem',
                }}
              >
                €
              </span>
            </FieldIcon>
            <div className="sb-field-body">
              <input
                className="sb-input"
                type="number"
                min="0"
                step="0.01"
                placeholder="Prezzo (€, opz.)"
                value={draft.price}
                onChange={(event) => update('price', event.target.value)}
              />
            </div>
          </div>

          <div className="sb-field-row">
            <FieldIcon>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="8" r="4" />
                <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
              </svg>
            </FieldIcon>
            <div className="sb-field-body">
              <div className="sb-pair">
                <div className="sb-pair-main">
                  <label className="sb-label" htmlFor="sbService">
                    Servizio
                  </label>
                  <select
                    id="sbService"
                    className="sb-select"
                    value={draft.service}
                    onChange={(event) => update('service', event.target.value)}
                  >
                    <option value="">— nessuno —</option>
                    <option value="Klarna">Klarna</option>
                    <option value="Paypal">Paypal</option>
                    <option value="Scalapay">Scalapay</option>
                    <option value="Altro">Altro</option>
                  </select>
                </div>
                <div className="sb-pair-side">
                  <label className="sb-label" htmlFor="sbRates">
                    Rate
                  </label>
                  <input
                    id="sbRates"
                    className="sb-input"
                    type="number"
                    min="0"
                    max={maxRates}
                    step="1"
                    inputMode="numeric"
                    placeholder="0"
                    disabled={ratesDisabled}
                    value={draft.rates}
                    onChange={(event) => {
                      const raw = event.target.value
                      if (!raw) {
                        update('rates', '')
                        return
                      }
                      const numeric = Number.parseInt(raw, 10)
                      update(
                        'rates',
                        String(Math.min(maxRates, Math.max(0, numeric))),
                      )
                    }}
                  />
                </div>
              </div>
              <div className="sb-hint">
                {item
                  ? 'Le rate si impostano solo quando crei un nuovo elemento.'
                  : rateHint(draft.month, draft.rates, months)}
              </div>
            </div>
          </div>

          <div className="sb-field-row">
            <FieldIcon>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </FieldIcon>
            <div className="sb-field-body">
              <label className="sb-label" htmlFor="sbDay">
                Giorno (opz.)
              </label>
              <input
                id="sbDay"
                className="sb-input"
                type={dayType}
                placeholder="Seleziona una data"
                readOnly={dayType === 'text'}
                style={{ cursor: 'pointer' }}
                value={draft.day}
                onFocus={() => setDayType('date')}
                onBlur={() => {
                  if (!draft.day) setDayType('text')
                }}
                onChange={(event) => update('day', event.target.value)}
              />
            </div>
          </div>

          <div className="sb-field-row">
            <FieldIcon>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </FieldIcon>
            <div className="sb-field-body">
              <input
                className="sb-input"
                type="url"
                placeholder="https://"
                value={draft.url}
                onChange={(event) => update('url', event.target.value)}
              />
            </div>
          </div>

          <div className="sb-divider" />

          <div className="sb-field-row">
            <FieldIcon>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
            </FieldIcon>
            <div className="sb-field-body">
              <label className="sb-label" htmlFor="sbMonth">
                Assegna a un mese
              </label>
              <select
                id="sbMonth"
                className="sb-select"
                value={draft.month}
                onChange={(event) => {
                  update('month', event.target.value)
                  update('rates', '')
                }}
              >
                {monthOptions.map((month) => (
                  <option value={month} key={month}>
                    {month === 'backlog' ? 'In sospeso' : monthLabel(month)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="sb-toggle-row">
            <div className="sb-toggle-icon">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path
                  d="M12 2a10 10 0 0 1 0 20A10 10 0 0 1 12 2z"
                  strokeDasharray="3 3"
                />
              </svg>
            </div>
            <div className="sb-toggle-content">
              <div className="sb-toggle-label-row">
                <span className="sb-toggle-label">Rendi privata</span>
                <label className="toggle-pill">
                  <input
                    type="checkbox"
                    checked={draft.isPrivate}
                    onChange={(event) =>
                      update('isPrivate', event.target.checked)
                    }
                  />
                  <span className="toggle-pill-track" />
                </label>
              </div>
              <div className="sb-toggle-hint">
                (Non mostra il conteggio del mese)
              </div>
            </div>
          </div>
        </form>

        <div className="sidebar-footer">
          <div className="sb-actions">
            <button className="sb-cancel" type="button" onClick={onClose}>
              Annulla
            </button>
            <button
              className="sb-save"
              type="button"
              onClick={saveDraft}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Salva
            </button>
          </div>
          {draft.month !== 'backlog' && (
            <div className="sb-info-note">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>
                Una volta assegnato a un mese, il limite non sarà più visibile.
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
