// Offline PostgreSQL execution. Dependencies live in an isolated test runtime, not the app bundle.
import { createRequire } from 'node:module'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const runtime = process.env.ORACLE_TEST_RUNTIME || '/private/tmp/tradex-db-verification'
const require = createRequire(resolve(runtime, 'package.json'))
const { PGlite } = require('@electric-sql/pglite')
const { vector } = require('@electric-sql/pglite-pgvector')
const { pgcrypto } = require('@electric-sql/pglite/contrib/pgcrypto')
const { pg_trgm } = require('@electric-sql/pglite/contrib/pg_trgm')
const root = resolve(import.meta.dirname, '../..')
const bootstrap = `
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; grant usage on schema auth to authenticated, service_role;
create table auth.users(id uuid primary key, email text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
`
async function run(label, migrations) {
  const db = new PGlite({ extensions: { vector, pgcrypto, pg_trgm } })
  try {
    await db.exec(bootstrap)
    if (label.startsWith('restored')) await db.exec("insert into auth.users(id,email) values ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','demo@example.invalid')")
    for (const migration of migrations) {
      try { await db.exec(migration.sql) } catch (e) { throw new Error(`${label}: ${migration.name}: ${e.message}`) }
    }
    console.log(`${label}: ${migrations.length} migrations executed`)
    if (label.startsWith('restored')) {
      assert.equal((await db.query("select count(*)::int as count from app.users where id='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'")).rows[0].count, 1)
      await db.exec(`set role authenticated; select set_config('request.jwt.claims','{"sub":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","role":"authenticated"}',false);`)
      assert.equal((await db.query('select app.ensure_user() as id')).rows[0].id,'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa')
      await db.exec('reset role')
    }
    const unprotected = await db.query("select tablename from pg_tables where schemaname='app' and not rowsecurity")
    assert.deepEqual(unprotected.rows, [], 'All application tables must use RLS')
    await db.exec(`
      insert into app.users(id,clerk_user_id) values
      (app.actor_id_for_subject('user_test_a'),'user_test_a'),
      (app.actor_id_for_subject('user_test_b'),'user_test_b'),
      (app.actor_id_for_subject('user_reviewer'),'user_reviewer');
      insert into app.tenants(id,slug,name,status) values ('11111111-1111-4111-8111-111111111111','test-tenant','DEMO test tenant','active');
      insert into app.tenant_memberships(tenant_id,user_id,role,status) values
      ('11111111-1111-4111-8111-111111111111',app.actor_id_for_subject('user_test_a'),'member','active'),
      ('11111111-1111-4111-8111-111111111111',app.actor_id_for_subject('user_test_b'),'member','active'),
      ('11111111-1111-4111-8111-111111111111',app.actor_id_for_subject('user_reviewer'),'compliance','active');
      insert into app.workspace_state(user_id,data) values
      (app.actor_id_for_subject('user_test_a'),'{"owner":"a"}'),
      (app.actor_id_for_subject('user_test_b'),'{"owner":"b"}');
      set role authenticated;
      select set_config('request.jwt.claims','{"sub":"user_test_a","role":"authenticated"}',false);
    `)
    assert.equal((await db.query('select * from app.workspace_state')).rows.length,1)
    assert.equal((await db.query('select * from app.users')).rows.length,1)
    assert.equal((await db.query("update app.workspace_state set data='{}' where user_id=app.actor_id_for_subject('user_test_b') returning user_id")).rows.length,0)
    await assert.rejects(db.exec("insert into app.workspace_state(user_id,data) values (app.actor_id_for_subject('user_reviewer'),'{}')"),/row-level security/)
    await assert.rejects(db.exec("insert into app.tenant_memberships(tenant_id,user_id,role,status) values ('11111111-1111-4111-8111-111111111111',app.actor_id_for_subject('user_test_a'),'owner','active')"),/row-level security/)
    await db.exec(`reset role; insert into app.source_documents(id,canonical_key,title,domain,authority,sensitivity) values ('22222222-2222-4222-8222-222222222222','demo-test-source','DEMO test source','education','primary','public');
      insert into app.source_versions(id,document_id,version_label,media_type,content_sha256,created_by,status,customer_visible) values ('33333333-3333-4333-8333-333333333333','22222222-2222-4222-8222-222222222222','test','text/markdown',repeat('a',64),app.actor_id_for_subject('user_test_a'),'in_review',true);
      set role service_role; select set_config('request.jwt.claims','{}',false);`)
    await assert.rejects(db.exec("insert into app.source_approvals(source_version_id,decision,reviewer_user_id,review_role,rationale) values ('33333333-3333-4333-8333-333333333333','approve',app.actor_id_for_subject('user_reviewer'),'compliance','DEMO review rationale')"),/Authenticated source reviewer required/)
    await db.exec(`reset role; set role authenticated; select set_config('request.jwt.claims','{"sub":"user_reviewer","role":"authenticated"}',false);
      insert into app.source_approvals(source_version_id,decision,reviewer_user_id,review_role,rationale) values ('33333333-3333-4333-8333-333333333333','approve',app.actor_id_for_subject('user_reviewer'),'compliance','DEMO independent review');`)
    await assert.rejects(db.exec("update app.source_versions set status='approved',approved_at=now(),approved_by=app.actor_id_for_subject('user_reviewer') where id='33333333-3333-4333-8333-333333333333'"),/completed ingestion/)
    await db.exec(`reset role;
      insert into app.source_chunks(source_version_id,chunk_index,citation_id,heading_path,locator,content,token_count,embedding_model,embedding_dimensions,embedding) values
      ('33333333-3333-4333-8333-333333333333',0,'demo-citation','{}','DEMO test','DEMO educational content.',5,'text-embedding-3-small',1536,'[${Array(1536).fill(0).join(',')}]');
      insert into app.ingestion_jobs(source_version_id,status,finished_at,chunk_count) values ('33333333-3333-4333-8333-333333333333','succeeded',now(),1);
      set role authenticated; select set_config('request.jwt.claims','{"sub":"user_reviewer","role":"authenticated"}',false);
      update app.source_versions set status='approved',approved_at=now(),approved_by=app.actor_id_for_subject('user_reviewer') where id='33333333-3333-4333-8333-333333333333';
      select set_config('request.jwt.claims','{"sub":"user_test_a","role":"authenticated"}',false);`)
    assert.equal((await db.query('select * from app.source_chunks')).rows.length,1)
    await db.exec(`reset role; update app.source_versions set review_by=now()-interval '1 day';
      set role authenticated; select set_config('request.jwt.claims','{"sub":"user_test_a","role":"authenticated"}',false);`)
    assert.equal((await db.query('select * from app.source_chunks')).rows.length,0)
    await db.exec(`reset role; update app.tenant_memberships set status='suspended' where user_id=app.actor_id_for_subject('user_test_a');
      set role authenticated; select set_config('request.jwt.claims','{"sub":"user_test_a","role":"authenticated"}',false);`)
    assert.equal((await db.query('select * from app.workspace_state')).rows.length,0)
    await db.exec(`reset role; set role anon;`)
    await assert.rejects(db.query('select * from app.workspace_state'),/permission denied/)
    console.log(`${label}: RLS ownership, cross-user write denial, no self-enrollment, no service-role review impersonation, incomplete source approval denial, approved retrieval, stale-source denial, suspended-member denial, anonymous denial passed`)
  } finally { await db.close() }
}
const fresh = readdirSync(resolve(root,'supabase/migrations')).filter(x=>x.endsWith('.sql')).sort().map(name=>({name,sql:readFileSync(resolve(root,'supabase/migrations',name),'utf8')}))
const restored = JSON.parse(readFileSync(resolve(root,'docs/oracle/restored-migrations-2026-09-26.json'),'utf8')).map(m=>({name:m.name,sql:m.statements.join('\n')}))
restored.push({name:'restored_clerk_activation',sql:readFileSync(resolve(root,'supabase/restored-project/20260926132355_restored_clerk_activation.sql'),'utf8')})
await run('fresh install',fresh)
await run('restored project upgrade',restored)
