-- CardápioPro: correções P0 para o lançamento de 2027
--
-- Rode DEPOIS de 20260507150000_full_schema_single_file.sql. Pode ser executado mais de uma vez.
-- Se um dia o arquivo antigo for executado de novo, execute este logo em seguida.
--
-- 1) O dono deixa de poder mudar plano, status e vencimento.
-- 2) Limites de plano valem no banco: sem INSERT direto e contando itens sem categoria.
-- 3) Restaurante novo já nasce com o cardápio "Principal" ativo.
-- 4) Visitante sem login lê só id, nome, slug e tema do restaurante.

begin;

-- ============================================================================
-- Permissões: só o que o app usa. INSERT passa a existir apenas pelas funções create_*.
-- ============================================================================

revoke all on table public.restaurants, public.menus, public.categories, public.products
  from public, anon, authenticated;

grant select, delete on table public.restaurants, public.menus, public.categories, public.products
  to authenticated;
grant update (name, slug, theme) on table public.restaurants to authenticated;
grant update (name, is_active) on table public.menus to authenticated;
grant update (name) on table public.categories to authenticated;
grant update (name, description, price, image_url, is_available, category_id, highlight_badge)
  on table public.products to authenticated;

grant select (id, name, slug, theme) on table public.restaurants to anon;
grant select on table public.menus, public.categories, public.products to anon;

-- ============================================================================
-- Políticas do dono: leitura, edição e exclusão. Sem política de INSERT.
-- ============================================================================

drop policy if exists "restaurants_owner_all" on public.restaurants;
drop policy if exists "restaurants_owner_select" on public.restaurants;
drop policy if exists "restaurants_owner_update" on public.restaurants;
drop policy if exists "restaurants_owner_delete" on public.restaurants;

create policy "restaurants_owner_select" on public.restaurants
  for select to authenticated using (user_id = (select auth.uid()));
create policy "restaurants_owner_update" on public.restaurants
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "restaurants_owner_delete" on public.restaurants
  for delete to authenticated using (user_id = (select auth.uid()));

do $$
declare
  t text;
  owned constant text := 'restaurant_id in (select r.id from public.restaurants r where r.user_id = (select auth.uid()))';
begin
  foreach t in array array['menus', 'categories', 'products'] loop
    execute format('drop policy if exists %I on public.%I', t || '_owner_all', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner_select', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner_update', t);
    execute format('drop policy if exists %I on public.%I', t || '_owner_delete', t);
    execute format('create policy %I on public.%I for select to authenticated using (%s)',
      t || '_owner_select', t, owned);
    execute format('create policy %I on public.%I for update to authenticated using (%s) with check (%s)',
      t || '_owner_update', t, owned, owned);
    execute format('create policy %I on public.%I for delete to authenticated using (%s)',
      t || '_owner_delete', t, owned);
  end loop;
end
$$;

-- ============================================================================
-- Restaurante novo: respeita o limite do plano e já cria o cardápio ativo
-- ============================================================================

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

  if v_count >= (public.plan_limits(coalesce(v_current.plan, 'free'))->>'max_restaurants')::int then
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

-- Restaurantes que já existem e ficaram sem nenhum cardápio.
insert into public.menus (restaurant_id, name, slug, is_active)
select r.id, 'Principal', 'principal', true
from public.restaurants r
where not exists (select 1 from public.menus m where m.restaurant_id = r.id);

-- ============================================================================
-- Cardápio, categoria e prato: mesmos limites, agora com trava contra corrida
-- ============================================================================

-- Trava o restaurante e devolve os limites. Uso interno das funções abaixo.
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

  select r.user_id, r.plan into v_owner, v_plan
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

create or replace function public.create_menu(
  p_restaurant_id uuid,
  p_name text,
  p_slug text,
  p_is_active boolean default false
)
returns public.menus
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limits jsonb := public.lock_owned_restaurant(p_restaurant_id);
  v_count int;
  v_row public.menus;
begin
  select count(*) into v_count from public.menus m where m.restaurant_id = p_restaurant_id;
  if v_count >= (v_limits->>'max_menus')::int then
    raise exception 'plan_limit_exceeded:max_menus';
  end if;

  -- Sem nenhum cardápio no ar, o novo entra ativo: senão o link público fica vazio.
  insert into public.menus (restaurant_id, name, slug, is_active)
  values (
    p_restaurant_id, trim(p_name), lower(trim(p_slug)),
    coalesce(p_is_active, false) or not exists (
      select 1 from public.menus m where m.restaurant_id = p_restaurant_id and m.is_active
    )
  )
  returning * into v_row;

  if v_row.is_active then
    update public.menus
    set is_active = false
    where restaurant_id = p_restaurant_id and id <> v_row.id and is_active;
  end if;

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
  v_row public.categories;
begin
  if not exists (
    select 1 from public.menus m where m.id = p_menu_id and m.restaurant_id = p_restaurant_id
  ) then
    raise exception 'invalid menu';
  end if;

  select count(*) into v_count from public.categories c where c.menu_id = p_menu_id;
  if v_count >= (v_limits->>'max_categories_per_menu')::int then
    raise exception 'plan_limit_exceeded:max_categories_per_menu';
  end if;

  insert into public.categories (restaurant_id, menu_id, name)
  values (p_restaurant_id, p_menu_id, trim(p_name))
  returning * into v_row;

  return v_row;
end;
$$;

-- "Sem categoria" conta como mais uma categoria do cardápio.
create or replace function public.assert_product_slot(
  p_restaurant_id uuid,
  p_menu_id uuid,
  p_category_id uuid,
  p_limits jsonb
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_count int;
begin
  if p_category_id is not null and not exists (
    select 1
    from public.categories c
    where c.id = p_category_id and c.restaurant_id = p_restaurant_id and c.menu_id = p_menu_id
  ) then
    raise exception 'invalid category';
  end if;

  if p_category_id is null then
    select count(*) into v_count
    from public.products p where p.menu_id = p_menu_id and p.category_id is null;
  else
    select count(*) into v_count from public.products p where p.category_id = p_category_id;
  end if;

  if v_count >= (p_limits->>'max_products_per_category')::int then
    raise exception 'plan_limit_exceeded:max_products_per_category';
  end if;
end;
$$;

-- Sobrecarga antiga, sem o selo de destaque: tinha o mesmo furo de limite.
drop function if exists public.create_product(uuid, uuid, uuid, text, text, numeric, text, boolean);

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

  perform public.assert_product_slot(p_restaurant_id, p_menu_id, p_category_id, v_limits);

  -- Excluir uma categoria solta os pratos dela. O teto por cardápio impede usar isso
  -- para acumular pratos além do plano.
  select count(*) into v_count from public.products p where p.menu_id = p_menu_id;
  if v_count >= ((v_limits->>'max_categories_per_menu')::int + 1)
    * (v_limits->>'max_products_per_category')::int then
    raise exception 'plan_limit_exceeded:max_products_per_menu';
  end if;

  insert into public.products (
    restaurant_id, menu_id, category_id, name, description, price, image_url, is_available, highlight_badge
  )
  values (
    p_restaurant_id, p_menu_id, p_category_id, trim(p_name), p_description, p_price, p_image_url,
    coalesce(p_is_available, true), p_highlight_badge
  )
  returning * into v_row;

  return v_row;
end;
$$;

-- Trocar o prato de categoria também respeita o limite e o cardápio.
create or replace function public.products_check_category_move()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_limits jsonb;
begin
  -- A categoria foi excluída e o banco está soltando os pratos dela: não bloquear.
  if new.category_id is null
    and not exists (select 1 from public.categories c where c.id = old.category_id) then
    return new;
  end if;

  select public.plan_limits(r.plan) into v_limits
  from public.restaurants r
  where r.id = new.restaurant_id
  for update;

  perform public.assert_product_slot(new.restaurant_id, new.menu_id, new.category_id, v_limits);
  return new;
end;
$$;

drop trigger if exists products_check_category_move on public.products;
create trigger products_check_category_move
  before update of category_id on public.products
  for each row
  when (old.category_id is distinct from new.category_id)
  execute function public.products_check_category_move();

-- Personalização é recurso pago. A tela já bloqueava o Free, o banco não.
create or replace function public.restaurants_check_theme_plan()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Sem usuário logado (SQL Editor, por exemplo) é manutenção da plataforma.
  if auth.uid() is not null and new.plan = 'free' then
    raise exception 'plan_limit_exceeded:customization';
  end if;
  return new;
end;
$$;

drop trigger if exists restaurants_check_theme_plan on public.restaurants;
create trigger restaurants_check_theme_plan
  before update of theme on public.restaurants
  for each row
  when (old.theme is distinct from new.theme)
  execute function public.restaurants_check_theme_plan();

-- ============================================================================
-- Execução das funções. O Supabase libera funções novas para anon por padrão,
-- então revogar só de "public" não basta.
-- ============================================================================

revoke all on function
  public.lock_owned_restaurant(uuid),
  public.assert_product_slot(uuid, uuid, uuid, jsonb),
  public.products_check_category_move(),
  public.restaurants_check_theme_plan()
from public, anon, authenticated;

revoke all on function
  public.create_restaurant(text, text),
  public.create_menu(uuid, text, text, boolean),
  public.create_category(uuid, uuid, text),
  public.create_product(uuid, uuid, uuid, text, text, numeric, text, boolean, text),
  public.admin_set_restaurant_plan(uuid, text),
  public.admin_set_restaurant_plan_status(uuid, text, text, timestamptz, text),
  public.admin_restaurants_usage()
from public, anon;

grant execute on function
  public.create_restaurant(text, text),
  public.create_menu(uuid, text, text, boolean),
  public.create_category(uuid, uuid, text),
  public.create_product(uuid, uuid, uuid, text, text, numeric, text, boolean, text),
  public.admin_set_restaurant_plan(uuid, text),
  public.admin_set_restaurant_plan_status(uuid, text, text, timestamptz, text),
  public.admin_restaurants_usage()
to authenticated;

commit;

-- Faz a API do Supabase enxergar as funções novas na hora.
notify pgrst, 'reload schema';
