# CardápioPro: análise para lançar em 2027

Análise de dezembro de 2026. Os problemas de banco foram reproduzidos rodando o SQL do projeto em um Postgres descartável.

## Resumo

A base é boa: React 19, TypeScript, Supabase com RLS, carregamento por rota, CI, lint, testes e build passando.

**Situação em 27/12/2026:** as P0 estão em produção. As etapas A e B da P1 foram feitas em 28/12/2026, sem os itens que geram custo. Falta a revisão jurídica dos textos legais.

## Como o projeto está montado

| Parte | O que é |
| --- | --- |
| Frontend | SPA Vite, 20 páginas, painel em `/app`, cardápio público em `/m/:slug` |
| Backend | Só Supabase (Auth, Postgres, Storage). As regras de negócio ficam em funções SQL |
| Dados | `restaurants` → `menus` → `categories` → `products`, mais `platform_admins`, `admin_audit_logs` e `support_notifications` |
| Planos | Free, Pro e Enterprise, alterados à mão pelo admin |
| Hospedagem | Cloudflare Workers, plano grátis. A Vercel fica no ar até a troca de endereço |

## P0: feita no código

| # | Problema | Como ficou |
| --- | --- | --- |
| 1 | Dono mudava o próprio plano | O dono só grava nome, slug e tema. Plano, status e vencimento mudam apenas pela função de admin |
| 2 | Limites de plano contornáveis | Sem INSERT direto nas tabelas. Itens sem categoria, troca de categoria e cadastros simultâneos também respeitam o limite. O tema, que é recurso pago, passou a ser barrado no banco para o Free |
| 3 | Restaurante novo sem cardápio | Nasce com o cardápio "Principal" ativo. Quem já existia sem cardápio ganha um. Categorias e Produtos explicam o que fazer quando não há cardápio |
| 4 | Dados internos públicos | Visitante lê só id, nome, slug e tema |
| 5 | Sem recuperação de senha | Telas `/recuperar-senha` e `/nova-senha` |
| 6 | `1.234,50` virava `1,234` | Lê o formato brasileiro e recusa valor ambíguo em vez de adivinhar |
| 7 | Banco de produção a conferir | Localizado: projeto `cardapioPro`, ativo, com as colunas que a migração usa. Continua no Supabase |
| 8 | Sem termos e privacidade | Páginas `/termos` e `/privacidade`, aceite no cadastro e exclusão de conta pelo Suporte |

As regras 1 a 4 têm testes que rodam as migrações reais em um Postgres em memória (`supabase/tests`).

### No ar

O site e a migração estão em produção desde 27/12/2026. As próximas migrações são aplicadas pelo Supabase a cada merge na `main`.

### O que falta

Revisão jurídica dos Termos e da Política de privacidade. O envio de email (SMTP pelo Gmail) e o Site URL foram configurados e testados em 27/12/2026.

## P1: etapas A e B feitas

| Item | Como ficou |
| --- | --- |
| Prévia do link | WhatsApp, Facebook, Telegram e outros mostram nome e foto (banner, prato ou logo, nessa ordem) |
| Endereço, horário e telefone | Em Restaurante. O cardápio mostra se está aberto agora, com fuso e fechamento após a meia-noite |
| Ordenar categorias e pratos | Setas de subir e descer |
| Fotos | Reduzidas no navegador antes do envio. Limite de 5 MB no banco. Foto trocada ou de prato excluído é apagada |
| Erros e dependências | Registro próprio em `/admin/erros`, sem identificar o visitante. Pacotes de produção sem alertas e CI no Node 24 |
| Pedido pelo WhatsApp | Pronto, mas desligado em todos os planos desde 30/12/2026 (`ORDERS_AVAILABLE`) |
| Preço e limites | Pro a R$ 39,90 por mês. Free com 5 pratos e 3 categorias, Pro com 50 e 10, os dois com 1 cardápio. Enterprise com 100 pratos, 50 categorias e 5 cardápios |
| Vencimento | Vale até a data mais 3 dias. Depois volta aos limites do Free sem apagar nada nem sair do ar |
| Administração | Área `/admin` separada. Conta de administrador não tem restaurante nem entra no painel do cliente |

O preço é uma aposta inicial: com os custos fixos abaixo (cerca de US$ 25 por mês), é preciso ter alguns clientes pagando para empatar. Revise depois do teste com restaurantes reais.

### Adiado por gerar custo

| Item | Quando fica necessário |
| --- | --- |
| Domínio e email próprios | Antes de divulgar. Os emails saem de um Gmail pessoal, com limite diário |
| Supabase Pro (a partir de US$ 25 por mês) | O gratuito [pausa por inatividade](https://supabase.com/pricing) e não inclui backup diário |
| Cloudflare pago (US$ 5 por mês) | Se os cardápios chegarem perto de 100 mil acessos por dia. A barra em `/admin` avisa |

A confirmação de email no cadastro não tem custo. O site já está pronto para ela: basta ligar **Confirm email** no Supabase.

### Etapa C: quando a cobrança manual começar a pesar

| Item | Tam. | Mudança | Por quê |
| --- | --- | --- | --- |
| Cobrança recorrente automática | G | **Desceu** | Os primeiros clientes podem pagar por Pix, com o plano liberado na tela de admin que já existe. Automatizar antes de validar o preço é retrabalho. Candidato: Asaas, que [oferece Pix Automático em assinaturas pela API](https://docs.asaas.com/docs/oferta-automática-de-pix-automático-em-assinaturas-via-api); comparar taxas antes |
| Seletor de restaurantes do Enterprise | M | **Desceu** | Sem cliente pedindo, é melhor tirar o Enterprise da página de planos do que construir agora |

## P2: melhorias

- PDF pode cortar um prato ao meio na virada da página.
- "Definir como ativo" faz várias gravações separadas. Se uma falhar, o restaurante pode ficar sem cardápio ativo.
- Variações e adicionais (tamanho, borda, ponto da carne) e etiquetas de alérgenos, vegano e sem glúten.
- Estatísticas: visitas ao cardápio e pratos mais vistos.
- Dividir `CustomizationPage.tsx` (1.100 linhas).
- Testes automáticos das telas de cadastro e criação de prato. As regras do banco já têm.
- Excluir a conta sozinho, sem abrir chamado.

## P3: depois de ter clientes

- Horário automático por cardápio (almoço e jantar), promoções, vários idiomas.
- Pedido na mesa e painel da cozinha.
- Domínio próprio por restaurante, equipe com permissões.
- Importar o cardápio a partir de foto ou PDF.

## Ordem sugerida

1. Revisão jurídica dos textos.
2. Teste com 2 ou 3 restaurantes reais no Free.
3. Ajustar preço e limites com o que o teste mostrar.
4. Contratar os itens adiados e atender os primeiros clientes por Pix.
5. Etapa C.

---

## Análise visual

### O que deixava genérico

- Índigo e cinza azulado padrão do Tailwind, brilho no topo e três cartões com ícone: o visual de qualquer SaaS.
- O celular da página inicial mostrava retângulos cinza em vez de um cardápio.
- Prato sem foto virava um quadro cinza enorme com ícone de talher.
- O cardápio público listava tudo misturado, sem título de categoria, e o cabeçalho fixo ocupava a tela do celular.

### O que mudou

- **Identidade:** azulejo verde-garrafa de boteco, mostarda só para a ação principal, e a linha pontilhada entre prato e preço dos cardápios impressos.
- **Tipografia:** Gabarito nos títulos e Figtree no texto, servidas pelo próprio site.
- **Marca:** novo símbolo, favicon e ícones do app, que não existiam no manifesto.
- **Página inicial:** cardápio de exemplo interativo (boteco, pizzaria, cafeteria), feito com os componentes reais do produto. Os recursos aparecem como itens de cardápio, com o plano no lugar do preço.
- **Cardápio público:** pratos agrupados por categoria, barra de categorias fixa, itens sem foto em linha compacta e aviso próprio para falha de conexão.
- **Painel:** menu lateral verde, link do cardápio em destaque na visão geral e botões de excluir mais discretos.
- **Estúdio:** a prévia usa os mesmos componentes da página pública.
- **Correções no caminho:** estouro horizontal da tabela de planos no celular e o atraso em cascata das animações, que não funcionava.

Temas já salvos pelos restaurantes continuam com as cores e fontes escolhidas.
