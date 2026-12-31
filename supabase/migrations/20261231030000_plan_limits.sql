-- Novos limites dos planos. Os mesmos números estão em src/config/planLimits.ts.
-- O limite só vale para criar: quem já tem mais do que isso não perde nada.

create or replace function public.plan_limits(p_plan text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case
    when p_plan = 'pro' then '{"max_restaurants":1,"max_menus":1,"max_categories_per_menu":10,"max_products":50}'::jsonb
    when p_plan = 'enterprise' then '{"max_restaurants":3,"max_menus":5,"max_categories_per_menu":50,"max_products":100}'::jsonb
    else '{"max_restaurants":1,"max_menus":1,"max_categories_per_menu":3,"max_products":5}'::jsonb
  end
$$;
