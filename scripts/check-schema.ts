// Pre-deploy check: stops the build if the database is missing a column the
// app needs. npm runs it before every `npm run build` (the "prebuild" script),
// on Vercel and locally.
//
// Why: migrations are run by hand in the Supabase SQL Editor, and production
// shares this database. A migration that was never run used to break the live
// site the moment the code that needed it was deployed. Now the deploy fails
// instead, and the site that's already live keeps working.

import { REQUIRED_COLUMNS, REQUIRED_FUNCTIONS } from '../lib/schema.ts'
import { checkSchema } from '../lib/schemaCheck.ts'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!url || !key) {
  console.error(
    'Schema check: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set.\n' +
      'Locally they come from .env.local; on Vercel, from the project\'s environment variables.',
  )
  process.exit(1)
}

const results = await checkSchema(url, key, REQUIRED_COLUMNS, fetch, REQUIRED_FUNCTIONS)
const missing = results.filter((r) => r.status === 'missing')
const unknown = results.filter((r) => r.status === 'unknown')

if (missing.length > 0) {
  console.error('Schema check failed: the database is missing columns or functions the app needs:\n')
  for (const r of missing) console.error(`  - ${r.table}.${r.column}`)
  console.error(
    '\nFind the migration in supabase/migrations/ that adds each one, run it in the\n' +
      'Supabase dashboard (SQL Editor), then build or redeploy again.',
  )
  process.exit(1)
}

if (unknown.length > 0) {
  console.error("Schema check failed: couldn't reach Supabase to check the database.\n")
  for (const r of unknown) console.error(`  - ${r.table}.${r.column}: ${r.reason}`)
  console.error('\nThis is not a missing migration. Check that Supabase is up, then try again.')
  process.exit(1)
}

console.log(`Schema check passed: all ${results.length} columns and functions the app needs exist.`)
