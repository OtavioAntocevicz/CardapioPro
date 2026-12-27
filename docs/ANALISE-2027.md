# CardápioPro: análise para lançar em 2027

Análise de dezembro de 2026. Os problemas de banco foram reproduzidos rodando o SQL do projeto em um Postgres descartável.

## Resumo

A base é boa: React 19, TypeScript, Supabase com RLS, carregamento por rota, CI, lint, testes e build passando.

**Situação em 27/12/2026:** o código das P0 está pronto. Falta aplicar no Supabase e configurar o envio de email (veja "O que falta para valer"). A P1 foi reavaliada e reordenada.

## Como o projeto está montado

| Parte | O que é |
| --- | --- |
| Frontend | SPA Vite, 20 páginas, painel em `/app`, cardápio público em `/m/:slug` |
| Backend | Só Supabase (Auth, Postgres, Storage). As regras de negócio ficam em funções SQL |
| Dados | `restaurants` → `menus` → `categories` → `products`, mais `platform_admins`, `admin_audit_logs` e `support_notifications` |
| Planos | Free, Pro e Enterprise, alterados à mão pelo admin |
| Hospedagem | Vercel (projeto `cardapio-pro`, plano Hobby) |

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

### O que falta para valer

1. Publicar o site novo e, logo em seguida, rodar `20261227200000_p0_security_and_onboarding.sql` no SQL Editor. Nessa ordem: o site antigo para de abrir cardápios depois do SQL.
2. No Supabase, liberar `/nova-senha` em Redirect URLs e configurar um SMTP próprio. Sem SMTP, [o Supabase só envia para membros da equipe](https://supabase.com/docs/guides/auth/auth-smtp).
3. Preencher `src/config/legal.ts` e pedir uma revisão jurídica dos dois textos.

## P1 reavaliada

O critério mudou de "o que falta no produto" para "o que impede o primeiro restaurante de pagar e continuar usando". Tamanho: P (pequeno), M (médio), G (grande).

### Etapa A: antes de convidar restaurantes para testar

| Item | Tam. | Mudança | Por quê |
| --- | --- | --- | --- |
| Domínio e email próprios, com confirmação de cadastro ligada | P | **Novo** | A recuperação de senha depende disso. Hoje a confirmação está desligada, e dá para criar conta com o email de outra pessoa |
| Prévia do link com nome e foto do restaurante | M | **Subiu** | O link circula no WhatsApp, e hoje todos aparecem como "CardápioPro" |
| Endereço, horário e telefone | M | Mantido | O cliente procura isso no cardápio, e o telefone é pré-requisito do pedido por WhatsApp |
| Ordenar categorias e pratos | M | **Subiu** | Quem cadastra 20 itens esbarra nisso no primeiro dia |
| Compressão e limite das fotos | P | **Subiu** | Foto original deixa o cardápio lento e consome o armazenamento gratuito |
| Monitoramento de erros e dependências | P | **Subiu** | Sem isso, os problemas do teste passam despercebidos. Inclui atualizar os 5 pacotes de produção com alerta e o Node do CI |

### Etapa B: antes de cobrar o primeiro cliente

| Item | Tam. | Mudança | Por quê |
| --- | --- | --- | --- |
| Pedido pelo WhatsApp | G | Mantido | É o melhor argumento para o Pro. Vem depois do telefone e do horário |
| Preço do Pro e limites novos | P | **Decisão sua** | Sugestão para testar: Free com 30 pratos no total, Pro sem limite prático. Contar por categoria confunde, e 50 pratos no Pro é pouco |
| Vencimento do plano | P | **Novo, separado da cobrança** | `current_period_end` não é verificado: plano vencido continua ativo |
| Supabase Pro | P | **Novo** | O gratuito [pausa por inatividade](https://supabase.com/pricing), e este projeto já foi pausado 4 vezes em 2026. O Pro inclui backup diário |
| Vercel Pro | P | Mantido | O Hobby é [só para uso não comercial](https://vercel.com/docs/plans/hobby) |

Custo fixo da etapa B: cerca de US$ 45 por mês (Supabase a partir de US$ 25 e Vercel US$ 20 por pessoa), sem impostos, domínio e email. O preço do Pro precisa partir daí.

### Etapa C: quando a cobrança manual começar a pesar

| Item | Tam. | Mudança | Por quê |
| --- | --- | --- | --- |
| Cobrança recorrente automática | G | **Desceu** | Os primeiros clientes podem pagar por Pix, com o plano liberado na tela de admin que já existe. Automatizar antes de validar o preço é retrabalho. Candidato: Asaas, que [oferece Pix Automático em assinaturas pela API](https://docs.asaas.com/docs/oferta-automática-de-pix-automático-em-assinaturas-via-api); comparar taxas antes |
| Seletor de restaurantes do Enterprise | M | **Desceu** | Sem cliente pedindo, é melhor tirar o Enterprise da página de planos do que construir agora |

## P2: melhorias

- Trocar o nome do restaurante também troca o link e quebra QR Codes impressos. Há um aviso, mas o link não deveria mudar sozinho.
- PDF mistura todos os cardápios, inclusive os inativos, e pode cortar um prato ao meio na virada da página.
- "Definir como ativo" faz várias gravações separadas. Se uma falhar, o restaurante pode ficar sem cardápio ativo.
- Logo e banner reaproveitam o mesmo endereço, então a troca pode demorar até 1 hora para aparecer.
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

1. Colocar a P0 no ar (os três passos acima).
2. Etapa A e teste com 2 ou 3 restaurantes reais no Free.
3. Etapa B, usando o que o teste mostrar para fechar preço e limites.
4. Primeiros clientes pagando por Pix.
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
