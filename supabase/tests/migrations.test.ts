// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

/** Roda as migrações reais em um Postgres em memória, com os papéis e permissões padrão do Supabase. */
const dir = path.resolve(__dirname, '../migrations')
const migrations = readdirSync(dir)
  .filter((f) => f.endsWith('.sql'))
  .sort()
  .map((f) => readFileSync(path.join(dir, f), 'utf8'))

const OWNER = '11111111-1111-1111-1111-111111111111'
const OTHER = '22222222-2222-2222-2222-222222222222'
const ADMIN = '33333333-3333-3333-3333-333333333333'
/** Conta anterior às correções: restaurante sem nenhum cardápio. */
const LEGACY = '44444444-4444-4444-4444-444444444444'

let db: PGlite

async function rows<T = Record<string, unknown>>(sql: string): Promise<T[]> {
  return (await db.query<T>(sql)).rows
}

async function as(role: 'postgres' | 'anon' | 'authenticated', uid = '') {
  await db.exec(`reset role; select set_config('request.uid', '${uid}', false);`)
  if (role !== 'postgres') await db.exec(`set role ${role}`)
}

async function setPlan(plan: string, uid = OWNER) {
  await as('postgres')
  await db.exec(`update public.restaurants set plan = '${plan}' where user_id = '${uid}'`)
  await as('authenticated', uid)
}

async function newRestaurant(slug = 'boteco') {
  const [r] = await rows<{ id: string; plan: string }>(
    `select * from public.create_restaurant('Boteco', '${slug}')`,
  )
  const [m] = await rows<{ id: string }>(`select id from public.menus where restaurant_id = '${r.id}'`)
  return { id: r.id, plan: r.plan, menuId: m.id }
}

async function newCategory(r: { id: string; menuId: string }, name = 'Pratos') {
  const [c] = await rows<{ id: string }>(
    `select id from public.create_category('${r.id}', '${r.menuId}', '${name}')`,
  )
  return c.id
}

function addProducts(r: { id: string; menuId: string }, categoryId: string | null, n: number) {
  const cat = categoryId ? `'${categoryId}'` : 'null'
  return rows(
    `select (public.create_product('${r.id}', '${r.menuId}', ${cat}, 'Prato ' || g, null, 10, null)).id
     from generate_series(1, ${n}) g`,
  )
}

beforeAll(async () => {
  db = new PGlite({ extensions: { pgcrypto } })
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text);
    alter table storage.objects enable row level security;
    grant usage on schema public, auth, storage to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    insert into auth.users values
      ('${OWNER}', 'dono@x'), ('${OTHER}', 'outro@x'), ('${ADMIN}', 'admin@x'), ('${LEGACY}', 'antigo@x');
  `)
  await db.exec(migrations[0])
  await db.exec(`
    insert into public.platform_admins (user_id) values ('${ADMIN}');
    insert into public.restaurants (user_id, name, slug) values ('${LEGACY}', 'Antigo', 'antigo');
  `)
  for (const sql of migrations.slice(1)) await db.exec(sql)
  // O banco no ar recebeu o primeiro arquivo à mão, então a publicação automática roda todos
  // de novo, desde o início. Não pode falhar, duplicar nada nem reabrir permissões.
  // Cada arquivo roda dentro de uma transação, como na integração do Supabase com o GitHub.
  for (const sql of migrations) await db.transaction((tx) => tx.exec(sql))
}, 60_000)

afterAll(() => db.close())

beforeEach(async () => {
  await as('postgres')
  await db.exec(`delete from public.restaurants where user_id <> '${LEGACY}'`)
  await as('authenticated', OWNER)
})

describe('plano do restaurante', () => {
  it.each(['plan', 'subscription_status', 'current_period_end', 'user_id', 'updated_by_admin_id'])(
    'dono não altera %s',
    async (column) => {
      await newRestaurant()
      await expect(db.exec(`update public.restaurants set ${column} = null`)).rejects.toThrow(
        /permission denied/,
      )
    },
  )

  it('dono altera nome e slug', async () => {
    await newRestaurant()
    expect(
      await rows(`update public.restaurants set name = 'Novo', slug = 'novo' returning name, slug`),
    ).toEqual([{ name: 'Novo', slug: 'novo' }])
  })

  it('admin altera pela função e o dono não', async () => {
    const r = await newRestaurant()
    const call = `select public.admin_set_restaurant_plan_status('${r.id}', 'pro', 'active')`
    await expect(db.exec(call)).rejects.toThrow(/forbidden/)
    await as('authenticated', ADMIN)
    await db.exec(call)
    await as('authenticated', OWNER)
    expect(await rows('select plan from public.restaurants')).toEqual([{ plan: 'pro' }])
  })

  it('personalização só salva em plano pago', async () => {
    await newRestaurant()
    const save = `update public.restaurants set theme = '{"enabled":true}' returning id`
    await expect(rows(save)).rejects.toThrow(/plan_limit_exceeded:customization/)
    await setPlan('pro')
    expect(await rows(save)).toHaveLength(1)
  })
})

describe('restaurante novo', () => {
  it('nasce no Free com um cardápio ativo', async () => {
    const r = await newRestaurant()
    expect(r.plan).toBe('free')
    expect(await rows('select name, is_active from public.menus')).toEqual([
      { name: 'Principal', is_active: true },
    ])
  })

  it('restaurante antigo sem cardápio ganhou exatamente um', async () => {
    await as('authenticated', LEGACY)
    expect(await rows('select name, is_active from public.menus')).toEqual([
      { name: 'Principal', is_active: true },
    ])
  })

  it('respeita o limite por conta: 1 no Free e 3 no Enterprise', async () => {
    await newRestaurant('aa')
    await expect(newRestaurant('bb')).rejects.toThrow(/plan_limit_exceeded:max_restaurants/)
    await setPlan('enterprise')
    expect((await newRestaurant('bb')).plan).toBe('enterprise')
    await newRestaurant('cc')
    await expect(newRestaurant('dd')).rejects.toThrow(/plan_limit_exceeded:max_restaurants/)
  })

  it('recusa slug inválido e slug repetido', async () => {
    await expect(newRestaurant('Com Espaço')).rejects.toThrow(/invalid slug/)
    await expect(newRestaurant('antigo')).rejects.toThrow(/duplicate/)
  })
})

describe('limites do plano', () => {
  it('INSERT direto é negado em todas as tabelas', async () => {
    const r = await newRestaurant()
    const inserts = [
      `insert into public.restaurants (user_id, name, slug) values ('${OWNER}', 'B', 'b2')`,
      `insert into public.menus (restaurant_id, name, slug) values ('${r.id}', 'M', 'm')`,
      `insert into public.categories (restaurant_id, menu_id, name) values ('${r.id}', '${r.menuId}', 'C')`,
      `insert into public.products (restaurant_id, menu_id, name, price) values ('${r.id}', '${r.menuId}', 'P', 1)`,
    ]
    for (const sql of inserts) await expect(db.exec(sql)).rejects.toThrow(/permission denied/)
  })

  it('cardápios e categorias param no limite', async () => {
    const r = await newRestaurant()
    await expect(rows(`select public.create_menu('${r.id}', 'Jantar', 'jantar')`)).rejects.toThrow(
      /max_menus/,
    )
    for (const n of ['A', 'B', 'C']) await newCategory(r, n)
    await expect(newCategory(r, 'D')).rejects.toThrow(/max_categories_per_menu/)
  })

  it('pratos param no limite, com ou sem categoria', async () => {
    const r = await newRestaurant()
    const cat = await newCategory(r)
    await addProducts(r, cat, 5)
    await expect(addProducts(r, cat, 1)).rejects.toThrow(/max_products_per_category/)
    await addProducts(r, null, 5)
    await expect(addProducts(r, null, 1)).rejects.toThrow(/max_products_per_category/)
  })

  it('mover prato para categoria cheia é negado; editar o prato continua livre', async () => {
    const r = await newRestaurant()
    const full = await newCategory(r, 'Cheia')
    await addProducts(r, full, 5)
    const [p] = (await addProducts(r, null, 1)) as { id: string }[]
    await expect(
      rows(`update public.products set category_id = '${full}' where id = '${p.id}'`),
    ).rejects.toThrow(/max_products_per_category/)
    expect(
      await rows(
        `update public.products set price = 12, category_id = '${full}' where category_id = '${full}' returning id`,
      ),
    ).toHaveLength(5)
  })

  it('excluir categoria solta os pratos, mas não abre espaço sem fim', async () => {
    const r = await newRestaurant()
    for (let i = 0; i < 4; i++) {
      const cat = await newCategory(r, `C${i}`)
      await addProducts(r, cat, 5)
      await db.exec(`delete from public.categories where id = '${cat}'`)
    }
    expect(await rows('select count(*)::int n from public.products where category_id is null')).toEqual([
      { n: 20 },
    ])
    await expect(addProducts(r, await newCategory(r, 'Nova'), 1)).rejects.toThrow(
      /max_products_per_menu/,
    )
  })

  it('primeiro cardápio criado sem outro no ar já fica ativo', async () => {
    const r = await newRestaurant()
    await db.exec('delete from public.menus')
    await db.exec(`select public.create_menu('${r.id}', 'Almoço', 'almoco')`)
    expect(await rows('select is_active from public.menus')).toEqual([{ is_active: true }])
  })
})

describe('isolamento entre contas', () => {
  it('outra conta não lê, edita, exclui nem cria no restaurante alheio', async () => {
    const r = await newRestaurant()
    const cat = await newCategory(r)
    await addProducts(r, cat, 1)
    await as('authenticated', OTHER)
    for (const t of ['restaurants', 'menus', 'categories', 'products']) {
      expect(await rows(`select id from public.${t}`)).toEqual([])
      expect(await rows(`update public.${t} set name = 'x' returning id`)).toEqual([])
      expect(await rows(`delete from public.${t} returning id`)).toEqual([])
    }
    await expect(newCategory(r)).rejects.toThrow(/forbidden/)
    await expect(addProducts(r, null, 1)).rejects.toThrow(/forbidden/)

    const mine = await newRestaurant('outro')
    await expect(addProducts({ id: mine.id, menuId: r.menuId }, null, 1)).rejects.toThrow(/invalid menu/)
    await addProducts(mine, null, 1)
    await expect(rows(`update public.products set category_id = '${cat}'`)).rejects.toThrow(
      /invalid category/,
    )
  })
})

describe('visitante sem login', () => {
  it('lê o cardápio público, sem dono nem plano', async () => {
    const r = await newRestaurant()
    await addProducts(r, await newCategory(r), 1)
    await as('anon')
    expect(
      await rows(`select id, name, slug, theme from public.restaurants where slug = 'boteco'`),
    ).toHaveLength(1)
    for (const t of ['menus', 'categories', 'products']) {
      expect(await rows(`select * from public.${t} where restaurant_id = '${r.id}'`)).toHaveLength(1)
    }
    for (const column of ['*', 'user_id', 'plan', 'subscription_status', 'current_period_end']) {
      await expect(rows(`select ${column} from public.restaurants`)).rejects.toThrow(/permission denied/)
    }
  })

  it('não grava nem executa funções', async () => {
    const r = await newRestaurant()
    await as('anon')
    for (const sql of [
      `update public.menus set name = 'x'`,
      `delete from public.products`,
      `select public.create_restaurant('X', 'xx')`,
      `select public.create_menu('${r.id}', 'X', 'x')`,
      `select public.lock_owned_restaurant('${r.id}')`,
      `select * from public.admin_restaurants_usage()`,
    ]) {
      await expect(rows(sql)).rejects.toThrow(/permission denied/)
    }
  })
})
