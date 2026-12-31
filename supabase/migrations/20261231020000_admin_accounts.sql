-- Contas vistas pelo administrador: quem é o dono, como falar com ele e quem ainda não criou restaurante.

create or replace function public.admin_list_accounts()
returns table (
  id uuid,
  email text,
  email_confirmed boolean,
  is_admin boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  restaurants jsonb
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
    u.id, u.email::text, u.email_confirmed_at is not null,
    exists (select 1 from public.platform_admins pa where pa.user_id = u.id),
    u.created_at, u.last_sign_in_at,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', r.id, 'name', r.name, 'phone', r.phone, 'whatsapp', r.whatsapp, 'address', r.address
          )
          order by r.created_at
        )
        from public.restaurants r
        where r.user_id = u.id
      ),
      '[]'::jsonb
    )
  from auth.users u
  order by u.created_at desc;
end;
$$;

revoke all on function public.admin_list_accounts() from public, anon, authenticated;
grant execute on function public.admin_list_accounts() to authenticated;

notify pgrst, 'reload schema';
