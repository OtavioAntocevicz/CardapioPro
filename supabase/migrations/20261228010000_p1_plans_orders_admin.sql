-- CardápioPro: P1 (etapas A e B)
--
-- 1) Plano vencido deixa de valer, sem apagar nada nem tirar o cardápio do ar.
-- 2) Limites novos: total de pratos por restaurante em vez de pratos por categoria.
-- 3) Endereço, telefone, horário e pedido pelo WhatsApp.
-- 4) Ordem de categorias e pratos.
-- 5) Registro de erros do site.
-- 6) Administrador da plataforma separado do cliente.

-- ============================================================================
-- Colunas novas
-- ============================================================================

alter table public.restaurants
  add column if not exists address text check (length(address) <= 200),
  add column if not exists phone text check (phone ~ '^[0-9]{10,11}$'),
  add column if not exists whatsapp text check (whatsapp ~ '^[0-9]{10,11}$'),
  -- Sete posições, domingo = 0. Cada dia é uma lista de {"open":"11:00","close":"15:00"}.
  add column if not exists opening_hours jsonb
    check (jsonb_typeof(opening_hours) = 'array' and length(opening_hours::text) <= 2000),
  add column if not exists time_zone text not null default 'America/Sao_Paulo'
    check (time_zone in ('America/Sao_Paulo', 'America/Manaus', 'America/Rio_Branco', 'America/Noronha')),
  add column if not exists orders_enabled boolean not null default false,
  add column if not exists delivery_enabled boolean not null default false;

grant update (address, phone, whatsapp, opening_hours, time_zone, orders_enabled, delivery_enabled)
  on table public.restaurants to authenticated;

alter table public.categories add column if not exists position int not null default 0;
alter table public.products add column if not exists position int not null default 0;

alter table public.admin_audit_logs add column if not exists new_period_end timestamptz;

-- ============================================================================
-- Plano que vale agora
-- ============================================================================

-- A mesma regra está em src/config/planLimits.ts (effectivePlan). Mude os dois juntos.
create or replace function public.effective_plan(p_plan text, p_status text, p_period_end timestamptz)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_plan is null or p_plan = 'free' or p_status = 'paused' then 'free'
    when p_status = 'canceled' then
      case when p_period_end > now() then p_plan else 'free' end
    -- Sem data de vencimento é cortesia. Com data, há 3 dias de tolerância.
    when p_period_end is null or p_period_end + interval '3 days' > now() then p_plan
    else 'free'
  end
$$;

create or replace function public.plan_limits(p_plan text)
returns jsonb
language sql
immutable
as $$
  select case
    when p_plan = 'pro' then '{"max_restaurants":1,"max_menus":3,"max_categories_per_menu":30,"max_products":300}'::jsonb
    when p_plan = 'enterprise' then '{"max_restaurants":3,"max_menus":10,"max_categories_per_menu":50,"max_products":1000}'::jsonb
    else '{"max_restaurants":1,"max_menus":1,"max_categories_per_menu":10,"max_products":30}'::jsonb
  end
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_admins pa where pa.user_id = auth.uid())
$$;

create or replace function public.lock_owned_restaurant(p_restaurant_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
  v_plan text;
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;

  select r.user_id, public.effective_plan(r.plan, r.subscription_status, r.current_period_end)
  into v_owner, v_plan
  from public.restaurants r
  where r.id = p_restaurant_id
  for update;

  if v_owner is null then
    raise exception 'restaurant not found';
  end if;
  if v_owner <> auth.uid() then
    raise exception 'forbidden';
  end if;

  return public.plan_limits(v_plan);
end;
$$;

create or replace function public.create_restaurant(p_name text, p_slug text)
returns public.restaurants
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := trim(coalesce(p_name, ''));
  v_slug text := lower(trim(coalesce(p_slug, '')));
  v_count int;
  v_current public.restaurants;
  v_row public.restaurants;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;
  if public.is_platform_admin() then
    raise exception 'platform admin cannot own a restaurant';
  end if;
  if v_name = '' then
    raise exception 'invalid name';
  end if;
  if length(v_slug) not between 2 and 80 or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'invalid slug';
  end if;

  -- Dois cadastros simultâneos da mesma conta não podem passar juntos pelo limite.
  perform pg_advisory_xact_lock(hashtextextended('create_restaurant:' || v_uid::text, 0));

  select count(*) into v_count from public.restaurants r where r.user_id = v_uid;
  select * into v_current
  from public.restaurants r
  where r.user_id = v_uid
  order by r.created_at, r.id
  limit 1;

  if v_count >= (public.plan_limits(public.effective_plan(
    v_current.plan, v_current.subscription_status, v_current.current_period_end
  ))->>'max_restaurants')::int then
    raise exception 'plan_limit_exceeded:max_restaurants';
  end if;

  insert into public.restaurants (user_id, name, slug, plan, subscription_status, current_period_end)
  values (
    v_uid, v_name, v_slug,
    coalesce(v_current.plan, 'free'),
    coalesce(v_current.subscription_status, 'manual'),
    v_current.current_period_end
  )
  returning * into v_row;

  insert into public.menus (restaurant_id, name, slug, is_active)
  values (v_row.id, 'Principal', 'principal', true);

  return v_row;
end;
$$;

create or replace function public.create_category(
  p_restaurant_id uuid,
  p_menu_id uuid,
  p_name text
)
returns public.categories
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limits jsonb := public.lock_owned_restaurant(p_restaurant_id);
  v_count int;
  v_position int;
  v_row public.categories;
begin
  if not exists (
    select 1 from public.menus m where m.id = p_menu_id and m.restaurant_id = p_restaurant_id
  ) then
    raise exception 'invalid menu';
  end if;

  select count(*), coalesce(max(c.position), 0) + 1 into v_count, v_position
  from public.categories c where c.menu_id = p_menu_id;
  if v_count >= (v_limits->>'max_categories_per_menu')::int then
    raise exception 'plan_limit_exceeded:max_categories_per_menu';
  end if;

  insert into public.categories (restaurant_id, menu_id, name, position)
  values (p_restaurant_id, p_menu_id, trim(p_name), v_position)
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.create_product(
  p_restaurant_id uuid,
  p_menu_id uuid,
  p_category_id uuid,
  p_name text,
  p_description text,
  p_price numeric,
  p_image_url text,
  p_is_available boolean default true,
  p_highlight_badge text default null
)
returns public.products
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limits jsonb := public.lock_owned_restaurant(p_restaurant_id);
  v_count int;
  v_position int;
  v_row public.products;
begin
  if p_highlight_badge is not null
    and p_highlight_badge not in ('new', 'bestseller', 'special') then
    raise exception 'invalid highlight_badge';
  end if;
  if not exists (
    select 1 from public.menus m where m.id = p_menu_id and m.restaurant_id = p_restaurant_id
  ) then
    raise exception 'invalid menu';
  end if;
  if p_category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = p_category_id and c.restaurant_id = p_restaurant_id and c.menu_id = p_menu_id
  ) then
    raise exception 'invalid category';
  end if;

  select count(*), coalesce(max(p.position), 0) + 1 into v_count, v_position
  from public.products p where p.restaurant_id = p_restaurant_id;
  if v_count >= (v_limits->>'max_products')::int then
    raise exception 'plan_limit_exceeded:max_products';
  end if;

  insert into public.products (
    restaurant_id, menu_id, category_id, name, description, price, image_url, is_available,
    highlight_badge, position
  )
  values (
    p_restaurant_id, p_menu_id, p_category_id, trim(p_name), p_description, p_price, p_image_url,
    coalesce(p_is_available, true), p_highlight_badge, v_position
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- Trocar de categoria não muda o total de pratos: basta conferir se ela é do mesmo cardápio.
create or replace function public.products_check_category_move()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.category_id is not null and not exists (
    select 1 from public.categories c
    where c.id = new.category_id
      and c.restaurant_id = new.restaurant_id
      and c.menu_id = new.menu_id
  ) then
    raise exception 'invalid category';
  end if;
  return new;
end;
$$;

drop function if exists public.assert_product_slot(uuid, uuid, uuid, jsonb);

create or replace function public.restaurants_check_theme_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Sem usuário logado (SQL Editor, por exemplo) é manutenção da plataforma.
  if auth.uid() is not null
    and public.effective_plan(new.plan, new.subscription_status, new.current_period_end) = 'free' then
    raise exception 'plan_limit_exceeded:customization';
  end if;
  return new;
end;
$$;

-- ============================================================================
-- Ordem de categorias e pratos
-- ============================================================================

create or replace function public.reorder_categories(p_restaurant_id uuid, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.lock_owned_restaurant(p_restaurant_id);
  update public.categories c
  set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where c.id = o.id and c.restaurant_id = p_restaurant_id;
end;
$$;

create or replace function public.reorder_products(p_restaurant_id uuid, p_ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.lock_owned_restaurant(p_restaurant_id);
  update public.products p
  set position = o.n
  from unnest(p_ids) with ordinality as o(id, n)
  where p.id = o.id and p.restaurant_id = p_restaurant_id;
end;
$$;

-- ============================================================================
-- Cardápio público: dados do restaurante, já com o plano aplicado
-- ============================================================================

-- O visitante não enxerga plano nem dono. Visual e pedidos só saem com plano pago em dia.
create or replace function public.public_restaurant(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', r.id,
    'name', r.name,
    'slug', r.slug,
    'theme', case when x.paid then r.theme end,
    'address', r.address,
    'phone', r.phone,
    'whatsapp', r.whatsapp,
    'opening_hours', r.opening_hours,
    'time_zone', r.time_zone,
    'orders_enabled', x.paid and r.orders_enabled and r.whatsapp is not null,
    'delivery_enabled', r.delivery_enabled,
    -- Foto para a prévia do link quando não há banner.
    'photo_url', (
      select p.image_url
      from public.products p
      join public.menus m on m.id = p.menu_id and m.is_active
      where p.restaurant_id = r.id and p.is_available and p.image_url is not null
      order by p.position, p.created_at
      limit 1
    )
  )
  from public.restaurants r
  cross join lateral (
    select public.effective_plan(r.plan, r.subscription_status, r.current_period_end) <> 'free' as paid
  ) x
  where r.slug = p_slug
$$;

-- ============================================================================
-- Erros do site
-- ============================================================================

-- Sem usuário, IP nem parâmetros do endereço. Erros iguais viram uma linha com contagem.
create table if not exists public.client_errors (
  id uuid primary key default gen_random_uuid(),
  fingerprint text not null unique,
  message text not null,
  stack text,
  path text,
  browser text,
  occurrences int not null default 1,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists client_errors_last_seen_idx on public.client_errors (last_seen_at desc);

alter table public.client_errors enable row level security;
revoke all on table public.client_errors from public, anon, authenticated;
grant select, delete on table public.client_errors to authenticated;

drop policy if exists "client_errors_admin_select" on public.client_errors;
create policy "client_errors_admin_select" on public.client_errors
  for select to authenticated using ((select public.is_platform_admin()));
drop policy if exists "client_errors_admin_delete" on public.client_errors;
create policy "client_errors_admin_delete" on public.client_errors
  for delete to authenticated using ((select public.is_platform_admin()));

create or replace function public.log_client_error(
  p_message text,
  p_stack text default null,
  p_path text default null,
  p_browser text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_message text := left(trim(coalesce(p_message, '')), 500);
  v_print text;
begin
  if v_message = '' then
    return;
  end if;
  v_print := md5(v_message || coalesce(left(p_stack, 300), ''));

  update public.client_errors
  set occurrences = occurrences + 1, last_seen_at = now(),
    path = left(p_path, 200), browser = left(p_browser, 200)
  where fingerprint = v_print;
  if found then
    return;
  end if;

  delete from public.client_errors where last_seen_at < now() - interval '30 days';
  -- A função é aberta a visitantes: o teto impede encher o banco.
  if (select count(*) from public.client_errors) >= 300 then
    return;
  end if;

  insert into public.client_errors (fingerprint, message, stack, path, browser)
  values (v_print, v_message, left(p_stack, 2000), left(p_path, 200), left(p_browser, 200))
  on conflict (fingerprint) do nothing;
end;
$$;

-- ============================================================================
-- Administração
-- ============================================================================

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
end;
$$;

create or replace function public.admin_list_restaurants()
returns table (
  id uuid,
  name text,
  slug text,
  owner_email text,
  owner_is_admin boolean,
  whatsapp text,
  plan text,
  effective_plan text,
  subscription_status text,
  current_period_end timestamptz,
  menus_count int,
  categories_count int,
  products_count int,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_platform_admin();
  return query
  select
    r.id, r.name, r.slug, u.email::text,
    exists (select 1 from public.platform_admins pa where pa.user_id = r.user_id),
    r.whatsapp, r.plan,
    public.effective_plan(r.plan, r.subscription_status, r.current_period_end),
    r.subscription_status, r.current_period_end,
    (select count(*)::int from public.menus m where m.restaurant_id = r.id),
    (select count(*)::int from public.categories c where c.restaurant_id = r.id),
    (select count(*)::int from public.products p where p.restaurant_id = r.id),
    r.created_at
  from public.restaurants r
  join auth.users u on u.id = r.user_id
  order by r.created_at desc;
end;
$$;

create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_platform_admin();
  return jsonb_build_object(
    'accounts', (
      select count(*) from auth.users u
      where not exists (select 1 from public.platform_admins pa where pa.user_id = u.id)
    ),
    'accounts_without_restaurant', (
      select count(*) from auth.users u
      where not exists (select 1 from public.platform_admins pa where pa.user_id = u.id)
        and not exists (select 1 from public.restaurants r where r.user_id = u.id)
    ),
    'open_tickets', (select count(*) from public.support_notifications s where s.status <> 'done'),
    'recent_errors', (
      select count(*) from public.client_errors e where e.last_seen_at > now() - interval '7 days'
    )
  );
end;
$$;

create or replace function public.admin_set_restaurant_plan_status(
  p_restaurant_id uuid,
  p_plan text,
  p_status text,
  p_period_end timestamptz default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old_plan text;
  v_old_status text;
  -- O Free não vence nem tem mensalidade.
  v_status text := case when p_plan = 'free' then 'manual' else p_status end;
  v_period_end timestamptz := case when p_plan = 'free' then null else p_period_end end;
begin
  perform public.assert_platform_admin();
  if p_plan is null or p_plan not in ('free', 'pro', 'enterprise') then
    raise exception 'invalid plan';
  end if;
  if v_status is null or v_status not in ('active', 'trialing', 'paused', 'canceled', 'manual') then
    raise exception 'invalid status';
  end if;

  select r.plan, r.subscription_status into v_old_plan, v_old_status
  from public.restaurants r
  where r.id = p_restaurant_id
  for update;
  if v_old_plan is null then
    raise exception 'restaurant not found';
  end if;

  update public.restaurants
  set plan = p_plan, subscription_status = v_status, current_period_end = v_period_end,
    updated_by_admin_id = auth.uid(), updated_at = now()
  where id = p_restaurant_id;

  insert into public.admin_audit_logs (
    admin_user_id, restaurant_id, action, old_plan, new_plan, old_status, new_status, note, new_period_end
  ) values (
    auth.uid(), p_restaurant_id, 'plan_status_update', v_old_plan, p_plan, v_old_status, v_status,
    nullif(trim(p_note), ''), v_period_end
  );
end;
$$;

-- Passa o restaurante para outra conta, por exemplo quando o dono atual é um administrador.
create or replace function public.admin_transfer_restaurant(p_restaurant_id uuid, p_email text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target uuid;
begin
  perform public.assert_platform_admin();

  select u.id into v_target from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_target is null then
    raise exception 'account not found';
  end if;
  if exists (select 1 from public.platform_admins pa where pa.user_id = v_target) then
    raise exception 'target is platform admin';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('create_restaurant:' || v_target::text, 0));
  if exists (select 1 from public.restaurants r where r.user_id = v_target) then
    raise exception 'target already has a restaurant';
  end if;

  update public.restaurants
  set user_id = v_target, updated_by_admin_id = auth.uid(), updated_at = now()
  where id = p_restaurant_id;
  if not found then
    raise exception 'restaurant not found';
  end if;

  insert into public.admin_audit_logs (admin_user_id, restaurant_id, action)
  values (auth.uid(), p_restaurant_id, 'transfer');
end;
$$;

-- ============================================================================
-- Fotos: o site já comprime antes de enviar. O teto do bucket cobre envios por fora.
-- ============================================================================

update storage.buckets
set file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id = 'product-images';

-- ============================================================================
-- Execução das funções
-- ============================================================================

revoke all on function
  public.effective_plan(text, text, timestamptz),
  public.is_platform_admin(),
  public.assert_platform_admin(),
  public.reorder_categories(uuid, uuid[]),
  public.reorder_products(uuid, uuid[]),
  public.public_restaurant(text),
  public.log_client_error(text, text, text, text),
  public.admin_list_restaurants(),
  public.admin_overview(),
  public.admin_transfer_restaurant(uuid, text)
from public, anon, authenticated;

grant execute on function
  public.public_restaurant(text),
  public.log_client_error(text, text, text, text)
to anon, authenticated;

grant execute on function
  public.is_platform_admin(),
  public.reorder_categories(uuid, uuid[]),
  public.reorder_products(uuid, uuid[]),
  public.admin_list_restaurants(),
  public.admin_overview(),
  public.admin_transfer_restaurant(uuid, text)
to authenticated;

notify pgrst, 'reload schema';
