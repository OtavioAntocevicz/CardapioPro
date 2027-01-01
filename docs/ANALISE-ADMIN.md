# Administração: o que existe e o que vale fazer

Análise de 31/12/2026, feita lendo as telas de `/admin`, as funções do banco e as permissões. Tamanho: P, M ou G. Nenhum item da lista precisa de plano pago.

## Situação em 31/12/2026

| Itens | Situação |
| --- | --- |
| 2, 4, 6, 8, 9, 10, 11 | Feitos |
| 1 (pagamentos), 3 (cópia de segurança), 5 (ver como o cliente) | Adiados por decisão do dono do projeto |
| 7 (funil) | Descartado: o cadastro é curto |

Como ficou:

- **Cliente parado** é quem não abre o painel há 30 dias. Dois meses sem alterar o cardápio não serve de sinal: um restaurante satisfeito pode passar meses sem mudar nada. A data vem da renovação da sessão, porque quem fica conectado não digita a senha de novo.
- **Acessos** contam uma vez por dia em cada aparelho e ignoram aparelhos com conta aberta. Só o total por dia é guardado, por 400 dias.
- **Autenticador** vale por 48 horas ou até sair. A exigência está no banco (`admin_session_ok`), não só na tela. Se o celular for perdido, apague o cadastro no SQL Editor do Supabase: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'EMAIL_DO_ADMIN')`.
- **Fotos** de prato, cardápio, logo e capa excluídos ou trocados já saem na hora. O botão em Espaço usado apaga as que sobraram de falhas. Textos e preços ocupam poucos KB, então não vale apagar dados de clientes para ganhar espaço.

## O que existia antes

| Tela | Resolve | Falta |
| --- | --- | --- |
| Resumo | Receita, acessos do dia, pendências, espaço usado | Evolução mês a mês |
| Restaurantes | Busca, situação do plano, mudar plano, mudar dono | Uso real, anotações, prévia do painel do cliente |
| Contas | Email, contato, último acesso | Qualquer ação: reenviar confirmação, recuperar senha, excluir |
| Chamados | Status e resposta pelo WhatsApp | Anotação do que foi combinado |
| Erros | Erros do site com detalhes | Restaurante afetado |

## Feito agora: espaço usado

O resumo mostra quanto o banco e as fotos ocupam do plano grátis do Supabase (500 MB e 1 GB) e avisa a partir de 70%. **Ver detalhes** lista as fotos por restaurante, o tamanho de cada tabela e as fotos que ninguém usa mais.

O tráfego (5 GB por mês) não pode ser lido pelo banco. Só aparece no painel do Supabase.

## Entrar como o cliente: vale, mas só para olhar

Há três formas de fazer:

| Forma | Avaliação |
| --- | --- |
| Entrar na conta do cliente de verdade | **Não fazer.** O que você mudar fica registrado como se fosse o cliente, e quem invadir a conta de administrador controla todos os restaurantes |
| Ver o painel do cliente sem poder salvar | **Recomendado.** Resolve "o que você está vendo aí?" no suporte, sem risco de estragar nada |
| Editar o cardápio pelo cliente | **Depois.** Útil para vender o cadastro pronto. Precisa ser gravado em nome do administrador, com histórico |

Para a forma recomendada: faixa fixa "Você está vendo o painel de Fulano", botão de sair, registro de quem abriu e quando, e um trecho na Política de privacidade. O trecho deve passar pela revisão jurídica.

## Prioridade 1: antes dos primeiros clientes pagantes

| # | Recurso | Tam. | Por quê |
| --- | --- | --- | --- |
| 1 | Registro de pagamentos (valor, data, meses) | M | Hoje a receita é estimada: clientes em dia vezes o preço do Pro. Desconto e Enterprise ficam de fora. Registrar o Pix já renovaria o vencimento |
| 2 | Cobrança pelo WhatsApp em um toque | P | Mensagem pronta com nome, valor e vencimento em "Precisa de você". Hoje você escreve cada uma |
| 3 | Cópia de segurança do banco | M | O plano grátis não tem backup diário. O repositório é público, então a cópia **não** pode sair por ele: precisa de um destino privado |
| 4 | Verificação em duas etapas do administrador | M | Uma senha vazada dá acesso aos contatos e planos de todos |
| 5 | Ver o painel do cliente sem editar | M | Descrito acima |

## Prioridade 2: com os primeiros clientes

| # | Recurso | Tam. | Por quê |
| --- | --- | --- | --- |
| 6 | Visitas por restaurante | M | Hoje só existe o total do dia. Mostra quem usa e quem vai cancelar, e serve de argumento de venda no painel do cliente |
| 7 | Funil de entrada | P | Conta criada, restaurante, primeiro prato, primeira foto, Pro. Mostra onde as pessoas desistem. Os dados já existem |
| 8 | Clientes parados | P | Quem não entra há 30 dias ou tem cardápio vazio, com botão de WhatsApp |
| 9 | Ações nas contas | M | Reenviar confirmação, enviar recuperação de senha e excluir a conta, que hoje depende de chamado |
| 10 | Anotações por restaurante | P | O que foi combinado, desconto, quem indicou |
| 11 | Limpar fotos sem uso | P | A tela nova já mostra quantas são. Falta apagar com confirmação |

## Prioridade 3: quando a base crescer

| # | Recurso | Tam. | Por quê |
| --- | --- | --- | --- |
| 12 | Avisos para os clientes | M | Faixa no painel para novidade ou manutenção |
| 13 | Gráficos por mês | M | Receita, novos clientes e cancelamentos. Dependem do item 1 |
| 14 | Exportar planilha | P | Clientes e pagamentos para o contador |
| 15 | Histórico de tudo que o administrador faz | P | Hoje só registra plano e transferência |
| 16 | Mais de um administrador, com permissões | G | Só quando houver alguém para atender |
| 17 | Preços e limites editáveis na tela | M | Hoje mudam no código. Mudança rara, pouco ganho |

## Ordem sugerida

Itens 1 e 2 juntos, porque usam os mesmos dados. Depois 3 e 4, que protegem o que já existe. Em seguida 5 e 6.
