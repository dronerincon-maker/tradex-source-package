/**
 * Source lifecycle CLI (service role; run from a controlled machine, never from the app).
 *
 *   pnpm oracle:ingest register --key firm-rules-topstep --title "Topstep rules" --domain firm_rules --authority primary --file ./captures/topstep.md --url https://... --critical --review-days 7 --modes RULES
 *   pnpm oracle:ingest ingest  --version <uuid> --file ./captures/topstep.md
 *   pnpm oracle:ingest approve --version <uuid> --reviewer <clerk_user_id> --rationale "Compared with source page on 2026-09-15" --role compliance
 *   pnpm oracle:ingest list
 */
import './_env'
import { resolve } from 'node:path'
import { approveVersion, ensureSystemUsers, ingestVersion, registerSource, service } from './lib'

async function main() {

  const args = process.argv.slice(2)
  const cmd = args[0]
  const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined }
  const flag = (name: string) => args.includes(`--${name}`)
  const sb = service()
  await ensureSystemUsers(sb)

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
  } else if (cmd === 'approve') {
    const clerkId = opt('reviewer')!
    const { data: reviewerId } = await sb.rpc('actor_id_for_subject', { p_subject: clerkId })
    await sb.from('users').upsert({ id: reviewerId, clerk_user_id: clerkId }, { onConflict: 'clerk_user_id' })
    await approveVersion(sb, opt('version')!, reviewerId, opt('rationale') || 'Approved via CLI', opt('role') || 'compliance')
    console.log('approved', opt('version'))
  } else if (cmd === 'list') {
    const { data } = await sb.from('source_versions').select('id,status,version_label,critical,synthetic,review_by,source_documents(canonical_key,title,domain)').order('created_at', { ascending: false }).limit(100)
    for (const v of data || []) {
      const d = v.source_documents as unknown as { canonical_key: string; domain: string }
      console.log(`${v.status.padEnd(10)} ${v.id}  ${d?.domain?.padEnd(11)} ${d?.canonical_key} @${v.version_label}${v.critical ? ' critical' : ''}${v.synthetic ? ' synthetic' : ''}${v.review_by ? ` review_by=${v.review_by.slice(0, 10)}` : ''}`)
    }
  } else {
    console.error('usage: register | ingest | approve | list'); process.exit(1)
  }

}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1) })
