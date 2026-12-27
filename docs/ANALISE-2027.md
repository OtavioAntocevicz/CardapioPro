# CardápioPro: análise para lançar em 2027

Análise de dezembro de 2026. Os itens de banco marcados com **(testado)** foram reproduzidos rodando o SQL do projeto em um Postgres descartável.

## Resumo

A base é boa: React 19, TypeScript, Supabase com RLS, carregamento por rota, CI, lint, testes e build passando. Mas **ainda não dá para cobrar de clientes**. Três motivos principais:

1. qualquer lojista consegue se dar o plano Enterprise de graça;
2. o restaurante novo nasce sem cardápio, e o cadastro trava;
3. não existe cobrança: o preço do Pro ainda é "Em breve".

## Como o projeto está montado

| Parte | O que é |
| --- | --- |
| Frontend | SPA Vite, 16 páginas, painel em `/app`, cardápio público em `/m/:slug` |
| Backend | Só Supabase (Auth, Postgres, Storage). As regras de negócio ficam em funções SQL |
| Dados | `restaurants` → `menus` → `categories` → `products`, mais `platform_admins`, `admin_audit_logs` e `support_notifications` |
| Planos | Free, Pro e Enterprise, alterados à mão pelo admin |
| Hospedagem | Vercel (projeto `cardapio-pro`, plano Hobby) |

## P0: resolver antes de abrir para clientes

| # | Problema | Onde | O que fazer |
| --- | --- | --- | --- |
| 1 | **Dono muda o próprio plano (testado).** A regra `restaurants_owner_all` deixa o dono alterar qualquer coluna, inclusive `plan` | migração SQL | Tirar do usuário a permissão de escrever em `plan`, `subscription_status` e `current_period_end` |
| 2 | **Limites de plano contornáveis (testado).** Inserir direto na tabela ignora `create_menu`, `create_category` e `create_product`. Um Free criou 10 cardápios e 2 restaurantes. Produto sem categoria não tem limite nem pela função oficial | migração SQL | Bloquear INSERT direto, criar `create_restaurant` e contar também os itens sem categoria |
| 3 | **Restaurante novo nasce com zero cardápios (testado).** Em Categorias, o botão "Adicionar" fica desligado sem explicar. E o cardápio criado à mão nasce inativo, então o link público fica vazio | `createRestaurant`, `create_menu` | Criar um cardápio "Principal" já ativo junto com o restaurante |
| 4 | **Dados internos públicos (testado).** Um visitante sem login lista todos os restaurantes com `user_id`, plano e status | `restaurants_public_select` | Expor só nome, slug e tema por uma view ou função |
| 5 | **Não há recuperação de senha.** Quem esquece perde o acesso | `LoginPage` | Fluxo "Esqueci minha senha" e SMTP próprio no Supabase |
| 6 | **Preço com milhar é salvo errado.** `1.234,50` vira `1,234` | `ProductsPage`, `handleSubmit` | Interpretar o formato brasileiro e cobrir com teste |
| 7 | **Banco de produção a conferir.** O site aponta para o projeto `miqoudxeewqjmcfhuama`, que não aparece na conta Supabase conectada. Projetos gratuitos parados são pausados | Supabase | Confirmar que existe, está ativo e tem backup |
| 8 | **Sem termos de uso e política de privacidade.** O sistema guarda email e WhatsApp | site | Publicar as duas páginas e um caminho para excluir a conta (LGPD) |

## P1: necessário para vender

| # | Item | Por quê |
| --- | --- | --- |
| 9 | **Cobrança recorrente** (Pix e cartão) com webhook atualizando o plano | Hoje tudo é manual, e `current_period_end` não é verificado em lugar nenhum: plano vencido continua ativo |
| 10 | **Definir o preço do Pro** e revisar os limites | Free tem no máximo 15 itens com categoria e Pro tem 50 por cardápio. É pouco para muitos restaurantes |
| 11 | **Pedido pelo WhatsApp**: carrinho e mensagem pronta | É o recurso que mais aproxima o produto de uma venda para o restaurante |
| 12 | **Dados do restaurante**: endereço, horário, telefone, "aberto agora" | O cardápio público só mostra o nome |
| 13 | **Ordenar categorias e pratos** | A ordem é a de criação. Para subir um prato é preciso recriar |
| 14 | **Enterprise vende 3 restaurantes, mas o painel só abre o primeiro** | Falta o seletor. Implementar ou tirar da tabela |
| 15 | **Prévia do link no WhatsApp e Google** | Todo cardápio aparece como "CardápioPro", sem nome nem foto. Precisa de metadados gerados no servidor |
| 16 | **Imagens**: compressão, limite de tamanho e de tipo no bucket, limpeza das antigas | Foto original de celular deixa o cardápio lento e gasta armazenamento |
| 17 | **Hospedagem comercial** | O plano Hobby da Vercel é para uso não comercial. Cobrar exige o Pro ou outro provedor. Incluir domínio próprio |
| 18 | **Atualizar dependências** | `npm audit`: 37 alertas, 5 em pacotes que vão para produção. Nem todos afetam este uso, mas há correção disponível. O CI usa Node 20, já sem suporte |
| 19 | **Monitoramento de erros** | Hoje um erro no celular do cliente só vai para o console dele |

## P2: melhorias

- Trocar o nome do restaurante também troca o link e quebra QR Codes impressos. Há um aviso, mas o link não deveria mudar sozinho.
- PDF mistura todos os cardápios, inclusive os inativos, e pode cortar um prato ao meio na virada da página.
- "Definir como ativo" faz várias gravações separadas. Se uma falhar, o restaurante pode ficar sem cardápio ativo.
- Logo e banner reaproveitam o mesmo endereço, então a troca pode demorar até 1 hora para aparecer.
- Variações e adicionais (tamanho, borda, ponto da carne) e etiquetas de alérgenos, vegano e sem glúten.
- Estatísticas: visitas ao cardápio e pratos mais vistos.
- Dividir `CustomizationPage.tsx` (1.100 linhas).
- Testes: hoje cobrem utilitários e poucos componentes. Faltam cadastro, criação de prato e regras do banco.
- Uma migração por mudança, em vez de um arquivo SQL único.

## P3: depois de ter clientes

- Horário automático por cardápio (almoço e jantar), promoções, vários idiomas.
- Pedido na mesa e painel da cozinha.
- Domínio próprio por restaurante, equipe com permissões.
- Importar o cardápio a partir de foto ou PDF.

## Ordem sugerida

1. Itens 1 a 4 em uma migração única, com testes de banco.
2. Itens 5 a 8, dependências e monitoramento.
3. Teste com 2 ou 3 restaurantes reais no Free.
4. WhatsApp, dados do restaurante e ordenação.
5. Preço definido e cobrança no ar.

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
