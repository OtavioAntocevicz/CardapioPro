// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'
import { PLAN_LIMITS } from '@/config/planLimits'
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
    create table auth.users (id uuid primary key, email text, created_at timestamptz default now(),
      email_confirmed_at timestamptz, last_sign_in_at timestamptz);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean,
      file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text,
      metadata jsonb, created_at timestamptz default now());
    alter table storage.objects enable row level security;
    grant usage on schema public, auth, storage to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
    insert into auth.users (id, email) values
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
  it.each(['free', 'pro', 'enterprise'] as const)('o banco usa os números do site no %s', async (plan) => {
    await as('postgres')
    const [{ l }] = await rows<{ l: unknown }>(`select public.plan_limits('${plan}') l`)
    const site = PLAN_LIMITS[plan]
    expect(l).toEqual({
      max_restaurants: site.maxRestaurants,
      max_menus: site.maxMenus,
      max_categories_per_menu: site.maxCategoriesPerMenu,
      max_products: site.maxProducts,
    })
  })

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
    for (let i = 0; i < 3; i++) await newCategory(r, `C${i}`)
    await expect(newCategory(r, 'Mais uma')).rejects.toThrow(/max_categories_per_menu/)
  })

  it('pratos param no total do plano, com ou sem categoria', async () => {
    const r = await newRestaurant()
    const cat = await newCategory(r)
    await addProducts(r, cat, 3)
    await addProducts(r, null, 2)
    await expect(addProducts(r, null, 1)).rejects.toThrow(/plan_limit_exceeded:max_products/)
    await db.exec(`delete from public.categories where id = '${cat}'`)
    await expect(addProducts(r, null, 1)).rejects.toThrow(/plan_limit_exceeded:max_products/)
    await setPlan('pro')
    await addProducts(r, null, 1)
  })

  it('no limite, trocar de categoria e editar continuam livres', async () => {
    const r = await newRestaurant()
    const cat = await newCategory(r)
    await addProducts(r, null, 5)
    expect(
      await rows(`update public.products set price = 12, category_id = '${cat}' returning id`),
    ).toHaveLength(5)
  })

  it('primeiro cardápio criado sem outro no ar já fica ativo', async () => {
    const r = await newRestaurant()
    await db.exec('delete from public.menus')
    await db.exec(`select public.create_menu('${r.id}', 'Almoço', 'almoco')`)
    expect(await rows('select is_active from public.menus')).toEqual([{ is_active: true }])
  })
})

describe('vencimento do plano', () => {
  async function subscribe(status: string, end: string) {
    await as('postgres')
    await db.exec(`update public.restaurants set plan = 'pro', subscription_status = '${status}',
      current_period_end = ${end}, theme = '{"enabled":true}', whatsapp = '11999998888', orders_enabled = true
      where user_id = '${OWNER}'`)
    await as('authenticated', OWNER)
  }

  it.each([
    ['active', 'null', true],
    ['manual', 'null', true],
    ['active', `now() + interval '1 day'`, true],
    ['active', `now() - interval '2 days'`, true],
    ['active', `now() - interval '4 days'`, false],
    ['trialing', `now() - interval '4 days'`, false],
    ['canceled', `now() + interval '1 day'`, true],
    ['canceled', `now() - interval '1 hour'`, false],
    ['canceled', 'null', false],
    ['paused', `now() + interval '9 days'`, false],
  ])('%s até %s: pago = %s', async (status, end, paid) => {
    const r = await newRestaurant()
    await subscribe(status, end)
    const [{ d }] = await rows<{ d: Record<string, unknown> }>(`select public.public_restaurant('boteco') d`)
    expect(d.orders_enabled).toBe(paid)
    expect(d.theme).toEqual(paid ? { enabled: true } : null)
    for (let i = 0; i < 3; i++) await newCategory(r, `C${i}`)
    const fourth = newCategory(r, 'C4')
    if (paid) await fourth
    else await expect(fourth).rejects.toThrow(/max_categories_per_menu/)
  })

  it('plano vencido não apaga pratos nem tira o cardápio do ar', async () => {
    const r = await newRestaurant()
    await setPlan('pro')
    await addProducts(r, null, 40)
    await subscribe('active', `now() - interval '30 days'`)
    await expect(rows(`update public.restaurants set theme = '{}' returning id`)).rejects.toThrow(
      /customization/,
    )
    await as('anon')
    expect(await rows(`select id from public.products where restaurant_id = '${r.id}'`)).toHaveLength(40)
  })
})

describe('ordem', () => {
  it('novos itens entram no fim e a ordem salva é respeitada', async () => {
    const r = await newRestaurant()
    const a = await newCategory(r, 'A')
    const b = await newCategory(r, 'B')
    const list = () => rows<{ id: string }>('select id from public.categories order by position')
    expect((await list()).map((c) => c.id)).toEqual([a, b])
    await db.exec(`select public.reorder_categories('${r.id}', array['${b}','${a}']::uuid[])`)
    expect((await list()).map((c) => c.id)).toEqual([b, a])
    const ids = ((await addProducts(r, a, 3)) as { id: string }[]).map((p) => p.id).reverse()
    await db.exec(`select public.reorder_products('${r.id}', array['${ids.join("','")}']::uuid[])`)
    const saved = await rows<{ id: string }>('select id from public.products order by position')
    expect(saved.map((p) => p.id)).toEqual(ids)
  })

  it('outra conta não reordena nem mistura itens alheios', async () => {
    const r = await newRestaurant()
    const a = await newCategory(r, 'A')
    await as('authenticated', OTHER)
    await expect(
      db.exec(`select public.reorder_categories('${r.id}', array['${a}']::uuid[])`),
    ).rejects.toThrow(/forbidden/)
    const mine = await newRestaurant('outro')
    await db.exec(
      `select public.reorder_categories('${mine.id}', array[gen_random_uuid(), '${a}']::uuid[])`,
    )
    await as('authenticated', OWNER)
    expect(await rows('select position from public.categories')).toEqual([{ position: 1 }])
  })
})

describe('dados do restaurante', () => {
  it('dono salva contato e horário; formato inválido é recusado', async () => {
    await newRestaurant()
    await db.exec(`update public.restaurants set address = 'Rua A, 1', whatsapp = '11999998888',
      phone = '1133334444', opening_hours = '[[],[{"open":"11:00","close":"15:00"}],[],[],[],[],[]]',
      time_zone = 'America/Manaus', orders_enabled = true, delivery_enabled = true`)
    for (const bad of [`whatsapp = '(11) 9999'`, `opening_hours = '{}'`, `time_zone = 'Europe/Paris'`]) {
      await expect(db.exec(`update public.restaurants set ${bad}`)).rejects.toThrow(/check constraint/)
    }
    await as('anon')
    const [{ d }] = await rows<{ d: Record<string, unknown> }>(`select public.public_restaurant('boteco') d`)
    // No Free o contato aparece, mas o pedido pelo WhatsApp não.
    expect(d).toMatchObject({ address: 'Rua A, 1', whatsapp: '11999998888', orders_enabled: false })
    for (const secret of ['plan', 'user_id', 'current_period_end']) expect(d).not.toHaveProperty(secret)
    expect(await rows(`select public.public_restaurant('nao-existe') d`)).toEqual([{ d: null }])
  })
})

describe('cardápio público', () => {
  it('vem inteiro de uma vez, só com o cardápio ativo e os pratos disponíveis', async () => {
    const r = await newRestaurant()
    await setPlan('enterprise')
    const cat = await newCategory(r)
    const [on, off] = await addProducts(r, cat, 2)
    await db.exec(`update public.products set is_available = false where id = '${off.id}'`)
    const [other] = await rows<{ id: string }>(`select id from public.create_menu('${r.id}', 'Almoço', 'almoco', false)`)
    await addProducts({ id: r.id, menuId: other.id }, null, 1)
    await as('anon')
    const [{ d }] = await rows<{ d: Record<string, unknown> }>(`select public.public_menu('boteco') d`)
    expect(d.restaurant).toEqual((await rows(`select public.public_restaurant('boteco') d`))[0].d)
    expect(d.categories).toEqual([{ id: cat, name: 'Pratos' }])
    expect(d.products).toEqual([
      expect.objectContaining({ id: on.id, category_id: cat, name: 'Prato 1', price: 10, is_available: true }),
    ])
    expect(await rows(`select public.public_menu('nao-existe') d`)).toEqual([{ d: null }])
  })
})

describe('erros do site', () => {
  it('visitante registra, repetição só conta, e apenas o admin lê e apaga', async () => {
    await as('anon')
    for (let i = 0; i < 3; i++) await db.exec(`select public.log_client_error('Falhou', 'x.js:1', '/m/a')`)
    await expect(rows('select * from public.client_errors')).rejects.toThrow(/permission denied/)
    await as('authenticated', OWNER)
    expect(await rows('select id from public.client_errors')).toEqual([])
    expect(await rows('delete from public.client_errors returning id')).toEqual([])
    await as('authenticated', ADMIN)
    expect(await rows('select message, occurrences from public.client_errors')).toEqual([
      { message: 'Falhou', occurrences: 3 },
    ])
    expect(await rows('delete from public.client_errors returning id')).toHaveLength(1)
  })

  it('tem teto de linhas', async () => {
    await as('anon')
    await db.exec(`select public.log_client_error('Erro ' || g) from generate_series(1, 320) g`)
    await as('authenticated', ADMIN)
    expect(await rows('select count(*)::int n from public.client_errors')).toEqual([{ n: 300 }])
    await db.exec('delete from public.client_errors')
  })
})

describe('administração', () => {
  it('só o admin usa as funções de administração', async () => {
    const r = await newRestaurant()
    for (const sql of [
      'select * from public.admin_list_restaurants()',
      'select public.admin_overview()',
      'select * from public.admin_list_accounts()',
      'select public.admin_space()',
      `select public.admin_transfer_restaurant('${r.id}', 'outro@x')`,
    ]) {
      await expect(rows(sql)).rejects.toThrow(/forbidden/)
    }
  })

  it('admin vê dono, plano que vale e totais', async () => {
    await newRestaurant()
    await as('authenticated', ADMIN)
    expect(await rows(`select * from public.admin_list_restaurants() where slug = 'boteco'`)).toMatchObject([
      { owner_email: 'dono@x', owner_is_admin: false, effective_plan: 'free', menus_count: 1 },
    ])
    const [{ o }] = await rows<{ o: unknown }>('select public.admin_overview() o')
    expect(o).toMatchObject({ accounts: 3, accounts_without_restaurant: 1, open_tickets: 0 })
  })

  it('admin vê o contato do dono e as contas sem restaurante', async () => {
    const r = await newRestaurant()
    await as('postgres')
    await db.exec(`update public.restaurants set whatsapp = '11999999999' where id = '${r.id}'`)
    await as('authenticated', ADMIN)
    const accounts = await rows<{ email: string }>('select * from public.admin_list_accounts()')
    expect(accounts.find((a) => a.email === 'dono@x')).toMatchObject({
      is_admin: false,
      email_confirmed: false,
      restaurants: [{ id: r.id, name: 'Boteco', whatsapp: '11999999999', phone: null }],
    })
    expect(accounts.find((a) => a.email === 'outro@x')).toMatchObject({ restaurants: [] })
    expect(accounts.find((a) => a.email === 'admin@x')).toMatchObject({ is_admin: true })
  })

  it('admin vê o espaço ocupado, por restaurante, e as fotos sem uso', async () => {
    const r = await newRestaurant()
    const [dish] = await addProducts(r, null, 1)
    await as('postgres')
    const url = (file: string) => `https://x.supabase.co/storage/v1/object/public/product-images/${r.id}/${file}`
    await db.exec(`
      update public.products set image_url = '${url('a-g.jpg')}' where id = '${dish.id}';
      update public.restaurants set theme = '{"logo_url": "${url('branding/logo.webp')}"}' where id = '${r.id}';
      insert into storage.objects (bucket_id, name, metadata, created_at)
      select 'product-images', name, '{"size": 1000}', now() - age::interval from (values
        ('${r.id}/a-g.jpg', '2 days'), ('${r.id}/a-p.jpg', '2 days'), ('${r.id}/branding/logo.webp', '2 days'),
        ('${r.id}/trocada-g.jpg', '2 days'), ('${r.id}/enviando-g.jpg', '1 minute'), ('apagado/b.jpg', '2 days')
      ) f(name, age);
    `)
    await as('authenticated', ADMIN)
    const [{ s }] = await rows<{ s: Record<string, unknown> }>('select public.admin_space() s')
    await as('postgres')
    await db.exec('delete from storage.objects')
    expect(s).toMatchObject({
      files_bytes: 6000,
      files_count: 6,
      unused_bytes: 2000,
      unused_count: 2,
      restaurants: [{ id: r.id, name: 'Boteco', bytes: 5000, files: 5 }],
    })
    expect(s.database_bytes).toBeGreaterThan(0)
    expect(s.tables).toContainEqual({ name: 'products', bytes: expect.any(Number) })
  })

  it('admin não cria restaurante', async () => {
    await as('authenticated', ADMIN)
    await expect(newRestaurant('do-admin')).rejects.toThrow(/platform admin/)
  })

  it('voltar para o Free limpa vencimento e fica na auditoria', async () => {
    const r = await newRestaurant()
    await as('authenticated', ADMIN)
    const set = (plan: string) =>
      db.exec(`select public.admin_set_restaurant_plan_status('${r.id}', '${plan}', 'active', '2030-01-01', 'Pix')`)
    await set('pro')
    await set('free')
    expect(
      await rows(`select plan, subscription_status, current_period_end from public.restaurants where id = '${r.id}'`),
    ).toEqual([{ plan: 'free', subscription_status: 'manual', current_period_end: null }])
    expect(await rows(`select id from public.admin_audit_logs where restaurant_id = '${r.id}'`)).toHaveLength(2)
  })

  it('transfere o restaurante para outra conta de cliente', async () => {
    const r = await newRestaurant()
    await as('authenticated', ADMIN)
    const move = (email: string) =>
      db.exec(`select public.admin_transfer_restaurant('${r.id}', '${email}')`)
    await expect(move('ninguem@x')).rejects.toThrow(/account not found/)
    await expect(move('admin@x')).rejects.toThrow(/platform admin/)
    await expect(move('antigo@x')).rejects.toThrow(/already has a restaurant/)
    await move('Outro@x')
    await as('authenticated', OTHER)
    expect(await rows('select id from public.restaurants')).toEqual([{ id: r.id }])
    await as('authenticated', OWNER)
    expect(await rows('select id from public.restaurants')).toEqual([])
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
      `select * from public.admin_list_restaurants()`,
      `select public.reorder_products('${r.id}', '{}')`,
      `select public.effective_plan('pro', 'active', null)`,
    ]) {
      await expect(rows(sql)).rejects.toThrow(/permission denied/)
    }
  })
})
