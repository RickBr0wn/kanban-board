import type { Table } from './schema.ts'

// Asks Supabase whether each column the app needs exists.
//
// Each column gets its own small request, `GET /rest/v1/<table>?select=<column>&limit=0`.
// Supabase answers a request for a column that doesn't exist with an error that
// names it, so one request per column means every missing column is reported,
// not just the first. `limit=0` means no rows are sent back either way.

export type ColumnResult =
  | { table: string; column: string; status: 'present' }
  | { table: string; column: string; status: 'missing' }
  | { table: string; column: string; status: 'unknown'; reason: string }

// Postgres and PostgREST error codes that mean "this isn't in the database".
const NOT_FOUND_CODES = new Set([
  '42703', // undefined column
  '42P01', // undefined table
  'PGRST205', // table not found in the schema cache
  'PGRST202', // function not found in the schema cache
])

// "Permission denied": the function exists, the check's key just can't use it.
const PERMISSION_DENIED = '42501'

export async function checkColumn(
  baseUrl: string,
  apiKey: string,
  table: string,
  column: string,
  fetchFn: typeof fetch = fetch,
): Promise<ColumnResult> {
  const url = `${baseUrl.replace(/\/$/, '')}/rest/v1/${table}?select=${encodeURIComponent(column)}&limit=0`
  let response: Response
  try {
    response = await fetchFn(url, { headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}` } })
  } catch (err) {
    return { table, column, status: 'unknown', reason: err instanceof Error ? err.message : String(err) }
  }
  if (response.ok) return { table, column, status: 'present' }

  const body: unknown = await response.json().catch(() => null)
  const code = body && typeof body === 'object' && 'code' in body ? String(body.code) : null
  if (code && NOT_FOUND_CODES.has(code)) return { table, column, status: 'missing' }

  const message = body && typeof body === 'object' && 'message' in body ? String(body.message) : ''
  return { table, column, status: 'unknown', reason: `HTTP ${response.status}${message ? `: ${message}` : ''}` }
}

/**
 * Asks whether a database function exists, by calling it with `args`.
 * Reported like a column, as `function.<name>`. The args must make the call
 * change nothing.
 */
export async function checkFunction(
  baseUrl: string,
  apiKey: string,
  name: string,
  args: Record<string, unknown>,
  fetchFn: typeof fetch = fetch,
): Promise<ColumnResult> {
  const table = 'function'
  const url = `${baseUrl.replace(/\/$/, '')}/rest/v1/rpc/${encodeURIComponent(name)}`
  let response: Response
  try {
    response = await fetchFn(url, {
      method: 'POST',
      headers: { apikey: apiKey, Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    })
  } catch (err) {
    return { table, column: name, status: 'unknown', reason: err instanceof Error ? err.message : String(err) }
  }
  if (response.ok) return { table, column: name, status: 'present' }

  const body: unknown = await response.json().catch(() => null)
  const code = body && typeof body === 'object' && 'code' in body ? String(body.code) : null
  if (code === PERMISSION_DENIED) return { table, column: name, status: 'present' }
  if (code && NOT_FOUND_CODES.has(code)) return { table, column: name, status: 'missing' }

  const message = body && typeof body === 'object' && 'message' in body ? String(body.message) : ''
  return { table, column: name, status: 'unknown', reason: `HTTP ${response.status}${message ? `: ${message}` : ''}` }
}

/** Checks every column in `required`, and every function in `functions`, all at once. */
export function checkSchema(
  baseUrl: string,
  apiKey: string,
  required: Record<Table, readonly string[]>,
  fetchFn: typeof fetch = fetch,
  functions: Record<string, Record<string, unknown>> = {},
): Promise<ColumnResult[]> {
  const checks = [
    ...Object.entries(required).flatMap(([table, columns]) =>
      columns.map((column) => checkColumn(baseUrl, apiKey, table, column, fetchFn)),
    ),
    ...Object.entries(functions).map(([name, args]) => checkFunction(baseUrl, apiKey, name, args, fetchFn)),
  ]
  return Promise.all(checks)
}
