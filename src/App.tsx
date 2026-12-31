import {useCallback, useEffect, useRef, useState} from 'react'
import AddItemSidebar from './components/AddItemSidebar'
import type { SidebarItemDraft } from './components/AddItemSidebar'
import PlannerBoard from './components/PlannerBoard'
import PlannerHeader from './components/PlannerHeader'
import SettingsModal from './components/SettingsModal'
import SyncModal from './components/SyncModal'
import IdeasModal from './IdeasModal'
import { useGistSync } from './hooks/useGistSync'
import {
  isMonthFull,
  loadPlannerState,
  maxRatesFor,
  monthKeys,
  monthLabel,
  monthTotal,
  monthsForRates,
  savePlannerState,
  sweepExpiredMonths,
  type IdeaProduct,
  type PlannerItem,
  type PlannerState, createInitialState,
} from './planner'

function createItemId(): string {
  return `it_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

function createTimestamp(): number {
  return Date.now()
}

function initialPlannerState(): PlannerState {
  const saved = loadPlannerState()
  const result = sweepExpiredMonths(saved.items)
  return result.changed ? { ...saved, items: result.items } : saved
}

function App() {
  const {
    configured: syncConfigured,
    status: syncStatus,
    statusText: syncStatusText,
    statusClass: syncStatusClass,
    pull,
    logout,
    schedulePush,
  } = useGistSync()
  const [state, setState] = useState<PlannerState>(initialPlannerState)
  const [mobilePage, setMobilePage] = useState(1)
  const [syncReady, setSyncReady] = useState(false)
  const [arrows, setArrows] = useState({ previous: true, next: true })
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const [armedDeleteIds, setArmedDeleteIds] = useState<Set<string>>(
      () => new Set(),
  )
  const [sidebarTargetKey, setSidebarTargetKey] = useState<string | null>(null)
  const [sidebarItem, setSidebarItem] = useState<PlannerItem | null>(null)
  const [ideasOpen, setIdeasOpen] = useState(false)
  const [ideasItem, setIdeasItem] = useState<PlannerItem | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [syncOpen, setSyncOpen] = useState(false)

  const months = monthKeys(12)
  const boardRef = useRef<HTMLElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const deleteTimers = useRef(new Map<string, number>())
  const previousState = useRef<PlannerState | null>(null)
  const skipCloudPush = useRef<PlannerState | null>(null)
  const initialSyncStarted = useRef(false)

  const applyCloudState = useCallback((cloudState: PlannerState) => {
    const swept = sweepExpiredMonths(cloudState.items)
    const nextState = swept.changed
        ? { ...cloudState, items: swept.items }
        : cloudState

    skipCloudPush.current = nextState
    setState(nextState)
  }, [])

  useEffect(() => {
    savePlannerState(state)
    if (previousState.current !== null && previousState.current !== state) {
      if (skipCloudPush.current === state) {
        skipCloudPush.current = null
      } else {
        schedulePush(state)
      }
    }
    previousState.current = state
  }, [schedulePush, state])

  useEffect(() => {
    if (initialSyncStarted.current) return
    initialSyncStarted.current = true

    void pull()
        .then((cloudState) => {
          if (cloudState) applyCloudState(cloudState)
        })
        .finally(() => setSyncReady(true))
  }, [pull, applyCloudState])

  useEffect(
      () => () => {
        deleteTimers.current.forEach((timer) => window.clearTimeout(timer))
        deleteTimers.current.clear()
      },
      [],
  )

  useEffect(() => {
    const updateArrows = () => {
      const board = boardRef.current
      if (!board) return
      setArrows({
        previous: board.scrollLeft > 2,
        next: board.scrollLeft + board.clientWidth < board.scrollWidth - 2,
      })
    }
    updateArrows()
    window.addEventListener('resize', updateArrows)
    return () => window.removeEventListener('resize', updateArrows)
  }, [state.items.length, syncReady])

  function openSidebar(key: string, item?: PlannerItem) {
    setSidebarTargetKey(key)
    setSidebarItem(item ?? null)
    setOpenMenuId(null)
  }

  function closeSidebar() {
    setSidebarTargetKey(null)
    setSidebarItem(null)
  }

  function openIdeas(item?: PlannerItem) {
    setIdeasItem(item ?? null)
    setIdeasOpen(true)
    setOpenMenuId(null)
  }

  function saveIdeas(products: IdeaProduct[], listTitle: string) {
    const isGroup = products.length > 1 || Boolean(listTitle)
    const title = listTitle || products[0].title

    if (ideasItem) {
      setState((current) => ({
        ...current,
        items: current.items.map((item) => {
          if (item.id !== ideasItem.id) return item

          const updated: PlannerItem = {
            ...item,
            title,
            url: isGroup ? null : products[0].url,
          }
          if (isGroup) {
            updated.products = products
            if (listTitle) updated.listTitle = listTitle
            else delete updated.listTitle
          } else {
            delete updated.products
            delete updated.listTitle
          }
          return updated
        }),
      }))
    } else {
      const item: PlannerItem = {
        id: createItemId(),
        title,
        price: null,
        service: null,
        day: null,
        url: isGroup ? null : products[0].url,
        month: 'backlog',
        purchased: false,
        private: false,
        createdAt: Date.now(),
        ...(isGroup
          ? { products, ...(listTitle ? { listTitle } : {}) }
          : {}),
      }
      setState((current) => ({
        ...current,
        items: [item, ...current.items],
      }))
    }

    setIdeasOpen(false)
    setIdeasItem(null)
  }

  function saveSidebarItem(draft: SidebarItemDraft) {
    const editing = sidebarItem
      ? state.items.find((item) => item.id === sidebarItem.id)
      : null
    if (sidebarItem && !editing) {
      closeSidebar()
      return
    }

    const key = draft.month
    const needsCapCheck =
      key !== 'backlog' &&
      (!editing || (key !== editing.month && !editing.purchased))
    if (needsCapCheck && isMonthFull(state.items, key, state.cap)) {
      window.alert(
        `"${monthLabel(key)}" è già pieno (${state.cap}/${state.cap}). Scegli un altro mese.`,
      )
      return
    }

    const price = draft.price ? Number(draft.price) : null
    const day = draft.day ? Number(draft.day.split('-')[2]) : null
    const url = draft.url.trim() || null

    if (editing) {
      setState((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                title: draft.title,
                price,
                service: draft.service || null,
                url,
                private: draft.isPrivate,
                day: key === 'backlog' ? null : day,
                month: key,
                ...(key !== editing.month ? { returnedFrom: undefined } : {}),
              }
            : item,
        ),
      }))
      closeSidebar()
      return
    }

    const maxRates = maxRatesFor(key, months)
    const rates =
      key === 'backlog'
        ? 0
        : Math.min(
            maxRates,
            Math.max(0, Number.parseInt(draft.rates, 10) || 0),
          )
    const targetMonths = monthsForRates(key, rates, months)
    const fullMonths = targetMonths
      .slice(1)
      .filter((month) => isMonthFull(state.items, month, state.cap))

    if (fullMonths.length > 0) {
      window.alert(
        `Non posso creare le rate: ${fullMonths.map(monthLabel).join(', ')} ${
          fullMonths.length > 1 ? 'sono già pieni' : 'è già pieno'
        } (${state.cap}/${state.cap}). Scegli meno rate o un altro mese.`,
      )
      return
    }

    const createdAt = createTimestamp()
    const newItems: PlannerItem[] = targetMonths.map((month) => {
      let itemDay = day
      if (itemDay) {
        const [year, monthNumber] = month.split('-').map(Number)
        itemDay = Math.min(itemDay, new Date(year, monthNumber, 0).getDate())
      }
      return {
        id: createItemId(),
        title: draft.title,
        price,
        service: draft.service || null,
        day: itemDay,
        url,
        month,
        purchased: false,
        private: draft.isPrivate,
        createdAt,
      }
    })

    setState((current) => ({
      ...current,
      items: [...newItems, ...current.items],
    }))
    closeSidebar()
  }

  function armOrDelete(item: PlannerItem) {
    if (armedDeleteIds.has(item.id)) {
      const timer = deleteTimers.current.get(item.id)
      if (timer !== undefined) window.clearTimeout(timer)
      deleteTimers.current.delete(item.id)
      setArmedDeleteIds((current) => {
        const next = new Set(current)
        next.delete(item.id)
        return next
      })
      setState((current) => ({
        ...current,
        items: current.items.filter((entry) => entry.id !== item.id),
      }))
      return
    }

    setArmedDeleteIds((current) => new Set(current).add(item.id))
    const timer = window.setTimeout(() => {
      setArmedDeleteIds((current) => {
        const next = new Set(current)
        next.delete(item.id)
        return next
      })
      deleteTimers.current.delete(item.id)
    }, 2500)
    deleteTimers.current.set(item.id, timer)
  }

  function changeItemDate(item: PlannerItem, value: string) {
    if (!value) {
      setState((current) => ({
        ...current,
        items: current.items.map((entry) =>
          entry.id === item.id
            ? { ...entry, month: 'backlog', day: null, returnedFrom: undefined }
            : entry,
        ),
      }))
      return
    }

    const [year, month, day] = value.split('-').map(Number)
    const targetMonth = `${year}-${String(month).padStart(2, '0')}`
    if (
      targetMonth !== item.month &&
      isMonthFull(state.items, targetMonth, state.cap)
    ) {
      window.alert(
        `"${monthLabel(targetMonth)}" è già pieno (${state.cap}/${state.cap}). Sposta prima qualcos'altro.`,
      )
      return
    }

    setState((current) => ({
      ...current,
      items: current.items.map((entry) =>
        entry.id === item.id
          ? { ...entry, month: targetMonth, day, returnedFrom: undefined }
          : entry,
      ),
    }))
  }

  function goToPage(index: number) {
    setMobilePage(Math.max(0, Math.min(12, index)))
  }

  function scrollBoard(direction: -1 | 1) {
    const board = boardRef.current
    if (!board) return
    const firstColumn = board.querySelector<HTMLElement>('.col')
    board.scrollBy({
      left: direction * (firstColumn?.getBoundingClientRect().width ?? 270),
      behavior: 'smooth',
    })
  }

  function handleBoardScroll(event: React.UIEvent<HTMLElement>) {
    const board = event.currentTarget
    setArrows({
      previous: board.scrollLeft > 2,
      next: board.scrollLeft + board.clientWidth < board.scrollWidth - 2,
    })
  }

  function handleTouchStart(event: React.TouchEvent<HTMLElement>) {
    if (event.touches.length !== 1) return
    const touch = event.touches[0]
    if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY }
  }

  function handleTouchEnd(event: React.TouchEvent<HTMLElement>) {
    const start = touchStart.current
    const touch = event.changedTouches[0]
    touchStart.current = null
    if (!start || !touch) return

    const dx = touch.clientX - start.x
    const dy = touch.clientY - start.y
    if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy)) return
    goToPage(mobilePage + (dx < 0 ? 1 : -1))
  }

  async function handleManualPull(code?: string) {
    const cloudState = await pull(code)
    if (cloudState) applyCloudState(cloudState)
  }

  async function handleLogout() {
    const confirmed = window.confirm(
        'Disconnettendoti, i dati salvati su questo dispositivo verranno rimossi. ' +
        'I dati nel cloud non vengono toccati e potrai ricaricarli accedendo di nuovo.\n\n' +
        'Eventuali modifiche non ancora sincronizzate andranno perse. Continuare?',
    )
    if (!confirmed) return

    await logout()

    const emptyState = createInitialState()
    skipCloudPush.current = emptyState
    setState(emptyState)
    setOpenMenuId(null)
    setArmedDeleteIds(new Set())
  }

  const yearTotal = months.reduce(
      (total, month) => total + monthTotal(state.items, month),
      0,
  )
  const mobileKey = mobilePage === 0 ? null : months[mobilePage - 1]

  return (
    <div
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          !event.target.closest('.item-menu, .item-menu-btn')
        ) {
          setOpenMenuId(null)
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpenMenuId(null)
          setSettingsOpen(false)
          setSyncOpen(false)
          setIdeasOpen(false)
          closeSidebar()
        }
      }}
    >
      <PlannerHeader
          yearTotal={syncReady ? yearTotal : 0}
          syncStatus={syncStatus}
          syncConfigured={syncConfigured}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenSync={() => setSyncOpen(true)}
          onScrollBoard={scrollBoard}
          arrows={arrows}
      />

      <div className="mobile-page-nav">
        <button
            className="mp-arrow"
            type="button"
          aria-label="Pagina precedente"
          onClick={() => goToPage(mobilePage - 1)}
        >
          ‹
        </button>
        <div className="mp-label">
          <span className="mp-index">
            {!syncReady
              ? ''
              : mobilePage === 0
              ? 'IDEE'
              : `PAG. ${String(mobilePage).padStart(2, '0')}`}
          </span>
          <span className="mp-title">
            {syncReady
              ? mobilePage === 0
                ? 'In sospeso'
                : monthLabel(mobileKey ?? months[0])
              : ''}
          </span>
        </div>
        <button
          className="mp-arrow"
          type="button"
          aria-label="Pagina successiva"
          onClick={() => goToPage(mobilePage + 1)}
        >
          ›
        </button>
      </div>

      <PlannerBoard
        ready={syncReady}
        months={months}
        items={state.items}
        cap={state.cap}
        mobilePage={mobilePage}
        openMenuId={openMenuId}
        armedDeleteIds={armedDeleteIds}
        boardRef={boardRef}
        onAdd={(key) => (key === 'backlog' ? openIdeas() : openSidebar(key))}
        onToggleMenu={(id) =>
          setOpenMenuId((current) => (current === id ? null : id))
        }
        onEdit={(item) => {
          if (item.month === 'backlog' || Array.isArray(item.products)) {
            openIdeas(item)
          } else {
            openSidebar(item.month, item)
          }
        }}
        onDelete={armOrDelete}
        onChangeDate={changeItemDate}
        onScroll={handleBoardScroll}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      />

      <nav className="mobile-navbar">
        <button className="nav-btn" type="button" onClick={() => goToPage(0)}>
          <span className="nav-dot" />
          <span>Idee</span>
        </button>
        <button
          className="nav-fab"
          type="button"
          aria-label="Aggiungi"
          onClick={() => {
            if (mobilePage === 0) openIdeas()
            else openSidebar(months[mobilePage - 1])
          }}
        >
          +
        </button>
        <button className="nav-btn" type="button" onClick={() => goToPage(1)}>
          <span className="nav-dot" />
          <span>Oggi</span>
        </button>
      </nav>

      {sidebarTargetKey !== null && (
        <AddItemSidebar
          key={`${sidebarTargetKey}:${sidebarItem?.id ?? 'new'}`}
          open
          targetKey={sidebarTargetKey}
          item={sidebarItem}
          months={months}
          onClose={closeSidebar}
          onSave={saveSidebarItem}
        />
      )}
      {ideasOpen && (
        <IdeasModal
          item={ideasItem}
          onClose={() => {
            setIdeasOpen(false)
            setIdeasItem(null)
          }}
          onSave={saveIdeas}
        />
      )}
      {settingsOpen && (
        <SettingsModal
          open
          cap={state.cap}
          items={state.items}
          onClose={() => setSettingsOpen(false)}
          onSave={(cap) => {
            setState((current) => ({ ...current, cap }))
            setSettingsOpen(false)
          }}
        />
      )}
      {syncOpen && (
          <SyncModal
              open
              busy={!syncReady || syncStatus === 'syncing'}
              configured={syncConfigured}
              statusText={syncStatusText}
              statusClass={syncStatusClass}
              onClose={() => setSyncOpen(false)}
              onSync={(code) => void handleManualPull(code)}
              onLogout={() => void handleLogout()}
          />
      )}
    </div>
  )
}

export default App
