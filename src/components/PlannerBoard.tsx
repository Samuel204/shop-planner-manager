import type { RefObject, TouchEvent, UIEvent } from 'react'
import {
  activeItemsFor,
  formatEuro,
  isMonthFull,
  monthLabel,
  monthTotal,
  type PlannerItem,
} from '../planner'

interface PlannerBoardProps {
  ready: boolean
  months: string[]
  items: PlannerItem[]
  cap: number
  mobilePage: number
  openMenuId: string | null
  armedDeleteIds: Set<string>
  boardRef: RefObject<HTMLElement | null>
  onAdd: (key: string) => void
  onToggleMenu: (id: string) => void
  onEdit: (item: PlannerItem) => void
  onDelete: (item: PlannerItem) => void
  onChangeDate: (item: PlannerItem, date: string) => void
  onScroll: (event: UIEvent<HTMLElement>) => void
  onTouchStart: (event: TouchEvent<HTMLElement>) => void
  onTouchEnd: (event: TouchEvent<HTMLElement>) => void
}

function daysUntilDue(item: PlannerItem): number | null {
  if (item.purchased || !item.day || !item.month || item.month === 'backlog') {
    return null
  }

  const [year, month] = item.month.split('-').map(Number)
  const due = new Date(year, month - 1, item.day)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - today.getTime()) / 86_400_000)
}

function dateValue(item: PlannerItem): string {
  if (!item.month || item.month === 'backlog') return ''
  const [year, month] = item.month.split('-')
  return `${year}-${month}-${String(item.day || 1).padStart(2, '0')}`
}

function dateLabel(item: PlannerItem): string | null {
  if (!item.month || item.month === 'backlog') return null
  const [year, month] = item.month.split('-').map(Number)
  return new Date(year, month - 1, item.day || 1).toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
  })
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

interface ItemCardProps {
  item: PlannerItem
  currentKey: string
  open: boolean
  armed: boolean
  onToggleMenu: () => void
  onEdit: () => void
  onDelete: () => void
  onChangeDate: (date: string) => void
}

function ItemCard({
  item,
  currentKey,
  open,
  armed,
  onToggleMenu,
  onEdit,
  onDelete,
  onChangeDate,
}: ItemCardProps) {
  const dueSoon = (daysUntilDue(item) ?? Infinity) <= 5
  const products =
    item.products && (item.products.length > 1 || item.listTitle)
      ? item.products
      : null
  const formattedDate = dateLabel(item)

  return (
    <div
      className={`item${item.purchased ? ' purchased' : ''}${dueSoon ? ' due-soon' : ''}`}
    >
      <button
        className="item-menu-btn"
        type="button"
        title="Azioni"
        aria-label="Azioni"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onToggleMenu}
      >
        <Icon>
          <circle cx="5" cy="12" r="1.3" fill="currentColor" />
          <circle cx="12" cy="12" r="1.3" fill="currentColor" />
          <circle cx="19" cy="12" r="1.3" fill="currentColor" />
        </Icon>
      </button>
      {open && (
        <div className="item-menu open" role="menu">
          <button
            className="item-menu-opt"
            type="button"
            role="menuitem"
            onClick={onEdit}
          >
            <Icon>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </Icon>
            <span>Modifica</span>
          </button>
          <button
            className="item-menu-opt danger"
            type="button"
            role="menuitem"
            onClick={() => {
              onToggleMenu()
              onDelete()
            }}
          >
            <Icon>
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
            </Icon>
            <span>Elimina</span>
          </button>
        </div>
      )}

      {item.returnedFrom && item.month === 'backlog' && (
        <div className="returned-badge">
          ↺ rientrato da {monthLabel(item.returnedFrom)}
        </div>
      )}

      <p className="item-title">
        {products ? item.listTitle || `${products.length} prodotti` : item.title}
      </p>

      {products && (
        <ul className="item-products">
          {products.slice(0, 4).map((product, index) => (
            <li className="item-product" key={`${product.title}-${index}`}>
              <span className="item-product-icon">
                <Icon>
                  <path d="M20.59 13.41l-7.18 7.18a2 2 0 0 1-2.82 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                  <circle cx="7" cy="7" r="1.3" />
                </Icon>
              </span>
              <div className="item-product-body">
                <div className="item-product-title">{product.title}</div>
                {product.url && (
                  <a
                    className="item-product-link"
                    href={product.url}
                    target="_blank"
                    rel="noopener"
                  >
                    <Icon>
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </Icon>
                    <span>view link</span>
                  </a>
                )}
              </div>
            </li>
          ))}
          {products.length > 4 && (
            <li className="item-products-more">
              +{products.length - 4} altri prodotti
            </li>
          )}
        </ul>
      )}

      {(item.price || item.service) && (
        <div className="item-price-row">
          {item.price && (
            <span className="item-price">
              {Number(item.price).toLocaleString('it-IT', {
                maximumFractionDigits: 0,
              })}{' '}
              €
            </span>
          )}
          {item.service && (
            <span className="item-service" data-service={item.service}>
              <Icon>
                <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </Icon>
              {item.service}
            </span>
          )}
        </div>
      )}

      {item.url && !products && (
        <a
          className="item-link"
          href={item.url}
          target="_blank"
          rel="noopener"
        >
          ↗ apri sito
        </a>
      )}

      <div
        className={`item-row${products ? ' is-list' : ''}${products && currentKey === 'backlog' ? ' is-backlog' : ''}`}
      >
        {products && (
          <button
            className="item-open-list"
            type="button"
            onClick={onEdit}
          >
            <Icon>
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </Icon>
            <span>Apri lista</span>
            <Icon>
              <polyline points="9 6 15 12 9 18" />
            </Icon>
          </button>
        )}
        <div className="date-group date-pill">
          <span className={`date-face${formattedDate ? '' : ' is-empty'}`}>
            <span className="date-icon">
              <Icon>
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" />
              </Icon>
            </span>
            <span className="date-text">
              {formattedDate ?? 'Scegli una data'}
            </span>
            <span className="date-chevron">
              <Icon>
                <polyline points="6 9 12 15 18 9" />
              </Icon>
            </span>
          </span>
          <input
            className="date-input"
            type="date"
            title="Seleziona giorno e mese"
            aria-label="Data"
            value={dateValue(item)}
            onChange={(event) => onChangeDate(event.target.value)}
          />
        </div>
        {(currentKey !== 'backlog' || armed) && (
          <button
            className={`buy-btn${armed ? ' armed' : ''}`}
            type="button"
            title={
              armed
                ? 'Clicca di nuovo per confermare la rimozione'
                : 'Segna come pagato'
            }
            onClick={onDelete}
          >
            {armed ? (
              <Icon>
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
              </Icon>
            ) : (
              <Icon>
                <polyline points="20 6 9 17 4 12" />
              </Icon>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

export default function PlannerBoard({
  ready,
  months,
  items,
  cap,
  mobilePage,
  openMenuId,
  armedDeleteIds,
  boardRef,
  onAdd,
  onToggleMenu,
  onEdit,
  onDelete,
  onChangeDate,
  onScroll,
  onTouchStart,
  onTouchEnd,
}: PlannerBoardProps) {
  const keys = ready ? ['backlog', ...months] : []

  return (
    <div className="board-wrap">
      <main
        id="board"
        ref={boardRef}
        onScroll={onScroll}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {keys.map((key, index) => {
          const backlog = key === 'backlog'
          const full = !backlog && isMonthFull(items, key, cap)
          const columnItems = items
            .filter((item) => item.month === key)
            .slice()
            .sort((a, b) => Number(a.purchased) - Number(b.purchased))
          const count = activeItemsFor(items, key).length

          return (
            <div
              className={`col${backlog ? ' backlog' : ''}${mobilePage === index ? ' mobile-active' : ''}`}
              data-key={key}
              key={key}
            >
              <div className="col-head">
                <div className="col-index">
                  {backlog ? 'IDEE' : `PAG. ${String(index).padStart(2, '0')}`}
                </div>
                <div className="col-title-row">
                  <div className="col-title">
                    {backlog ? 'In sospeso' : monthLabel(key)}
                  </div>
                  <button
                    className="add-btn"
                    type="button"
                    disabled={full}
                    title={full ? 'Mese pieno' : 'Aggiungi un elemento'}
                    aria-label={
                      full ? 'Mese pieno' : 'Aggiungi un elemento'
                    }
                    onClick={() => onAdd(key)}
                  >
                    +
                  </button>
                </div>
                {!backlog && (
                  <>
                    <div className={`dots${count >= cap ? ' full' : ''}`}>
                      {Array.from({ length: cap }, (_, dot) => (
                        <span
                          className={`dot${dot < count ? ' filled' : ''}`}
                          key={dot}
                        />
                      ))}
                    </div>
                    {monthTotal(items, key) > 0 && (
                      <div className="month-total">
                        {formatEuro(monthTotal(items, key))} totale rate
                      </div>
                    )}
                  </>
                )}
              </div>
              <div className="items">
                {columnItems.length === 0 ? (
                  <div className="empty-hint">
                    {backlog ? 'Nessuna idea in attesa.' : 'Vuoto.'}
                  </div>
                ) : (
                  columnItems.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      currentKey={key}
                      open={openMenuId === item.id}
                      armed={armedDeleteIds.has(item.id)}
                      onToggleMenu={() => onToggleMenu(item.id)}
                      onEdit={() => onEdit(item)}
                      onDelete={() => onDelete(item)}
                      onChangeDate={(date) => onChangeDate(item, date)}
                    />
                  ))
                )}
              </div>
              {!backlog && full && (
                <div className="full-note">
                  Hai già {cap} elementi qui. Sposta qualcosa fuori, scegli un
                  altro mese, o mettilo in "In sospeso".
                </div>
              )}
            </div>
          )
        })}
      </main>
    </div>
  )
}
