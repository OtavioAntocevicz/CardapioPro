-- Espaço ocupado pelo banco e pelas fotos, para o admin acompanhar os limites do plano grátis.
-- Só lê: nada é apagado.

create or replace function public.admin_space()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_platform_admin();
  return (
    with
    -- Endereços de foto em uso: pratos, logos e capas.
    links as (
      select image_url as url from public.products
      union all select theme ->> 'logo_url' from public.restaurants
      union all select theme ->> 'header_banner_url' from public.restaurants
    ),
    used as (
      select split_part(split_part(url, '/product-images/', 2), '?', 1) as name
      from links
      where url like '%/product-images/%'
    ),
    files as (
      select
        split_part(o.name, '/', 1) as folder,
        coalesce((o.metadata ->> 'size')::bigint, 0) as bytes,
        -- A foto pequena (-p) vale enquanto a grande (-g) estiver em uso. As de hoje podem ser
        -- de um prato que ainda está sendo salvo.
        o.created_at < now() - interval '1 day'
          and regexp_replace(o.name, '-p\.jpg$', '-g.jpg') not in (select u.name from used u) as unused
      from storage.objects o
      where o.bucket_id = 'product-images'
    )
    select jsonb_build_object(
      'database_bytes', (select sum(pg_catalog.pg_database_size(d.oid)) from pg_catalog.pg_database d),
      'files_bytes', (select coalesce(sum(f.bytes), 0) from files f),
      'files_count', (select count(*) from files),
      'unused_bytes', (select coalesce(sum(f.bytes), 0) from files f where f.unused),
      'unused_count', (select count(*) from files f where f.unused),
      'tables', (
        select jsonb_agg(jsonb_build_object('name', t.name, 'bytes', t.bytes) order by t.bytes desc, t.name)
        from (
          select c.relname::text as name, pg_catalog.pg_total_relation_size(c.oid) as bytes
          from pg_catalog.pg_class c
          where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
        ) t
      ),
      'restaurants', coalesce((
        select jsonb_agg(to_jsonb(t) order by t.bytes desc, t.name)
        from (
          select r.id, r.name, sum(f.bytes) as bytes, count(*) as files
          from files f
          join public.restaurants r on r.id::text = f.folder
          group by r.id, r.name
          order by sum(f.bytes) desc, r.name
          limit 20
        ) t
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.admin_space() from public, anon, authenticated;
grant execute on function public.admin_space() to authenticated;

notify pgrst, 'reload schema';
