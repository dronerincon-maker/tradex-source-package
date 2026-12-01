import { config } from 'dotenv'
import { resolve } from 'node:path'
config({ path: resolve(process.cwd(), '.env.local') })
config({ path: resolve(process.cwd(), '.env') })

export function need(name: string): string {
  const v = process.env[name]?.trim()
  if (!v) { console.error(`Missing ${name}. See .env.example.`); process.exit(1) }
  return v
}
