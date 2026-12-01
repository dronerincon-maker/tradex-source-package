/**
 * Source lifecycle CLI (service role; run from a controlled machine, never from the app).
 *
 *   npm run oracle:ingest -- register --key firm-rules-topstep --title "Topstep rules" --domain firm_rules --authority primary --file ./captures/topstep.md --url https://... --critical --review-days 7 --modes RULES
 *   npm run oracle:ingest -- ingest  --version <uuid> --file ./captures/topstep.md
 *   npm run oracle:ingest -- list
 */
import './_env'
import { resolve } from 'node:path'
import { ensureSystemUsers, ingestVersion, registerSource, service } from './lib'

async function main() {

  const args = process.argv.slice(2)
  const cmd = args[0]
  const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined }
  const flag = (name: string) => args.includes(`--${name}`)
  if (cmd === 'approve') throw new Error('Approval requires the signed-in reviewer through POST /api/oracle/admin/sources. A service-role CLI must not impersonate a reviewer.')
  const sb = service()
  if (cmd === 'register') await ensureSystemUsers(sb)

  if (cmd === 'register') {
    const file = resolve(opt('file')!)
    const days = Number(opt('review-days') || 0)
    const reg = await registerSource(sb, {
      tenantId: opt('tenant') || null, canonicalKey: opt('key')!, title: opt('title')!, domain: opt('domain')!, authority: (opt('authority') as 'primary') || 'primary', sensitivity: (opt('sensitivity') as 'public') || 'public',
      versionLabel: opt('label') || new Date().toISOString().slice(0, 10), filePath: file, sourceUrl: opt('url') || null, effectiveFrom: opt('effective-from') || new Date().toISOString(),
      reviewBy: days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null, allowedModes: (opt('modes') || 'CSM,RULES,EDUCATION').split(','), critical: flag('critical'), synthetic: flag('synthetic'), customerVisible: !flag('internal'),
    })
    console.log(JSON.stringify(reg, null, 2))
  } else if (cmd === 'ingest') {
    console.log(JSON.stringify(await ingestVersion(sb, opt('version')!, resolve(opt('file')!)), null, 2))
  } else if (cmd === 'list') {
    const { data, error } = await sb.from('source_versions').select('id,status,version_label,critical,synthetic,review_by,source_documents(canonical_key,title,domain)').order('created_at', { ascending: false }).limit(100)
    if (error) throw new Error(error.message)
    for (const v of data || []) {
      const d = v.source_documents as unknown as { canonical_key: string; domain: string }
      console.log(`${v.status.padEnd(10)} ${v.id}  ${d?.domain?.padEnd(11)} ${d?.canonical_key} @${v.version_label}${v.critical ? ' critical' : ''}${v.synthetic ? ' synthetic' : ''}${v.review_by ? ` review_by=${v.review_by.slice(0, 10)}` : ''}`)
    }
  } else {
    console.error('usage: register | ingest | list (approval uses the authenticated staff API)'); process.exit(1)
  }

}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1) })
