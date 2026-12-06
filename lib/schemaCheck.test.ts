import { describe, expect, it } from 'vitest'
import { checkColumn, checkFunction, checkSchema } from './schemaCheck'

// A stand-in for Supabase: answers each column request from a fixed set of
// tables and columns, the way PostgREST does.
function fakeSupabase(tables: Record<string, string[]>): typeof fetch {
  return (async (input: string | URL | Request) => {
    const url = new URL(String(input))
    const table = url.pathname.split('/').pop()!
    const column = url.searchParams.get('select')!
    const json = (status: number, body: unknown) =>
      new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

    if (!(table in tables)) {
      return json(404, { code: 'PGRST205', message: `Could not find the table 'public.${table}'` })
    }
    if (!tables[table].includes(column)) {
      return json(400, { code: '42703', message: `column ${table}.${column} does not exist` })
    }
    return json(200, [])
  }) as typeof fetch
}

const URL_ = 'https://example.supabase.co'

describe('checkColumn', () => {
  const supabase = fakeSupabase({ columns: ['id', 'title'] })

  it('reports a column the database has as present', async () => {
    expect(await checkColumn(URL_, 'key', 'columns', 'title', supabase)).toEqual({
      table: 'columns', column: 'title', status: 'present',
    })
  })

  it('reports a column the database lacks as missing', async () => {
    expect(await checkColumn(URL_, 'key', 'columns', 'card_limit', supabase)).toEqual({
      table: 'columns', column: 'card_limit', status: 'missing',
    })
  })

  it('reports every column of a missing table as missing', async () => {
    expect((await checkColumn(URL_, 'key', 'cards', 'id', supabase)).status).toBe('missing')
  })

  it('tells an outage apart from a missing column', async () => {
    const down = (async () => new Response('Bad gateway', { status: 502 })) as unknown as typeof fetch
    expect(await checkColumn(URL_, 'key', 'columns', 'id', down)).toEqual({
      table: 'columns', column: 'id', status: 'unknown', reason: 'HTTP 502',
    })
  })

  it('tells a wrong key apart from a missing column', async () => {
    const badKey = (async () =>
      new Response(JSON.stringify({ message: 'Invalid API key' }), { status: 401 })) as unknown as typeof fetch
    expect(await checkColumn(URL_, 'key', 'columns', 'id', badKey)).toMatchObject({
      status: 'unknown', reason: 'HTTP 401: Invalid API key',
    })
  })

  it('reports a network failure as unknown', async () => {
    const offline = (async () => { throw new TypeError('fetch failed') }) as unknown as typeof fetch
    expect(await checkColumn(URL_, 'key', 'columns', 'id', offline)).toMatchObject({
      status: 'unknown', reason: 'fetch failed',
    })
  })
})

describe('checkSchema', () => {
  it('lists every missing column, not just the first, including a whole missing table', async () => {
    const supabase = fakeSupabase({ boards: ['id'], columns: ['id'], cards: ['id', 'title'] })
    const results = await checkSchema(URL_, 'key', {
      boards: ['id'],
      columns: ['id', 'card_limit'],
      cards: ['id', 'checklist', 'archived_at'],
      card_activity: ['id'],
    }, supabase)

    expect(results.filter((r) => r.status === 'missing').map((r) => `${r.table}.${r.column}`)).toEqual([
      'columns.card_limit', 'cards.checklist', 'cards.archived_at', 'card_activity.id',
    ])
  })
})

describe('checkFunction', () => {
  const answer = (status: number, body: unknown) =>
    (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch

  it('reports a function that runs as present', async () => {
    const ok = (async () => new Response(null, { status: 204 })) as unknown as typeof fetch
    expect((await checkFunction(URL_, 'key', 'set_card_positions', {}, ok)).status).toBe('present')
  })

  it('reports a function the database lacks as missing', async () => {
    const result = await checkFunction(URL_, 'key', 'set_card_positions', {}, answer(404, { code: 'PGRST202' }))
    expect(result).toEqual({ table: 'function', column: 'set_card_positions', status: 'missing' })
  })

  it('counts "permission denied" as present: the function is there', async () => {
    expect((await checkFunction(URL_, 'key', 'f', {}, answer(401, { code: '42501' }))).status).toBe('present')
  })

  it('calls the function with the given arguments', async () => {
    let sent: { url: string; body: unknown } | null = null
    const spy = (async (url: string, init: RequestInit) => {
      sent = { url, body: JSON.parse(String(init.body)) }
      return new Response(null, { status: 204 })
    }) as unknown as typeof fetch
    await checkFunction(URL_, 'key', 'set_card_positions', { p_card_ids: [] }, spy)
    expect(sent).toEqual({ url: `${URL_}/rest/v1/rpc/set_card_positions`, body: { p_card_ids: [] } })
  })
})
