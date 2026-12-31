-- Administração: verificação em duas etapas, acessos por cardápio, última entrada do dono,
-- exclusão de conta e limpeza de fotos sem uso.

-- ============================================================================
-- Verificação em duas etapas
-- ============================================================================

-- `is_platform_admin` diz quem a conta é. Esta diz se a sessão já pode administrar: depois que o
-- administrador ativa o aplicativo autenticador, o código vale por 48 horas em cada sessão.
create or replace function public.admin_session_ok()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_platform_admin() and (
    not exists (
      select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status::text = 'verified'
    )
    or exists (
      select 1
      from jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) a
      where a ->> 'method' in ('totp', 'mfa/totp')
        and to_timestamp((a ->> 'timestamp')::bigint) > now() - interval '48 hours'
    )
  )
$$;

create or replace function public.assert_platform_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'forbidden';
  end if;
  if not public.admin_session_ok() then
    raise exception 'mfa required';
  end if;
end;
$$;

drop policy if exists "restaurants_platform_admin_select" on public.restaurants;
create policy "restaurants_platform_admin_select" on public.restaurants
  for select to authenticated using ((select public.admin_session_ok()));

drop policy if exists "menus_platform_admin_select" on public.menus;
create policy "menus_platform_admin_select" on public.menus
  for select to authenticated using ((select public.admin_session_ok()));

drop policy if exists "admin_audit_logs_admin_select" on public.admin_audit_logs;
create policy "admin_audit_logs_admin_select" on public.admin_audit_logs
  for select to authenticated using ((select public.admin_session_ok()));

drop policy if exists "support_notifications_admin_select" on public.support_notifications;
create policy "support_notifications_admin_select" on public.support_notifications
  for select to authenticated using ((select public.admin_session_ok()));

drop policy if exists "support_notifications_admin_update" on public.support_notifications;
create policy "support_notifications_admin_update" on public.support_notifications
  for update to authenticated
  using ((select public.admin_session_ok())) with check ((select public.admin_session_ok()));

drop policy if exists "client_errors_admin_select" on public.client_errors;
create policy "client_errors_admin_select" on public.client_errors
  for select to authenticated using ((select public.admin_session_ok()));

drop policy if exists "client_errors_admin_delete" on public.client_errors;
create policy "client_errors_admin_delete" on public.client_errors
  for delete to authenticated using ((select public.admin_session_ok()));

-- ============================================================================
-- Acessos por cardápio
-- ============================================================================

-- Só o total por dia: nada identifica quem visitou.
create table if not exists public.menu_visits (
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  day date not null,
  visits int not null default 1,
  primary key (restaurant_id, day)
);

alter table public.menu_visits enable row level security;
revoke all on table public.menu_visits from public, anon, authenticated;

create or replace function public.count_menu_visit(p_slug text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_restaurant uuid;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  select r.id into v_restaurant from public.restaurants r where r.slug = p_slug;
  if v_restaurant is null then
    return;
  end if;
  insert into public.menu_visits as v (restaurant_id, day) values (v_restaurant, v_today)
  on conflict (restaurant_id, day) do update set visits = v.visits + 1;
  delete from public.menu_visits where restaurant_id = v_restaurant and day < v_today - 400;
end;
$$;

-- ============================================================================
-- Contato, última entrada e acessos
-- ============================================================================

create or replace function public.admin_activity()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  perform public.assert_platform_admin();
  return jsonb_build_object(
    'accounts', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id,
        -- O dono pode alterar os próprios metadados: só passa o que é telefone.
        'whatsapp', substring(u.raw_user_meta_data ->> 'whatsapp' from '^[1-9][0-9]{9,10}$'),
        -- `last_sign_in_at` só muda ao digitar a senha. Quem fica conectado renova a sessão ao usar.
        'last_seen_at', greatest(
          u.last_sign_in_at,
          (select max(coalesce(s.refreshed_at at time zone 'utc', s.created_at)) from auth.sessions s where s.user_id = u.id)
        )
      )), '[]'::jsonb)
      from auth.users u
    ),
    'restaurants', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', r.id,
        'owner_id', r.user_id,
        'visits_today', (
          select coalesce(sum(v.visits), 0) from public.menu_visits v
          where v.restaurant_id = r.id and v.day = v_today
        ),
        'visits_30_days', (
          select coalesce(sum(v.visits), 0) from public.menu_visits v
          where v.restaurant_id = r.id and v.day > v_today - 30
        )
      )), '[]'::jsonb)
      from public.restaurants r
    )
  );
end;
$$;

-- ============================================================================
-- Excluir conta e limpar fotos
-- ============================================================================

-- Devolve as fotos da conta. Arquivo só pode ser apagado pela API do Storage, então quem chama
-- apaga depois; se falhar, elas aparecem como fotos sem uso.
create or replace function public.admin_delete_account(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_files jsonb;
begin
  perform public.assert_platform_admin();
  if exists (select 1 from public.platform_admins pa where pa.user_id = p_user_id) then
    raise exception 'target is platform admin';
  end if;
  select coalesce(jsonb_agg(o.name), '[]'::jsonb) into v_files
  from storage.objects o
  where o.bucket_id = 'product-images'
    and split_part(o.name, '/', 1) in (select r.id::text from public.restaurants r where r.user_id = p_user_id);
  delete from auth.users u where u.id = p_user_id;
  if not found then
    raise exception 'account not found';
  end if;
  return v_files;
end;
$$;

-- As mesmas fotos que `admin_space` conta como sem uso.
create or replace function public.admin_unused_files()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_platform_admin();
  return (
    with links as (
      select image_url as url from public.products
      union all select theme ->> 'logo_url' from public.restaurants
      union all select theme ->> 'header_banner_url' from public.restaurants
    ),
    used as (
      select split_part(split_part(url, '/product-images/', 2), '?', 1) as name
      from links
      where url like '%/product-images/%'
    )
    select coalesce(jsonb_agg(o.name), '[]'::jsonb)
    from storage.objects o
    where o.bucket_id = 'product-images'
      and o.created_at < now() - interval '1 day'
      and regexp_replace(o.name, '-p\.jpg$', '-g.jpg') not in (select u.name from used u)
  );
end;
$$;

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.admin_session_ok()));

revoke all on function
  public.admin_session_ok(),
  public.assert_platform_admin(),
  public.count_menu_visit(text),
  public.admin_activity(),
  public.admin_delete_account(uuid),
  public.admin_unused_files()
from public, anon, authenticated;

grant execute on function public.count_menu_visit(text) to anon, authenticated;

grant execute on function
  public.admin_session_ok(),
  public.admin_activity(),
  public.admin_delete_account(uuid),
  public.admin_unused_files()
to authenticated;

notify pgrst, 'reload schema';
