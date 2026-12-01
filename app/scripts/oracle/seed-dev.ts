/**
 * Seeds a development Supabase project with everything Prop Oracle needs to
 * answer: the default tenant, the first-party corpus (staged for review), the product
 * offers, the six supported/pending firms, and the synthetic source fixture (unapproved).
 *
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY.
 * Optional: ORACLE_OWNER_CLERK_USER_ID (promoted to tenant owner).
 *
 *   npm run oracle:seed:dev
 */
import './_env'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { ensureSystemUsers, ingestVersion, registerSource, service, SYSTEM_REVIEWER_ID } from './lib'
import { DEFAULT_TENANT_SLUG } from '../../lib/oracle/membership'

async function main() {

  const target = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '')
  if (process.env.NODE_ENV === 'production' || process.env.ORACLE_ENVIRONMENT !== 'development' || !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) {
    throw new Error('Development seed is restricted to an explicitly configured local development database. Hosted projects require independent source review.')
  }
  const sb = service()
  const corpus = resolve(process.cwd(), 'corpus')
  const day = 24 * 3600 * 1000
  const iso = (offsetDays: number) => new Date(Date.now() + offsetDays * day).toISOString()

  await ensureSystemUsers(sb)

  // ---- tenant ----
  const { data: tenant, error: tError } = await sb.from('tenants').upsert({ slug: DEFAULT_TENANT_SLUG, name: 'TradeX Labs members', status: 'active' }, { onConflict: 'slug' }).select('id,slug').single()
  if (tError || !tenant) throw new Error(`tenant: ${tError?.message}`)
  console.log('tenant', tenant.slug, tenant.id)

  const ownerClerkId = process.env.ORACLE_OWNER_CLERK_USER_ID?.trim()
  if (ownerClerkId) {
    const { data: ownerId } = await sb.rpc('actor_id_for_subject', { p_subject: ownerClerkId })
    await sb.from('users').upsert({ id: ownerId, clerk_user_id: ownerClerkId, display_name: 'Owner' }, { onConflict: 'clerk_user_id' })
    await sb.from('tenant_memberships').upsert({ tenant_id: tenant.id, user_id: ownerId, role: 'owner', status: 'active', joined_at: new Date().toISOString() }, { onConflict: 'tenant_id,user_id' })
    console.log('owner membership for', ownerClerkId)
  }

  // ---- corpus ----
  type Doc = { key: string; file: string; title: string; domain: string; authority: 'primary' | 'secondary' | 'synthetic'; critical: boolean; modes: string[]; reviewBy: string | null; synthetic?: boolean; sensitivity?: 'public' | 'internal' }
  const docs: Doc[] = [
    { key: 'tradex-offer-ladder', file: 'product-offer-ladder.md', title: 'TradeX Labs offer ladder (26 Aug 2026)', domain: 'product', authority: 'primary', critical: true, modes: ['CSM'], reviewBy: iso(30) },
    { key: 'tradex-backtest-evidence', file: 'evidence-backtests.md', title: 'Backtest evidence packages (NinjaTrader 8 / TradeStation exports)', domain: 'evidence', authority: 'primary', critical: true, modes: ['CSM', 'EDUCATION'], reviewBy: iso(90) },
    { key: 'workspace-guide', file: 'onboarding-workspace-guide.md', title: 'TradeX workspace guide', domain: 'onboarding', authority: 'primary', critical: false, modes: ['CSM'], reviewBy: null },
    { key: 'academy-playbook', file: 'education-academy-playbook.md', title: 'TradeX Academy · Prop firm playbook', domain: 'education', authority: 'secondary', critical: false, modes: ['EDUCATION', 'CSM'], reviewBy: null },
    { key: 'academy-firm', file: 'education-academy-firm.md', title: 'TradeX Academy · Firm paths', domain: 'education', authority: 'secondary', critical: false, modes: ['EDUCATION', 'RULES'], reviewBy: null },
    { key: 'academy-algo', file: 'education-academy-algo.md', title: 'TradeX Academy · Algorithms', domain: 'education', authority: 'secondary', critical: false, modes: ['EDUCATION', 'CSM'], reviewBy: null },
    { key: 'academy-risk', file: 'education-academy-risk.md', title: 'TradeX Academy · Risk', domain: 'education', authority: 'secondary', critical: false, modes: ['EDUCATION'], reviewBy: null },
    { key: 'academy-roadmap', file: 'education-academy-roadmap.md', title: 'TradeX Academy · Roadmap', domain: 'education', authority: 'secondary', critical: false, modes: ['EDUCATION', 'CSM'], reviewBy: null },
    { key: 'synthetic-firm-rules', file: 'synthetic-firm-rules.md', title: 'Synthetic Firm Rule Fixture', domain: 'firm_rules', authority: 'synthetic', critical: true, modes: ['RULES'], reviewBy: iso(365), synthetic: true, sensitivity: 'internal' },
  ]
  const versionIds: Record<string, string> = {}
  for (const d of docs) {
    const file = resolve(corpus, d.file)
    if (!existsSync(file)) { console.warn('skip missing', d.file); continue }
    const reg = await registerSource(sb, { tenantId: null, canonicalKey: d.key, title: d.title, domain: d.domain, authority: d.authority, sensitivity: d.sensitivity ?? 'public', versionLabel: '2026-09-15', filePath: file, effectiveFrom: iso(-1), reviewBy: d.reviewBy, allowedModes: d.modes, critical: d.critical, synthetic: d.synthetic ?? false, customerVisible: true })
    versionIds[d.key] = reg.versionId
    if (reg.existed && reg.status === 'approved') { console.log('unchanged', d.key); continue }
    const { chunks } = await ingestVersion(sb, reg.versionId, file)
    console.log('in_review', d.key, `${chunks} chunks`)
  }

  // ---- product offers (active requires an approved current source) ----
  // Source approval is an independent authenticated review, including development.
  const offerSource: string | undefined = undefined
  const offers = [
    { slug: 'orb', name: 'ORB', monthly_display_amount: 99, billing_interval: 'monthly', billed_amount: 99 },
    { slug: 'pivots', name: 'PIVOTS', monthly_display_amount: 199, billing_interval: 'monthly', billed_amount: 199 },
    { slug: 'orb-automated', name: 'ORB Automated', monthly_display_amount: 239, billing_interval: 'monthly', billed_amount: 239 },
    { slug: 'full-automation', name: 'Full Automation', monthly_display_amount: 299, billing_interval: 'monthly', billed_amount: 299 },
    { slug: 'tradex-pro', name: 'TradeX Pro', monthly_display_amount: 399, billing_interval: 'annual', billed_amount: 4788 },
  ]
  for (const o of offers) {
    const { error } = await sb.from('product_offers').upsert({ ...o, status: offerSource ? 'active' : 'draft', customer_visible: Boolean(offerSource), billing_currency: 'USD', effective_from: '2026-08-26T00:00:00Z', source_version_id: offerSource ?? null, metadata: { checkout: 'whop', source: 'lib/offer.ts 2026-08-26' } }, { onConflict: 'slug' })
    if (error) throw new Error(`offer ${o.slug}: ${error.message}`)
  }
  await sb.from('product_offers').upsert({ slug: 'institutional', name: 'Institutional', status: 'unreleased', customer_visible: false, billing_currency: 'USD', billing_interval: 'one_time', billed_amount: 8000, metadata: { off_ladder: true } }, { onConflict: 'slug' })
  console.log('product offers upserted')

  // ---- firms: known names, no approved rule snapshot yet (status pending = not customer-visible) ----
  const firms = [['myfundedfutures', 'MyFundedFutures', 'myfundedfutures.com'], ['lucid', 'Lucid Trading', 'lucidtrading.com'], ['topstep', 'Topstep', 'topstep.com'], ['apex', 'Apex Trader Funding', 'apextraderfunding.com'], ['tradeify', 'Tradeify', 'tradeify.co'], ['take-profit-trader', 'Take Profit Trader', 'takeprofittrader.com'], ['synthetic-firm', 'Synthetic Firm (fixture)', null]]
  for (const [slug, name, domain] of firms) {
    const { error } = await sb.from('firms').upsert({ slug, name, official_domain: domain, status: slug === 'synthetic-firm' ? 'supported' : 'pending' }, { onConflict: 'slug' })
    if (error) throw new Error(`firm ${slug}: ${error.message}`)
  }
  console.log('firms upserted (real firms pending until a rule capture is approved)')

  console.log('Sources staged for independent review. No firm-rule snapshots were approved.')
  console.log('seed complete')

}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exit(1) })
