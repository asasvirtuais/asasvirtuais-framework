// The security model of an asasvirtuais app, tested the way an app wires it: a raw database, one table middleware
// built with `asasvirtuaisInterface`, and the `app/actions.ts` switch in front of it. Most tests here are negative:
// they check what a user must NOT be able to do.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { z } from 'zod'
import { asasvirtuaisInterface, type TableInterface } from '../packages/interface.ts'

// ─── The app under test ───────────────────────────────────────────────────────

const todoSchema = {
  readable: z.object({ id: z.string(), title: z.string(), done: z.boolean(), owner: z.string() }),
  writable: z.object({ title: z.string().min(1), done: z.boolean().default(false) }),
}
const database = { todos: todoSchema }

type Row = Record<string, any>

// app/db.ts: the raw interface, every table, no rules.
function memoryDb() {
  const tables: Record<string, Map<string, Row>> = {}
  let next = 0
  const rows = (table = '') => (tables[table] ??= new Map())
  return asasvirtuaisInterface(database, {
    find: async ({ table, id }) => rows(table).get(id),
    list: async ({ table }) => [...rows(table).values()],
    create: async ({ table, data }) => {
      const row = { ...data, id: String(++next) }
      rows(table).set(row.id, row)
      return row
    },
    update: async ({ table, id, data }) => {
      const row = { ...rows(table).get(id), ...data }
      rows(table).set(id, row)
      return row
    },
    remove: async ({ table, id }) => {
      const row = rows(table).get(id)
      rows(table).delete(id)
      return row
    },
  })
}

// packages/todos/middleware.ts: the one secured door of the table.
function todosMiddleware(db: TableInterface<any, any>, user: () => string | null) {
  const signedIn = () => {
    const id = user()
    if (!id) throw new Error('Unauthorized')
    return id
  }
  const own = async (table: string | undefined, id: string) => {
    const row = await db.find({ table, id })
    if (!row) throw new Error('Not found')
    if (row.owner !== signedIn()) throw new Error('Forbidden')
    return row
  }
  return asasvirtuaisInterface(todoSchema, {
    find: async props => own(props.table, props.id),
    list: async props => { const me = signedIn(); return (await db.list(props)).filter(row => row.owner === me) },
    create: async props => db.create({ ...props, data: { ...props.data, owner: signedIn() } }),
    update: async props => { await own(props.table, props.id); return db.update(props) },
    remove: async props => { await own(props.table, props.id); return db.remove(props) },
  })
}

// app/actions.ts: the app's own switch refuses tables it doesn't list.
function app() {
  const session = { user: 'alice' as string | null }
  const db = memoryDb()
  const todos = todosMiddleware(db, () => session.user)
  function middleware(table?: string): TableInterface<any, any> {
    switch (table) {
      case 'todos': return todos
      default: throw new Error(`Unknown table: ${table}`)
    }
  }
  const actions = {
    find: (props: any) => middleware(props.table).find(props),
    list: (props: any) => middleware(props.table).list(props),
    create: (props: any) => middleware(props.table).create(props),
    update: (props: any) => middleware(props.table).update(props),
    remove: (props: any) => middleware(props.table).remove(props),
  }
  return { session, db, actions }
}

// ─── Tables missing from the app's switch ─────────────────────────────────────

test('a table missing from the switch is refused, for every method', async () => {
  const { actions } = app()
  for (const op of ['find', 'list', 'create', 'update', 'remove'] as const)
    assert.throws(() => actions[op]({ table: 'users', id: '1', data: {} }), /Unknown table: users/)
  assert.throws(() => actions.list({}), /Unknown table: undefined/)
})

// ─── Authorization in the middleware ──────────────────────────────────────────

test('a signed-out user can neither read nor write', async () => {
  const { session, actions } = app()
  session.user = null
  await assert.rejects(actions.create({ table: 'todos', data: { title: 'x' } }), /Unauthorized/)
  await assert.rejects(actions.list({ table: 'todos' }), /Unauthorized/)
})

test("a user can't read, change or delete another user's rows", async () => {
  const { session, actions } = app()
  const todo = await actions.create({ table: 'todos', data: { title: "Alice's" } })
  session.user = 'mallory'
  await assert.rejects(actions.find({ table: 'todos', id: todo.id }), /Forbidden/)
  await assert.rejects(actions.update({ table: 'todos', id: todo.id, data: { done: true } }), /Forbidden/)
  await assert.rejects(actions.remove({ table: 'todos', id: todo.id }), /Forbidden/)
  assert.deepEqual(await actions.list({ table: 'todos' }), [])
})

// ─── The writable schema, enforced at runtime ─────────────────────────────────

test("fields outside the writable schema never reach the database on create", async () => {
  const { actions, db } = app()
  const todo = await actions.create({ table: 'todos', data: { title: 'x', owner: 'mallory', id: '999', admin: true } })
  const stored = await db.find({ table: 'todos', id: todo.id })
  assert.equal(stored.owner, 'alice')
  assert.notEqual(stored.id, '999')
  assert.equal('admin' in stored, false)
})

test("an update can't move a row to another owner", async () => {
  const { actions, db } = app()
  const todo = await actions.create({ table: 'todos', data: { title: 'x' } })
  await actions.update({ table: 'todos', id: todo.id, data: { owner: 'mallory', done: true } })
  const stored = await db.find({ table: 'todos', id: todo.id })
  assert.equal(stored.owner, 'alice')
  assert.equal(stored.done, true)
})

test('data that breaks the writable schema is refused before the middleware runs', async () => {
  const { actions, db } = app()
  await assert.rejects(actions.create({ table: 'todos', data: { title: '' } }), /Invalid data/)
  await assert.rejects(actions.create({ table: 'todos', data: { title: 42 } }), /Invalid data/)
  await assert.rejects(actions.create({ table: 'todos', data: null }), /Invalid data/)
  const todo = await actions.create({ table: 'todos', data: { title: 'x' } })
  await assert.rejects(actions.update({ table: 'todos', id: todo.id, data: { done: 'yes' } }), /Invalid data/)
  assert.equal((await db.list({ table: 'todos' })).length, 1)
})

test('an update keeps the fields it was not sent: defaults never overwrite stored values', async () => {
  const { actions, db } = app()
  const todo = await actions.create({ table: 'todos', data: { title: 'x', done: true } })
  await actions.update({ table: 'todos', id: todo.id, data: { title: 'y' } })
  const stored = await db.find({ table: 'todos', id: todo.id })
  assert.equal(stored.title, 'y')
  assert.equal(stored.done, true)
})

test('create applies the defaults of the writable schema', async () => {
  const { actions } = app()
  const todo = await actions.create({ table: 'todos', data: { title: 'x' } })
  assert.equal(todo.done, false)
})

test('the database interface is passed through untouched: adapters receive server-set fields', async () => {
  const db = memoryDb()
  const row = await db.create({ table: 'todos', data: { title: 'x', done: false, owner: 'server' } as any })
  assert.equal(row.owner, 'server')
})
