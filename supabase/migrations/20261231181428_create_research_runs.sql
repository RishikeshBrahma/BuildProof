do $migration$
declare
  runs_oid oid := to_regclass('public.research_runs');
  actual_columns text[];
  expected_columns text[] := array[
    'constraints:jsonb:not-null',
    'created_at:timestamp with time zone:not-null',
    'id:uuid:not-null',
    'question:text:not-null',
    'result:jsonb:not-null',
    'updated_at:timestamp with time zone:not-null',
    'user_id:uuid:not-null'
  ];
  table_kind "char";
  column_id smallint;
  column_user_id smallint;
  default_id text;
  default_created_at text;
  default_updated_at text;
  default_constraints text;
  policy record;
  policy_name text;
  policy_using text;
  policy_check text;
  index_definition text;
begin
  if runs_oid is null then
    create table public.research_runs (
      id uuid primary key default gen_random_uuid(),
      user_id uuid not null references auth.users (id) on delete cascade,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now(),
      question text not null,
      constraints jsonb not null default '{}'::jsonb,
      result jsonb not null
    );
    runs_oid := to_regclass('public.research_runs');
  else
    select relkind
      into table_kind
      from pg_class
     where oid = runs_oid;

    if table_kind <> 'r' then
      raise exception 'public.research_runs exists but is not a regular table. Resolve the schema conflict before applying this migration.';
    end if;

    select array_agg(
             format('%s:%s:%s', attname, format_type(atttypid, atttypmod),
                    case when attnotnull then 'not-null' else 'nullable' end)
             order by attname collate "C"
           )
      into actual_columns
      from pg_attribute
     where attrelid = runs_oid
       and attnum > 0
       and not attisdropped;

    if actual_columns is distinct from expected_columns then
      raise exception 'public.research_runs has incompatible columns or nullability. No table data was changed.';
    end if;

    select attnum into column_id
      from pg_attribute
     where attrelid = runs_oid and attname = 'id' and not attisdropped;
    select attnum into column_user_id
      from pg_attribute
     where attrelid = runs_oid and attname = 'user_id' and not attisdropped;

    select pg_get_expr(adbin, adrelid) into default_id
      from pg_attrdef where adrelid = runs_oid and adnum = column_id;
    select pg_get_expr(adbin, adrelid) into default_created_at
      from pg_attrdef where adrelid = runs_oid and adnum = (
        select attnum from pg_attribute where attrelid = runs_oid and attname = 'created_at' and not attisdropped
      );
    select pg_get_expr(adbin, adrelid) into default_updated_at
      from pg_attrdef where adrelid = runs_oid and adnum = (
        select attnum from pg_attribute where attrelid = runs_oid and attname = 'updated_at' and not attisdropped
      );
    select pg_get_expr(adbin, adrelid) into default_constraints
      from pg_attrdef where adrelid = runs_oid and adnum = (
        select attnum from pg_attribute where attrelid = runs_oid and attname = 'constraints' and not attisdropped
      );

    if coalesce(default_id, '') !~* '(gen_random_uuid|uuid_generate_v4)\('
       or coalesce(default_created_at, '') !~* '(now|CURRENT_TIMESTAMP)'
       or coalesce(default_updated_at, '') !~* '(now|CURRENT_TIMESTAMP)'
       or coalesce(default_constraints, '') not like '%{}%' then
      raise exception 'public.research_runs has incompatible defaults. No table data was changed.';
    end if;

    if not exists (
      select 1 from pg_constraint
       where conrelid = runs_oid
         and contype = 'p'
         and conkey = array[column_id]::smallint[]
    ) then
      raise exception 'public.research_runs is missing its id primary key. No table data was changed.';
    end if;

    if not exists (
      select 1
        from pg_constraint fk
        join pg_class users_table on users_table.oid = fk.confrelid
        join pg_namespace users_schema on users_schema.oid = users_table.relnamespace
        join pg_attribute users_id on users_id.attrelid = users_table.oid and users_id.attname = 'id'
       where fk.conrelid = runs_oid
         and fk.contype = 'f'
         and fk.conkey = array[column_user_id]::smallint[]
         and fk.confrelid = users_table.oid
         and users_schema.nspname = 'auth'
         and users_table.relname = 'users'
         and fk.confkey = array[users_id.attnum]::smallint[]
         and fk.confdeltype = 'c'
    ) then
      raise exception 'public.research_runs.user_id must reference auth.users(id) with ON DELETE CASCADE. No table data was changed.';
    end if;
  end if;

  if exists (
    select 1 from pg_class
     where oid = runs_oid
       and not relrowsecurity
  ) then
    execute 'alter table public.research_runs enable row level security';
  end if;

  for policy in
    select polname, polcmd, polpermissive, polroles,
           pg_get_expr(polqual, polrelid) as using_expression,
           pg_get_expr(polwithcheck, polrelid) as check_expression
      from pg_policy
     where polrelid = runs_oid
  loop
    policy_name := case policy.polcmd
      when 'r' then 'Users can select their own research runs'
      when 'a' then 'Users can insert their own research runs'
      when 'd' then 'Users can delete their own research runs'
      when 'w' then 'Users can update their own research runs'
      else null
    end;

    if policy_name is null or policy.polname <> policy_name then
      raise exception 'public.research_runs has an unexpected RLS policy named %. Review the policy before applying this migration.', policy.polname;
    end if;

    if not policy.polpermissive
       or cardinality(policy.polroles) <> 1
       or policy.polroles[1] <> 'authenticated'::regrole::oid then
      raise exception 'RLS policy % must apply only to authenticated users with a permissive owner check.', policy.polname;
    end if;

    policy_using := regexp_replace(lower(coalesce(policy.using_expression, '')), '\s+', '', 'g');
    policy_check := regexp_replace(lower(coalesce(policy.check_expression, '')), '\s+', '', 'g');

    if policy.polcmd = 'a' then
      if policy_check not in (
        '((selectauth.uid()asuid)=user_id)',
        '((selectauth.uid())=user_id)',
        '((auth.uid())=user_id)'
      ) or policy_using <> '' then
        raise exception 'RLS policy % does not enforce authenticated ownership on insert.', policy.polname;
      end if;
    elsif policy.polcmd = 'w' then
      if policy_using not in (
        '((selectauth.uid()asuid)=user_id)',
        '((selectauth.uid())=user_id)',
        '((auth.uid())=user_id)'
      ) or policy_check not in (
        '((selectauth.uid()asuid)=user_id)',
        '((selectauth.uid())=user_id)',
        '((auth.uid())=user_id)'
      ) then
        raise exception 'Existing update policy % does not prevent ownership changes.', policy.polname;
      end if;
    elsif policy_using not in (
      '((selectauth.uid()asuid)=user_id)',
      '((selectauth.uid())=user_id)',
      '((auth.uid())=user_id)'
    ) or policy_check <> '' then
      raise exception 'RLS policy % does not enforce authenticated ownership.', policy.polname;
    end if;
  end loop;

  if not exists (select 1 from pg_policy where polrelid = runs_oid and polname = 'Users can select their own research runs') then
    execute 'create policy "Users can select their own research runs" on public.research_runs for select to authenticated using ((select auth.uid()) = user_id)';
  end if;
  if not exists (select 1 from pg_policy where polrelid = runs_oid and polname = 'Users can insert their own research runs') then
    execute 'create policy "Users can insert their own research runs" on public.research_runs for insert to authenticated with check ((select auth.uid()) = user_id)';
  end if;
  if not exists (select 1 from pg_policy where polrelid = runs_oid and polname = 'Users can delete their own research runs') then
    execute 'create policy "Users can delete their own research runs" on public.research_runs for delete to authenticated using ((select auth.uid()) = user_id)';
  end if;

  select pg_get_indexdef(index_class.oid)
    into index_definition
    from pg_class index_class
    join pg_index index_meta on index_meta.indexrelid = index_class.oid
   where index_class.relname = 'research_runs_owner_created_idx'
     and index_class.relnamespace = 'public'::regnamespace;

  if exists (
    select 1 from pg_class
     where relname = 'research_runs_owner_created_idx'
       and relnamespace = 'public'::regnamespace
       and relkind not in ('i', 'I')
  ) then
    raise exception 'Relation public.research_runs_owner_created_idx is not an index.';
  end if;

  if index_definition is null then
    execute 'create index research_runs_owner_created_idx on public.research_runs (user_id, created_at desc)';
  elsif not exists (
    select 1
      from pg_index index_meta
     where index_meta.indexrelid = 'public.research_runs_owner_created_idx'::regclass
       and index_meta.indrelid = runs_oid
       and not index_meta.indisunique
       and index_meta.indisvalid
       and index_meta.indpred is null
       and index_meta.indnatts = 2
  ) or lower(index_definition) not like '%(user_id, created_at desc)%' then
    raise exception 'Index public.research_runs_owner_created_idx conflicts with the expected owner/time index.';
  end if;

  revoke all privileges on table public.research_runs from public, anon, authenticated;
  grant usage on schema public to authenticated;
  grant select, delete on table public.research_runs to authenticated;
  grant insert (user_id, question, constraints, result) on table public.research_runs to authenticated;
end
$migration$;

