# CardápioPro

SaaS de cardápio digital para restaurantes: painel admin (categorias, produtos, imagens) e cardápio público por slug (`/m/:slug`). Stack: React, Vite, TypeScript, Tailwind CSS, Zustand, TanStack Query, Supabase (Auth, Postgres, Storage) e PWA.

## Pré-requisitos

- Node.js 22 ou mais novo
- Conta e projeto no [Supabase](https://supabase.com)

## Configuração

1. Clone o repositório e instale dependências:

   ```bash
   npm install
   ```

2. Copie o exemplo de variáveis e preencha com os dados do seu projeto (Settings → API):

   ```bash
   cp .env.example .env
   ```

   - `VITE_SUPABASE_URL` — Project URL (`https://xxxx.supabase.co`)
   - `VITE_SUPABASE_ANON_KEY` — chave **anon** (JWT) do mesmo projeto

3. No Supabase, execute os arquivos de `supabase/migrations/` (SQL Editor → colar e rodar **um arquivo inteiro por vez**, nesta ordem):

   - `supabase/migrations/20260507150000_full_schema_single_file.sql` — schema único (menus, planos, auditoria, tema `jsonb`, RLS etc.; compatível com projeto novo ou base já existente)
   - `supabase/migrations/20261227200000_p0_security_and_onboarding.sql`: permissões, limites de plano no banco e cardápio inicial. Pode rodar mais de uma vez. Se reexecutar o primeiro arquivo, rode este e os seguintes de novo
   - `supabase/migrations/20261228010000_p1_plans_orders_admin.sql`: vencimento, limites novos, contato, ordem, erros e administração

4. Em Authentication:

   - habilite o provedor **Email**;
   - em **URL Configuration**, preencha **Site URL** e inclua em **Redirect URLs** `https://SEU-DOMINIO/nova-senha` e `http://localhost:5173/nova-senha`;
   - configure um **SMTP próprio**. Sem ele, o Supabase só envia email para membros da equipe do projeto, e a recuperação de senha não chega aos clientes.

5. Preencha `src/config/legal.ts` (responsável, CNPJ/CPF e email), usado nos Termos e na Política de privacidade.

### Publicar mudanças do banco automaticamente

A integração do Supabase com o GitHub aplica as migrações novas a cada merge na `main`. Funciona no plano gratuito. Configure uma vez, em **Project Settings → Integrations → GitHub Integration**:

1. **Authorize GitHub** e escolha este repositório.
2. **Working directory**: `.`
3. Ative **Deploy to production**, com a branch `main`.
4. **Enable integration**.

Regras para as migrações:

- Uma mudança por arquivo novo, com data e hora no nome. Não edite um arquivo já aplicado: ele não roda de novo.
- Sem `begin`/`commit`: a integração já roda cada arquivo em uma transação.
- O site e o banco publicam em paralelo. A migração precisa funcionar também com a versão anterior do site.

### Administração (você, dono da plataforma)

A conta de administrador é separada da conta de cliente: ela entra em `/admin`, não tem restaurante e não acessa o painel `/app`. Para ter um restaurante seu, use outro email.

1. No SQL Editor (uma vez), inclua seu usuário. O `user_id` é o UUID em Authentication → Users:

   ```sql
   insert into public.platform_admins (user_id)
   values ('cole-aqui-o-uuid-do-seu-usuario');
   ```

2. Entre pelo mesmo `/login`. O site leva o administrador para `/admin`:

   - **Resumo**: receita, planos vencendo, chamados e erros recentes.
   - **Restaurantes**: plano, vencimento, anotação do pagamento, histórico e troca de dono.
   - **Contas**: quem se cadastrou, último acesso e quem ainda não criou restaurante.
   - **Chamados**: pedidos de plano e suporte, com link para o WhatsApp.
   - **Erros do site**: falhas no navegador de clientes e visitantes.

### Planos e vencimento

- Preço do Pro: `PRO_MONTHLY_PRICE` em `src/data/plans.ts`.
- Limites: `src/config/planLimits.ts` **e** `plan_limits` no banco. Mude os dois juntos, com uma migração nova. O teste em `supabase/tests` acusa diferença.
- Pedido pelo WhatsApp: pronto, mas desligado em todos os planos. A chave é `ORDERS_AVAILABLE`, em `src/config/planLimits.ts`.
- Plano pago vale até o vencimento mais 3 dias. Depois a conta volta aos limites do Free, sem apagar nada nem tirar o cardápio do ar.

## Deploy na Cloudflare

O site roda no Worker `app`, em `https://app.cardapio-pro.workers.dev`. A cada push na `main`, a Cloudflare faz o build e publica (Workers & Pages → `app` → Settings → Build). Build: `npm run build`. Deploy: `npx wrangler deploy`.

- **`wrangler.json`**: rotas, contador e valores do Supabase. A chave `anon` é pública (vai no JavaScript do site). Nunca coloque ali a `service_role`.
- **`worker/index.ts`**: atende `/m/*` e `/api/*`. Robôs de prévia (WhatsApp, Facebook, Telegram e outros) recebem o nome e a foto do restaurante, e pessoas recebem o site. O resto é estático e não conta no limite.
- **Limite grátis**: 100 mil acessos por dia ao Worker. Ele soma cada acesso no banco D1 `cardapiopro-uso`, e o administrador vê a barra em `/admin`. A tabela está em `worker/migrations`.

Para testar localmente: `npm run build`, `npx wrangler d1 migrations apply cardapiopro-uso --local` e `npm run worker`. Depois de mudar o `wrangler.json`, rode `npm run worker:types`.

### Vercel (transição)

`cardapio-pro.vercel.app` continua no ar até a troca de endereço. Usa `vercel.json`, `api/menu-preview.ts` e as variáveis `VITE_SUPABASE_*` do painel. A barra de uso não aparece lá.

### Checklist antes do primeiro deploy

- [ ] Valores do Supabase conferidos em `wrangler.json`
- [ ] Todos os arquivos de `supabase/migrations/` aplicados, em ordem, no mesmo projeto Supabase
- [ ] SMTP próprio e Redirect URLs configurados; recuperação de senha testada com um email de fora da equipe
- [ ] `src/config/legal.ts` preenchido
- [ ] Bucket de storage `product-images` existe e políticas batem com as migrações (se usar fotos)

## CI (GitHub Actions)

No push/PR para `main` ou `master`, o workflow `.github/workflows/ci.yml` roda `lint`, `test:run` e `build`. O CI usa Node 24.

Os testes de `supabase/tests` executam as migrações reais em um Postgres em memória (PGlite) e conferem permissões e limites. Não precisam de Docker nem de um projeto Supabase.

## Scripts

| Comando            | Descrição                    |
| ------------------ | ---------------------------- |
| `npm run dev`      | Servidor de desenvolvimento  |
| `npm run build`    | Build de produção            |
| `npm run preview`  | Servir pasta `dist`          |
| `npm run lint`     | ESLint                       |
| `npm run test`     | Vitest (watch)               |
| `npm run test:run` | Vitest uma vez (CI / scripts)|

## Rotas

| Endereço | O que é |
|----------|---------|
| `/`, `/planos`, `/exemplo` | Site e cardápio de exemplo |
| `/m/:slug` | Cardápio público |
| `/app` | Cardápio: pratos, preços, link, QR Code e PDF |
| `/app/organizar` | Ordem de categorias e pratos, e os cardápios |
| `/app/restaurante`, `/app/visual`, `/app/plano`, `/app/suporte` | Dados da loja, aparência, plano e ajuda |
| `/admin` | Área do administrador |

## Visual

As cores, a fonte (Rethink Sans) e as classes comuns (`.card`, `.btn`, `.bento`) ficam em `src/index.css`. O cardápio do cliente tem folha própria, `src/components/menu/menu.css`, porque segue as cores escolhidas pelo restaurante. O laranja marca só o que está ligado ou a ação principal.

As fotos de exemplo em `src/assets/dishes` têm licença CC BY 2.0. Os créditos aparecem no rodapé da página inicial e não podem ser removidos enquanto as fotos forem usadas.

## Estrutura (frontend)

- `src/components`, `src/pages`, `src/layouts`, `src/hooks`, `src/services`, `src/store`, `src/routes`, `src/types`, `src/utils`

