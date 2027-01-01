-- Anotações do administrador sobre cada restaurante. Ficam em tabela própria porque o dono lê a
-- linha inteira do restaurante dele.

create table if not exists public.restaurant_notes (
  restaurant_id uuid primary key references public.restaurants (id) on delete cascade,
  body text not null check (length(body) <= 4000),
  updated_at timestamptz not null default now()
);

alter table public.restaurant_notes enable row level security;
revoke all on table public.restaurant_notes from public, anon, authenticated;
grant select, insert, update on table public.restaurant_notes to authenticated;

drop policy if exists "restaurant_notes_admin" on public.restaurant_notes;
create policy "restaurant_notes_admin" on public.restaurant_notes
  for all to authenticated
  using ((select public.admin_session_ok())) with check ((select public.admin_session_ok()));

notify pgrst, 'reload schema';
