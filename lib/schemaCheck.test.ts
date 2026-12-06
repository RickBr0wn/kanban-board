import { describe, expect, it } from 'vitest'
import { checkColumn, checkSchema } from './schemaCheck'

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
