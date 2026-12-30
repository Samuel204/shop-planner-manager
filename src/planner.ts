export interface IdeaProduct {
    title: string
    url: string | null
}

export interface PlannerItem {
    id: string
    title: string
    month: string
    purchased: boolean
    price?: number | null
    service?: string | null
    day?: number | null
    url?: string | null
    private?: boolean
    createdAt?: number
    returnedFrom?: string
    products?: IdeaProduct[]
    listTitle?: string
}

export interface PlannerState {
    cap: number
    items: PlannerItem[]
}

export const STORAGE_KEY = 'acquisti-planner-v1'
export const SYNC_STORAGE_KEY = 'acquisti-planner-sync-v1'
export const DEFAULT_MONTHLY_CAP = 3
export const GIST_FILENAME = 'acquisti-planner.json'

export function createInitialState(): PlannerState {
    return { cap: DEFAULT_MONTHLY_CAP, items: [] }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function isPlannerItem(value: unknown): value is PlannerItem {
    return (
        isRecord(value) &&
        typeof value.id === 'string' &&
        typeof value.title === 'string' &&
        typeof value.month === 'string' &&
        typeof value.purchased === 'boolean'
    )
}

export function isPlannerState(value: unknown): value is PlannerState {
    return (
        isRecord(value) &&
        typeof value.cap === 'number' &&
        Number.isFinite(value.cap) &&
        Array.isArray(value.items) &&
        value.items.every(isPlannerItem)
    )
}

export interface SyncConfig {
    token: string
    gistId: string
}

export function loadSyncConfig(storage?: Storage): SyncConfig {
    try {
        const raw = (storage ?? window.localStorage).getItem(SYNC_STORAGE_KEY)
        if (raw === null) return { token: '', gistId: '' }

        const parsed: unknown = JSON.parse(raw)
        if (
            isRecord(parsed) &&
            typeof parsed.token === 'string' &&
            typeof parsed.gistId === 'string'
        ) {
            return { token: parsed.token, gistId: parsed.gistId }
        }

        console.error('La configurazione di sincronizzazione non ha il formato previsto.')
    } catch (error) {
        console.error('Impossibile leggere la configurazione di sincronizzazione.', error)
    }

    return { token: '', gistId: '' }
}

export function saveSyncConfig(config: SyncConfig, storage?: Storage): void {
    ;(storage ?? window.localStorage).setItem(SYNC_STORAGE_KEY, JSON.stringify(config))
}

export function loadPlannerState(storage?: Storage): PlannerState {
    try {
        const raw = (storage ?? window.localStorage).getItem(STORAGE_KEY)
        if (raw === null) return createInitialState()

        const parsed: unknown = JSON.parse(raw)
        if (isPlannerState(parsed)) return parsed

        console.error('I dati salvati del planner non hanno il formato previsto.')
    } catch (error) {
        console.error('Impossibile leggere i dati salvati del planner.', error)
    }

    return createInitialState()
}

export function savePlannerState(
    state: PlannerState,
    storage?: Storage,
): void {
    ;(storage ?? window.localStorage).setItem(STORAGE_KEY, JSON.stringify(state))
}

export function monthKeys(count: number, from = new Date()): string[] {
    return Array.from({ length: count }, (_, index) => {
        const date = new Date(from.getFullYear(), from.getMonth() + index, 1)
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    })
}

export function monthLabel(key: string): string {
    const [year, month] = key.split('-').map(Number)
    return new Date(year, month - 1, 1).toLocaleDateString('it-IT', {
        month: 'long',
        year: 'numeric',
    })
}

export function activeItemsFor(
    items: PlannerItem[],
    month: string,
): PlannerItem[] {
    return items.filter((item) => item.month === month && !item.purchased)
}

export function monthTotal(items: PlannerItem[], month: string): number {
    return activeItemsFor(items, month).reduce(
        (total, item) => total + (Number(item.price) || 0),
        0,
    )
}

export function isMonthFull(
    items: PlannerItem[],
    month: string,
    cap: number,
): boolean {
    return activeItemsFor(items, month).length >= cap
}

export function maxRatesFor(month: string, months: string[]): number {
    const index = months.indexOf(month)
    return index < 0 ? 0 : months.length - 1 - index
}

export function monthsForRates(
    month: string,
    rates: number,
    months: string[],
): string[] {
    const index = months.indexOf(month)
    if (month === 'backlog' || index < 0) return [month]
    const boundedRates = Math.min(
        maxRatesFor(month, months),
        Math.max(0, Math.floor(rates)),
    )
    return months.slice(index, index + boundedRates + 1)
}

export function serviceUsage(items: PlannerItem[]): Array<[string, number]> {
    const seenGroups = new Set<string>()
    const counts = new Map<string, number>()

    for (const item of items) {
        if (!item.service || !item.month || item.month === 'backlog') continue
        const groupKey = `${item.service}::${item.createdAt ?? item.id}`
        if (seenGroups.has(groupKey)) continue
        seenGroups.add(groupKey)
        counts.set(item.service, (counts.get(item.service) ?? 0) + 1)
    }

    return [...counts.entries()].sort((a, b) => b[1] - a[1])
}

export function formatEuro(amount: number): string {
    return `€${amount.toLocaleString('it-IT', { maximumFractionDigits: 0 })}`
}

export function sweepExpiredMonths(
    items: PlannerItem[],
    currentMonth = monthKeys(1)[0],
): { items: PlannerItem[]; changed: boolean } {
    let changed = false
    const nextItems: PlannerItem[] = []

    for (const item of items) {
        const isScheduled = item.month !== 'backlog'

        if (isScheduled && item.purchased && item.month <= currentMonth) {
            changed = true
            continue
        }

        if (isScheduled && !item.purchased && item.month < currentMonth) {
            nextItems.push({
                ...item,
                returnedFrom: item.month,
                month: 'backlog',
            })
            changed = true
            continue
        }

        nextItems.push(item)
    }

    return { items: changed ? nextItems : items, changed }
}