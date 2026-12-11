/**
 * Adapters for Claude artifacts.
 *
 * `artifactInterface` runs the Asas Virtuais Interface on an artifact's own database (the `db` capability): rows are
 * shared by everyone who opens the artifact, survive reloads and republishes, and arrive live through `live()`.
 * `browserInterface` keeps the rows in the viewer's browser, for a view that has no database (signed out, a preview).
 *
 * Both are the raw database interface of `app/db.ts`: the table middleware and the forms stay the same, and so does
 * everything else when the artifact becomes a full-stack app and `app/db.ts` moves to Prisma, Postgres or Firestore.
 */
import type { DatabaseSchema, DatabaseReadable, DatabaseWritable, InterfaceImplementation, Query, TableInterface } from './interface'

/** Over a whole database schema, `asasvirtuaisInterface` only types the implementation; this does the same. */
/** The raw interface also takes the fields the middleware sets on the server (owner, timestamps). */
type RawWritable<D extends DatabaseSchema> = DatabaseWritable<D> & Record<string, unknown>
const typed = <D extends DatabaseSchema>(_schema: D, implementation: InterfaceImplementation<DatabaseReadable<D>, RawWritable<D>>) =>
  implementation as TableInterface<DatabaseReadable<D>, RawWritable<D>>

type Row = Record<string, any> & { id: string }

/** The parts of the artifact `db` capability the adapter uses (`await claude.use('db')`). */
export interface ArtifactStore {
  collection(path: string): ArtifactCollection
}
interface ArtifactSnapshot { id: string, exists: boolean, data(): Record<string, unknown> | undefined }
interface ArtifactDocument {
  id: string
  get(): Promise<ArtifactSnapshot>
  set(data: Record<string, unknown>): Promise<void>
  update(data: Record<string, unknown>): Promise<void>
  delete(): Promise<void>
}
interface ArtifactQuery {
  where(field: string, op: string, value: unknown): ArtifactQuery
  get(): Promise<{ docs: ArtifactSnapshot[] }>
  onSnapshot(
    next: (snap: { docs: ArtifactSnapshot[], metadata?: { fromCache: boolean }, docChanges(): { type: 'added' | 'modified' | 'removed', doc: ArtifactSnapshot }[] }) => void,
    error?: (e: { code: string, message: string }) => void,
  ): () => void
}
interface ArtifactCollection extends ArtifactQuery {
  doc(id?: string): ArtifactDocument
}

export type ArtifactInterface<D extends DatabaseSchema> = TableInterface<DatabaseReadable<D>, RawWritable<D>> & {
  /** Follows a table: rows other viewers create, update or remove arrive in `set` and `unset`. Returns the unsubscribe. */
  live(table: string, signals: LiveSignals): () => void
  /** 'artifact' when the database answers, 'browser' when the view has none and the fallback serves. */
  mode(): Promise<'artifact' | 'browser'>
}

export type LiveSignals = {
  set: (...rows: any[]) => void
  unset: (...rows: any[]) => void
  /** 'live' once the store confirmed the rows, 'offline' when it hasn't answered in 10 seconds, 'error' when it stopped. */
  status?: (status: 'live' | 'offline' | 'error', message?: string) => void
}

export type ArtifactOptions = {
  /** The collection of a table. Defaults to the table name. Collection paths have an odd number of segments. */
  path?: (table: string) => string
  /** What serves the methods when the view has no database. Defaults to `browserInterface(schema)`. */
  fallback?: TableInterface<any, any>
}

/**
 * The raw interface over an artifact's database. `store` is `claude.use('db')`, awaited or not: methods wait for it.
 *
 * ```ts
 * // app/db.ts
 * export const db = artifactInterface(schema, claude.use('db'))
 * ```
 */
export function artifactInterface<D extends DatabaseSchema>(
  schema: D,
  store: ArtifactStore | null | Promise<ArtifactStore | null>,
  options: ArtifactOptions = {},
): ArtifactInterface<D> {
  const path = options.path ?? ((table: string) => table)
  const fallback = options.fallback ?? browserInterface(schema)
  const ready = Promise.resolve(store).catch(() => null)
  const collection = async (table?: string) => {
    if (!table) throw new Error('Missing table')
    if (!(table in schema)) throw new Error(`Unknown table: ${table}`)
    const db = await ready
    return db ? db.collection(path(table)) : null
  }
  const read = (snap: ArtifactSnapshot): Row => ({ ...(snap.data() as Record<string, any>), id: snap.id })
  const found = async (doc: ArtifactDocument) => {
    const snap = await doc.get()
    if (!snap.exists) throw new Error('Not found')
    return read(snap)
  }

  const db = typed(schema, {
    find: async (props) => {
      const rows = await collection(props.table)
      if (!rows) return fallback.find(props)
      return found(rows.doc(props.id))
    },
    list: async (props) => {
      const rows = await collection(props.table)
      if (!rows) return fallback.list(props)
      // Field matches run in the store; operators, sorting and paging run here, on what it returned.
      let scoped: ArtifactQuery = rows
      for (const [field, value] of Object.entries(props.query ?? {}))
        if (!field.startsWith('$') && isPlain(value)) scoped = scoped.where(field, '==', value)
      const { docs } = await scoped.get()
      return query(docs.map(read), props.query)
    },
    create: async (props) => {
      const rows = await collection(props.table)
      if (!rows) return fallback.create(props)
      const doc = rows.doc()
      const data = { ...(props.data as Record<string, unknown>) }
      delete data.id
      await doc.set(data)
      return { ...data, id: doc.id }
    },
    update: async (props) => {
      const rows = await collection(props.table)
      if (!rows) return fallback.update(props)
      const doc = rows.doc(props.id)
      const data = { ...(props.data as Record<string, unknown>) }
      delete data.id
      await doc.update(data)
      return found(doc)
    },
    remove: async (props) => {
      const rows = await collection(props.table)
      if (!rows) return fallback.remove(props)
      const doc = rows.doc(props.id)
      const row = await found(doc)
      await doc.delete()
      return row
    },
  })

  return {
    ...db,
    mode: async () => (await ready) ? 'artifact' : 'browser',
    live(table, { set, unset, status }) {
      let stop: (() => void) | undefined
      let stopped = false
      const timer = setTimeout(() => status?.('offline'), 10_000)
      collection(table).then(rows => {
        if (stopped) return
        if (!rows) { clearTimeout(timer); fallback.list({ table }).then(all => set(...all)); return }
        stop = rows.onSnapshot(snap => {
          if (snap.metadata?.fromCache === false) { clearTimeout(timer); status?.('live') }
          const changes = snap.docChanges()
          const changed = changes.filter(change => change.type !== 'removed').map(change => read(change.doc))
          const removed = changes.filter(change => change.type === 'removed').map(change => read(change.doc))
          if (changed.length) set(...changed)
          if (removed.length) unset(...removed)
        }, error => { clearTimeout(timer); status?.('error', error.message) })
      })
      return () => { stopped = true; clearTimeout(timer); stop?.() }
    },
  }
}

/**
 * The raw interface over the viewer's browser: rows kept in `localStorage` (in memory where it's refused), one key per
 * table. `seed` gives a table its first rows, the first time it's read in this browser.
 */
export function browserInterface<D extends DatabaseSchema>(schema: D, options: { key?: string, seed?: Partial<Record<keyof D, Row[]>> } = {}) {
  const key = (table: string) => `${options.key ?? 'asasvirtuais'}:${table}`
  const memory: Record<string, Record<string, Row>> = {}
  const load = (table?: string): Record<string, Row> => {
    if (!table) throw new Error('Missing table')
    if (!(table in schema)) throw new Error(`Unknown table: ${table}`)
    if (memory[table]) return memory[table]
    let stored: Record<string, Row> | undefined
    try { stored = JSON.parse(localStorage.getItem(key(table)) ?? 'null') ?? undefined } catch { }
    memory[table] = stored ?? Object.fromEntries((options.seed?.[table] ?? []).map(row => [row.id, row]))
    return memory[table]
  }
  const save = (table: string) => {
    try { localStorage.setItem(key(table), JSON.stringify(memory[table])) } catch { }
  }
  const get = (table: string | undefined, id: string) => {
    const row = load(table)[id]
    if (!row) throw new Error('Not found')
    return row
  }
  return typed(schema, {
    find: async ({ table, id }) => get(table, id),
    list: async ({ table, query: q }) => query(Object.values(load(table)), q),
    create: async ({ table, data }) => {
      const row = { ...(data as Record<string, unknown>), id: newId() }
      load(table)[row.id] = row
      save(table!)
      return row
    },
    update: async ({ table, id, data }) => {
      const row = { ...get(table, id), ...(data as Record<string, unknown>), id }
      load(table)[id] = row
      save(table!)
      return row
    },
    remove: async ({ table, id }) => {
      const row = get(table, id)
      delete load(table)[id]
      save(table!)
      return row
    },
  })
}

/** Runs a query on rows in memory: field matches, `$ne $lt $lte $gt $gte $in $nin $or $and`, then `$sort $skip $limit $select`. */
export function query<T extends Record<string, any>>(rows: T[], q: Query<T> = {} as Query<T>): T[] {
  let result = rows.filter(row => matches(row, q))
  const sort = q.$sort as Record<string, 1 | -1> | undefined
  if (sort) {
    const keys = Object.entries(sort)
    result = [...result].sort((a, b) => {
      for (const [field, direction] of keys) {
        const order = compare(a[field], b[field])
        if (order) return order * direction
      }
      return 0
    })
  }
  if (q.$skip) result = result.slice(q.$skip)
  if (q.$limit !== undefined) result = result.slice(0, q.$limit)
  const select = q.$select as string[] | undefined
  if (select) result = result.map(row => Object.fromEntries(['id', ...select].filter(f => f in row).map(f => [f, row[f]])) as T)
  return result
}

export function matches(row: Record<string, any>, q: Record<string, any> = {}): boolean {
  for (const [field, condition] of Object.entries(q)) {
    if (field === '$or') { if (!(condition as any[]).some(sub => matches(row, sub))) return false; continue }
    if (field === '$and') { if (!(condition as any[]).every(sub => matches(row, sub))) return false; continue }
    if (field.startsWith('$')) continue
    const value = row[field]
    if (isPlain(condition)) { if (value !== condition) return false; continue }
    for (const [op, operand] of Object.entries(condition as Record<string, any>)) {
      const ok =
        op === '$ne' ? value !== operand :
        op === '$lt' ? compare(value, operand) < 0 :
        op === '$lte' ? compare(value, operand) <= 0 :
        op === '$gt' ? compare(value, operand) > 0 :
        op === '$gte' ? compare(value, operand) >= 0 :
        op === '$in' ? (operand as any[]).includes(value) :
        op === '$nin' ? !(operand as any[]).includes(value) :
        false
      if (!ok) return false
    }
  }
  return true
}

function isPlain(value: unknown) {
  return value === null || typeof value !== 'object' || value instanceof Date
}

function compare(a: any, b: any) {
  if (a === b) return 0
  if (a === undefined || a === null) return 1
  if (b === undefined || b === null) return -1
  return a < b ? -1 : 1
}

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)
}
