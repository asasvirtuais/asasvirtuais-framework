// The artifact adapter, run on a stand-in for the artifact `db` capability, and its browser fallback.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { z } from 'zod'
import { artifactInterface, browserInterface, query } from '../packages/artifact.ts'

const cards = {
  readable: z.object({ id: z.string(), title: z.string(), lane: z.string(), at: z.number() }),
  writable: z.object({ title: z.string(), lane: z.string(), at: z.number() }),
}
const schema = { cards }

// A small in-memory store with the same surface as `await claude.use('db')`.
function fakeStore() {
  const collections: Record<string, Map<string, any>> = {}
  const listeners: Record<string, Set<(changes: any[]) => void>> = {}
  let next = 0
  const snap = (id: string, data: any) => ({ id, exists: data !== undefined, data: () => data })
  const notify = (path: string, type: string, id: string, data: any) =>
    listeners[path]?.forEach(fn => fn([{ type, doc: snap(id, data) }]))
  function collection(path: string, filters: [string, string, any][] = []): any {
    const rows = (collections[path] ??= new Map())
    return {
      where: (field: string, op: string, value: any) => collection(path, [...filters, [field, op, value]]),
      get: async () => ({ docs: [...rows].filter(([, d]) => filters.every(([f, , v]) => d[f] === v)).map(([id, d]) => snap(id, d)) }),
      onSnapshot: (nextFn: any) => {
        const fn = (changes: any[]) => nextFn({ docs: [], metadata: { fromCache: false }, docChanges: () => changes })
        ;(listeners[path] ??= new Set()).add(fn)
        fn([...rows].map(([id, d]) => ({ type: 'added', doc: snap(id, d) })))
        return () => listeners[path].delete(fn)
      },
      doc: (id = `d${++next}`) => ({
        id,
        get: async () => snap(id, rows.get(id)),
        set: async (data: any) => { const type = rows.has(id) ? 'modified' : 'added'; rows.set(id, data); notify(path, type, id, data) },
        update: async (data: any) => { if (!rows.has(id)) throw { code: 'invalid_argument' }; rows.set(id, { ...rows.get(id), ...data }); notify(path, 'modified', id, rows.get(id)) },
        delete: async () => { const d = rows.get(id); rows.delete(id); if (d) notify(path, 'removed', id, d) },
      }),
    }
  }
  return { collection: (path: string) => collection(path) }
}

test('create, find, update, list and remove go through the artifact store', async () => {
  const db = artifactInterface(schema, Promise.resolve(fakeStore()))
  assert.equal(await db.mode(), 'artifact')
  const a = await db.create({ table: 'cards', data: { title: 'A', lane: 'next', at: 2 } })
  const b = await db.create({ table: 'cards', data: { title: 'B', lane: 'done', at: 1 } })
  assert.deepEqual(await db.find({ table: 'cards', id: a.id }), a)
  const moved = await db.update({ table: 'cards', id: a.id, data: { lane: 'done' } })
  assert.equal(moved.lane, 'done')
  assert.equal(moved.title, 'A')
  const done = await db.list({ table: 'cards', query: { lane: 'done', $sort: { at: 1 } } })
  assert.deepEqual(done.map(r => r.title), ['B', 'A'])
  await db.remove({ table: 'cards', id: b.id })
  await assert.rejects(db.find({ table: 'cards', id: b.id }), /Not found/)
})

test('unknown tables are refused', async () => {
  const db = artifactInterface(schema, fakeStore())
  await assert.rejects(db.list({ table: 'users' }), /Unknown table/)
})

test('live() delivers other viewers\' writes as set and unset', async () => {
  const store = fakeStore()
  const mine = artifactInterface(schema, store)
  const theirs = artifactInterface(schema, store)
  const index: Record<string, any> = {}
  const stop = mine.live('cards', {
    set: (...rows) => rows.forEach(r => index[r.id] = r),
    unset: (...rows) => rows.forEach(r => delete index[r.id]),
  })
  await new Promise(r => setTimeout(r, 0))
  const row = await theirs.create({ table: 'cards', data: { title: 'Theirs', lane: 'next', at: 1 } })
  assert.equal(index[row.id].title, 'Theirs')
  await theirs.remove({ table: 'cards', id: row.id })
  assert.equal(index[row.id], undefined)
  stop()
})

test('a view without a database falls back to the browser', async () => {
  const db = artifactInterface(schema, Promise.resolve(null))
  assert.equal(await db.mode(), 'browser')
  const row = await db.create({ table: 'cards', data: { title: 'Local', lane: 'next', at: 1 } })
  assert.equal((await db.find({ table: 'cards', id: row.id })).title, 'Local')
})

test('queries: operators, $or, sort, skip, limit and select', () => {
  const rows = [1, 2, 3, 4, 5].map(n => ({ id: String(n), n, odd: n % 2 === 1 }))
  assert.deepEqual(query(rows, { n: { $gte: 2, $lt: 5 } }).map(r => r.n), [2, 3, 4])
  assert.deepEqual(query(rows, { $or: [{ n: 1 }, { n: { $in: [4, 5] } }] }).map(r => r.n), [1, 4, 5])
  assert.deepEqual(query(rows, { odd: true, $sort: { n: -1 }, $skip: 1, $limit: 1 }).map(r => r.n), [3])
  assert.deepEqual(query(rows, { n: { $nin: [1, 2, 3, 4] }, $select: ['n'] }), [{ id: '5', n: 5 }])
  assert.equal(browserInterface(schema) !== undefined, true)
})
