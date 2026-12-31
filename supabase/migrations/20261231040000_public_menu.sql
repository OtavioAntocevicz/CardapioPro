-- Cardápio público inteiro em uma única consulta. Antes eram três em sequência: restaurante,
-- cardápios e, por fim, categorias e pratos. Mostra só o que o visitante já podia ver:
-- cardápio ativo e pratos disponíveis.
create or replace function public.public_menu(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'restaurant', r.data,
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) order by c.position, c.created_at)
      from public.categories c
      where c.menu_id = m.id
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'category_id', p.category_id,
          'name', p.name,
          'description', p.description,
          'price', p.price,
          'image_url', p.image_url,
          'highlight_badge', p.highlight_badge,
          'is_available', p.is_available
        ) order by p.position, p.created_at
      )
      from public.products p
      where p.menu_id = m.id and p.is_available
    ), '[]'::jsonb)
  )
  from (select public.public_restaurant(p_slug) as data) r
  left join lateral (
    select id
    from public.menus
    where restaurant_id = (r.data ->> 'id')::uuid and is_active
    order by created_at
    limit 1
  ) m on true
  where r.data is not null
$$;

revoke all on function public.public_menu(text) from public, anon, authenticated;
grant execute on function public.public_menu(text) to anon, authenticated;

notify pgrst, 'reload schema';
