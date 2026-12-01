-- Adapted from the Prop Oracle Complete Build Vault (2026-07-29) for Clerk auth:
-- auth.uid() -> app.current_actor_id(), auth.users -> app.users. See 0000_clerk_identity.sql.
begin;

alter table app.tenants enable row level security;
alter table app.profiles enable row level security;
alter table app.tenant_memberships enable row level security;
alter table app.product_offers enable row level security;
alter table app.product_features enable row level security;
alter table app.entitlements enable row level security;
alter table app.feature_flags enable row level security;
alter table app.source_documents enable row level security;
alter table app.source_versions enable row level security;
alter table app.source_approvals enable row level security;
alter table app.source_chunks enable row level security;
alter table app.ingestion_jobs enable row level security;
alter table app.firms enable row level security;
alter table app.firm_rule_snapshots enable row level security;
alter table app.firm_rules enable row level security;
alter table app.algorithms enable row level security;
alter table app.algorithm_versions enable row level security;
alter table app.evidence_packages enable row level security;
alter table app.evidence_metrics enable row level security;
alter table app.accounts enable row level security;
alter table app.account_snapshots enable row level security;
alter table app.conversations enable row level security;
alter table app.oracle_answers enable row level security;
alter table app.answer_citations enable row level security;
alter table app.answer_calculations enable row level security;
alter table app.feedback enable row level security;
alter table app.support_actions enable row level security;
alter table app.audit_events enable row level security;
alter table app.incidents enable row level security;
alter table app.releases enable row level security;
alter table app.eval_cases enable row level security;
alter table app.eval_runs enable row level security;
alter table app.eval_results enable row level security;
alter table app.idempotency_records enable row level security;

revoke all on all tables in schema app from public, anon;
grant select on all tables in schema app to authenticated;
grant all on all tables in schema app to service_role;
grant usage, select on all sequences in schema app to service_role;
grant usage, select on sequence app.audit_events_id_seq to authenticated;

create policy tenants_select_member
on app.tenants for select to authenticated
using (app.is_tenant_member(id));

create policy tenants_update_admin
on app.tenants for update to authenticated
using (app.has_tenant_role(id, array['admin', 'owner']::text[]))
with check (app.has_tenant_role(id, array['admin', 'owner']::text[]));

create policy profiles_select_own_or_staff
on app.profiles for select to authenticated
using (
  user_id = app.current_actor_id()
  or app.has_any_role(array['support', 'admin', 'owner']::text[])
);

create policy profiles_insert_own
on app.profiles for insert to authenticated
with check (user_id = app.current_actor_id());

create policy profiles_update_own
on app.profiles for update to authenticated
using (user_id = app.current_actor_id())
with check (user_id = app.current_actor_id());

create policy memberships_select
on app.tenant_memberships for select to authenticated
using (
  user_id = app.current_actor_id()
  or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
);

create policy memberships_insert_admin
on app.tenant_memberships for insert to authenticated
with check (app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]));

create policy memberships_update_admin
on app.tenant_memberships for update to authenticated
using (app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]))
with check (app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]));

create policy product_offers_select
on app.product_offers for select to authenticated
using (
  (customer_visible = true and status = 'active'
    and (effective_from is null or effective_from <= now())
    and (effective_to is null or effective_to > now()))
  or app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[])
);

create policy product_offers_manage
on app.product_offers for all to authenticated
using (app.has_any_role(array['admin', 'owner']::text[]))
with check (app.has_any_role(array['admin', 'owner']::text[]));

create policy product_features_select
on app.product_features for select to authenticated
using (
  (customer_visible = true and status = 'active'
    and (effective_from is null or effective_from <= now())
    and (effective_to is null or effective_to > now()))
  or app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[])
);

create policy product_features_manage
on app.product_features for all to authenticated
using (app.has_any_role(array['admin', 'owner']::text[]))
with check (app.has_any_role(array['admin', 'owner']::text[]));

create policy entitlements_select
on app.entitlements for select to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    user_id = app.current_actor_id()
    or user_id is null
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy entitlements_manage
on app.entitlements for all to authenticated
using (app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]))
with check (app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]));

create policy feature_flags_select
on app.feature_flags for select to authenticated
using (
  (tenant_id is null and app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]))
  or (tenant_id is not null and app.is_tenant_member(tenant_id))
);

create policy feature_flags_manage
on app.feature_flags for all to authenticated
using (
  app.has_any_role(array['admin', 'owner']::text[])
  and (tenant_id is null or app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]))
)
with check (
  app.has_any_role(array['admin', 'owner']::text[])
  and (tenant_id is null or app.has_tenant_role(tenant_id, array['admin', 'owner']::text[]))
);

create policy source_documents_select
on app.source_documents for select to authenticated
using (
  app.can_manage_sources()
  or exists (
    select 1
    from app.source_versions sv
    where sv.document_id = source_documents.id
      and app.can_read_source_version(sv.id)
  )
);

create policy source_documents_manage
on app.source_documents for all to authenticated
using (app.can_manage_sources())
with check (
  app.can_manage_sources()
  and (tenant_id is null or app.is_tenant_member(tenant_id))
);

create policy source_versions_select
on app.source_versions for select to authenticated
using (app.can_read_source_version(id));

create policy source_versions_manage
on app.source_versions for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy source_approvals_select
on app.source_approvals for select to authenticated
using (app.can_manage_sources());

create policy source_approvals_insert
on app.source_approvals for insert to authenticated
with check (
  app.can_manage_sources()
  and reviewer_user_id = app.current_actor_id()
);

create policy source_chunks_select
on app.source_chunks for select to authenticated
using (app.can_read_source_version(source_version_id));

create policy source_chunks_manage
on app.source_chunks for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy ingestion_jobs_staff
on app.ingestion_jobs for select to authenticated
using (app.can_manage_sources());

create policy ingestion_jobs_manage
on app.ingestion_jobs for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy firms_select
on app.firms for select to authenticated
using (
  status = 'supported'
  or app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[])
);

create policy firms_manage
on app.firms for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy rule_snapshots_select
on app.firm_rule_snapshots for select to authenticated
using (
  (status = 'approved' and app.can_read_source_version(source_version_id))
  or app.can_manage_sources()
);

create policy rule_snapshots_manage
on app.firm_rule_snapshots for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy firm_rules_select
on app.firm_rules for select to authenticated
using (
  exists (
    select 1
    from app.firm_rule_snapshots frs
    where frs.id = firm_rules.snapshot_id
      and (
        (frs.status = 'approved' and app.can_read_source_version(frs.source_version_id))
        or app.can_manage_sources()
      )
  )
);

create policy firm_rules_manage
on app.firm_rules for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy algorithms_select
on app.algorithms for select to authenticated
using (
  (status = 'active' and customer_visible = true)
  or app.can_manage_sources()
  or app.has_any_role(array['support']::text[])
);

create policy algorithms_manage
on app.algorithms for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy algorithm_versions_select
on app.algorithm_versions for select to authenticated
using (
  (
    status = 'active'
    and exists (
      select 1 from app.algorithms a
      where a.id = algorithm_versions.algorithm_id
        and a.status = 'active'
        and a.customer_visible = true
    )
    and source_version_id is not null
    and app.can_read_source_version(source_version_id)
  )
  or app.can_manage_sources()
  or app.has_any_role(array['support']::text[])
);

create policy algorithm_versions_manage
on app.algorithm_versions for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy evidence_packages_select
on app.evidence_packages for select to authenticated
using (
  (
    status = 'approved'
    and synthetic = false
    and app.can_read_source_version(source_version_id)
  )
  or app.can_manage_sources()
  or app.has_any_role(array['support']::text[])
);

create policy evidence_packages_manage
on app.evidence_packages for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy evidence_metrics_select
on app.evidence_metrics for select to authenticated
using (
  exists (
    select 1
    from app.evidence_packages ep
    where ep.id = evidence_metrics.evidence_package_id
      and (
        (ep.status = 'approved' and ep.synthetic = false and app.can_read_source_version(ep.source_version_id))
        or app.can_manage_sources()
        or app.has_any_role(array['support']::text[])
      )
  )
);

create policy evidence_metrics_manage
on app.evidence_metrics for all to authenticated
using (app.can_manage_sources())
with check (app.can_manage_sources());

create policy accounts_select
on app.accounts for select to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    owner_user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy accounts_insert_own
on app.accounts for insert to authenticated
with check (
  app.is_tenant_member(tenant_id)
  and owner_user_id = app.current_actor_id()
);

create policy accounts_update
on app.accounts for update to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    owner_user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
)
with check (
  app.is_tenant_member(tenant_id)
  and (
    owner_user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy account_snapshots_select
on app.account_snapshots for select to authenticated
using (
  app.is_tenant_member(tenant_id)
  and exists (
    select 1 from app.accounts a
    where a.id = account_snapshots.account_id
      and (
        a.owner_user_id = app.current_actor_id()
        or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
      )
  )
);

create policy account_snapshots_insert
on app.account_snapshots for insert to authenticated
with check (
  app.is_tenant_member(tenant_id)
  and exists (
    select 1 from app.accounts a
    where a.id = account_snapshots.account_id
      and a.owner_user_id = app.current_actor_id()
  )
);

create policy conversations_select
on app.conversations for select to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy conversations_insert_own
on app.conversations for insert to authenticated
with check (app.is_tenant_member(tenant_id) and user_id = app.current_actor_id());

create policy conversations_update
on app.conversations for update to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
)
with check (
  app.is_tenant_member(tenant_id)
  and (
    user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy oracle_answers_select
on app.oracle_answers for select to authenticated
using (
  app.is_tenant_member(tenant_id)
  and (
    user_id = app.current_actor_id()
    or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
  )
);

create policy oracle_answers_insert_own
on app.oracle_answers for insert to authenticated
with check (app.is_tenant_member(tenant_id) and user_id = app.current_actor_id());

create policy answer_citations_select
on app.answer_citations for select to authenticated
using (
  exists (
    select 1 from app.oracle_answers oa
    where oa.id = answer_citations.answer_id
      and app.is_tenant_member(oa.tenant_id)
      and (
        oa.user_id = app.current_actor_id()
        or app.has_tenant_role(oa.tenant_id, array['support', 'admin', 'owner']::text[])
      )
  )
);

create policy answer_citations_insert
on app.answer_citations for insert to authenticated
with check (
  exists (
    select 1 from app.oracle_answers oa
    where oa.id = answer_citations.answer_id
      and oa.user_id = app.current_actor_id()
      and app.is_tenant_member(oa.tenant_id)
  )
);

create policy answer_calculations_select
on app.answer_calculations for select to authenticated
using (
  exists (
    select 1 from app.oracle_answers oa
    where oa.id = answer_calculations.answer_id
      and app.is_tenant_member(oa.tenant_id)
      and (
        oa.user_id = app.current_actor_id()
        or app.has_tenant_role(oa.tenant_id, array['support', 'admin', 'owner']::text[])
      )
  )
);

create policy answer_calculations_insert
on app.answer_calculations for insert to authenticated
with check (
  exists (
    select 1 from app.oracle_answers oa
    where oa.id = answer_calculations.answer_id
      and oa.user_id = app.current_actor_id()
      and app.is_tenant_member(oa.tenant_id)
  )
);

create policy feedback_select
on app.feedback for select to authenticated
using (
  user_id = app.current_actor_id()
  or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
);

create policy feedback_insert
on app.feedback for insert to authenticated
with check (
  user_id = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
  and exists (
    select 1 from app.oracle_answers oa
    where oa.id = feedback.answer_id
      and oa.user_id = app.current_actor_id()
      and oa.tenant_id = feedback.tenant_id
  )
);

create policy support_actions_select
on app.support_actions for select to authenticated
using (
  requested_by = app.current_actor_id()
  or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
);

create policy support_actions_insert
on app.support_actions for insert to authenticated
with check (
  requested_by = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
);

create policy support_actions_update
on app.support_actions for update to authenticated
using (
  requested_by = app.current_actor_id()
  or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
)
with check (
  requested_by = app.current_actor_id()
  or app.has_tenant_role(tenant_id, array['support', 'admin', 'owner']::text[])
);

create policy audit_events_select_staff
on app.audit_events for select to authenticated
using (
  tenant_id is not null
  and app.has_tenant_role(tenant_id, array['support', 'compliance', 'admin', 'owner']::text[])
);

create policy incidents_staff
on app.incidents for all to authenticated
using (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]))
with check (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]));

create policy releases_staff_select
on app.releases for select to authenticated
using (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]));

create policy releases_admin_manage
on app.releases for all to authenticated
using (app.has_any_role(array['compliance', 'admin', 'owner']::text[]))
with check (app.has_any_role(array['compliance', 'admin', 'owner']::text[]));

create policy eval_cases_staff_select
on app.eval_cases for select to authenticated
using (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]));

create policy eval_cases_manage
on app.eval_cases for all to authenticated
using (app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]))
with check (app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]));

create policy eval_runs_staff
on app.eval_runs for all to authenticated
using (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]))
with check (app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]));

create policy eval_results_staff
on app.eval_results for all to authenticated
using (app.has_any_role(array['support', 'researcher', 'compliance', 'admin', 'owner']::text[]))
with check (app.has_any_role(array['researcher', 'compliance', 'admin', 'owner']::text[]));

create policy idempotency_select_own
on app.idempotency_records for select to authenticated
using (
  user_id = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
);

create policy idempotency_insert_own
on app.idempotency_records for insert to authenticated
with check (
  user_id = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
);

create policy idempotency_update_own
on app.idempotency_records for update to authenticated
using (
  user_id = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
)
with check (
  user_id = app.current_actor_id()
  and app.is_tenant_member(tenant_id)
);

grant insert, update on app.profiles to authenticated;
grant insert, update on app.tenant_memberships to authenticated;
grant insert, update on app.product_offers to authenticated;
grant insert, update on app.product_features to authenticated;
grant insert, update on app.entitlements to authenticated;
grant insert, update on app.feature_flags to authenticated;
grant insert, update on app.source_documents to authenticated;
grant insert, update on app.source_versions to authenticated;
grant insert on app.source_approvals to authenticated;
grant insert, update, delete on app.source_chunks to authenticated;
grant insert, update on app.ingestion_jobs to authenticated;
grant insert, update on app.firms to authenticated;
grant insert, update on app.firm_rule_snapshots to authenticated;
grant insert, update, delete on app.firm_rules to authenticated;
grant insert, update on app.algorithms to authenticated;
grant insert, update on app.algorithm_versions to authenticated;
grant insert, update on app.evidence_packages to authenticated;
grant insert, update, delete on app.evidence_metrics to authenticated;
grant insert, update on app.accounts to authenticated;
grant insert on app.account_snapshots to authenticated;
grant insert, update on app.conversations to authenticated;
grant insert on app.oracle_answers to authenticated;
grant insert on app.answer_citations to authenticated;
grant insert on app.answer_calculations to authenticated;
grant insert on app.feedback to authenticated;
grant insert, update on app.support_actions to authenticated;
grant insert, update on app.incidents to authenticated;
grant insert, update on app.releases to authenticated;
grant insert, update on app.eval_cases to authenticated;
grant insert, update on app.eval_runs to authenticated;
grant insert, update on app.eval_results to authenticated;
grant insert, update on app.idempotency_records to authenticated;

commit;

