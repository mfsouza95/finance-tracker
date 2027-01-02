# Finance Tracker

Aplicação de orçamento pessoal em português, com valores em reais. Você distribui a renda do mês entre Essencial, Lazer e Investimento, registra gastos e confere quanto ainda pode gastar. Cada pessoa acessa os próprios dados com uma conta do Supabase.

Consulte as [regras de negócio](docs/BUSINESS_RULES.md) para entender cada painel, conferir os cálculos e saber como o tracker trata parcelas, reservas e meses fechados.

## Como usar

1. Entre com e-mail e senha, link por e-mail ou Google. Abra o mês com a renda líquida e, se quiser, informe o fechamento da fatura e o dia do pagamento.
2. Confira a divisão inicial de 50/30/20. Em **Ajustar mês**, escolha outro preset ou informe três percentuais inteiros que somem 100.
3. Em **Lançar gasto**, confira o mês, informe o valor, escolha o pote, a categoria ou uma reserva ativa e selecione Pix, Débito ou Crédito. Digite o valor a partir dos centavos. Por exemplo, `2590` vira R$ 25,90. Ao colar, use o valor em reais, como `25,90`. A data da compra pode ficar fora do mês escolhido.
4. Cadastre assinaturas e compras parceladas em **Recorrentes**. Use o lápis para alterar o pote, a categoria ou o pagamento. Desmarque a atualização dos meses abertos se quiser aplicar a mudança só a lançamentos futuros.
5. Ao fechar o mês, confira o investimento previsto e confirme quanto investiu de fato. Para corrigir um mês fechado, reabra-o e feche novamente depois dos ajustes.

## Telas

| Tela | O que você encontra |
| --- | --- |
| Mês (`/`) | Essencial e Lazer mostram o saldo e o Ritmo diário e semanal. Expanda **Ritmo total** para consultar os valores combinados. A região de apoio reúne Visão do mês, Recorrentes e Planejamento. Selecione um pote para filtrar o extrato por data de pagamento. Expanda o lançamento para consultar os detalhes e as ações disponíveis. |
| Métricas (`/metricas`) | Extrato completo com busca e filtros, grupos por categoria e totais por pagamento. Em mês aberto, use **Gerenciar categorias** no pote correspondente para criar, arquivar ou restaurar categorias. O seletor mostra os meses já cadastrados, abertos e fechados. Lançamentos sem método aparecem em **Não informado**. |
| Reservas (`/reservas`) | Extratos, depósitos, ativação, conclusão e recuperação de reservas com exclusão pendente. |
| Cofrinhos (`/cofrinhos`) | Valores separados para objetivos de compra e progresso de cada meta. |
| Histórico (`/historico`) | Resumos dos meses fechados e movimentações das reservas concluídas. |

### Como interpretar os valores

Com R$ 5.000 de renda e divisão 50/30/20, o mês começa com R$ 2.500 para Essencial, R$ 1.500 para Lazer e R$ 1.000 para Investimento. Se entrar um extra de R$ 200, Lazer passa a R$ 1.700. Gastando R$ 2.300 em Essencial e R$ 1.600 em Lazer, sobram R$ 300. O investimento previsto fica em **R$ 1.300**.

- **Saldo dos potes.** Cada gasto reduz o saldo do pote. Categorias organizam as compras e não têm limites próprios. Gastos acima do orçamento reduzem o investimento previsto.
- **Reservas e cofrinhos.** O depósito já conta como gasto do pote. Usar o saldo de uma reserva ativa não cobra o orçamento pela segunda vez. Métricas segue o mesmo critério do Resumo.
- **Ritmo.** Acompanha o mês aberto mais recente, com referências diárias e semanais. O prazo é o fechamento da fatura ou, na ausência dele, o fim do mês. **Recalcular** redistribui o saldo e reinicia a contagem do período. Depósitos reduzem o saldo disponível, mas ficam fora do consumo diário e semanal.
- **Datas.** O cabeçalho mostra o estado e as datas do mês selecionado. O aviso da fatura acompanha o último mês aberto e identifica esse mês quando a seleção é diferente. O fechamento é manual. Depósitos e transferências de saldo de reservas para extras usam o mês aberto mais recente.

## Desenvolvimento local

Use Node.js 22, pnpm 11.1.1 e Docker com suporte a containers Linux. A CLI do Supabase é uma dependência do projeto.

### 1. Preparar o ambiente

Na raiz do repositório, execute:

```sh
pnpm install --frozen-lockfile
```

O provedor Google está habilitado em [supabase/config.toml](supabase/config.toml). Para usá-lo, configure `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` e `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` conforme o [guia de deploy](docs/DEPLOY.md). Para testar apenas por e-mail, use valores fictícios nessas duas variáveis no ambiente local, como na CI.

```sh
pnpm exec supabase start
pnpm exec supabase status
```

### 2. Conectar o frontend

Crie `.env.local` a partir de [.env.example](.env.example) se o arquivo ainda não existir. Use a chave **publishable** da instância local indicada no passo anterior.

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_PUBLISHABLE_KEY=<chave-publica-local>
```

Tudo que começa com `VITE_` pode aparecer no navegador. Nunca use a chave de serviço, senhas ou segredos OAuth nessas variáveis.

```sh
pnpm dev
```

Abra o [tracker local](http://127.0.0.1:5175/). O banco começa vazio. Crie uma conta de teste ou use o link de acesso enviado ao [Mailpit local](http://127.0.0.1:54324/). O [Supabase Studio](http://127.0.0.1:54323/) permite inspecionar o banco. Use sempre o mesmo endereço e perfil de navegador para manter a sessão.

### 3. Atualizar o banco e testar

**O comando `db reset --local` apaga os dados da instância selecionada.** Para aplicar migrations pendentes ao banco de desenvolvimento sem recriá-lo, execute `pnpm exec supabase migration up --local`. Se houver uma cópia de produção, faça os testes de reset em outra instância, com identificador e portas próprios.

| Comando | Finalidade |
| --- | --- |
| `pnpm typecheck` | Verificar tipos |
| `pnpm lint` | Executar ESLint |
| `pnpm test` | Rodar os testes unitários com Vitest |
| `pnpm build` | Verificar tipos e gerar a aplicação em `dist/` |
| `pnpm exec supabase db reset --local` | Recriar o banco descartável pelas migrations |
| `pnpm exec supabase test db --local` | Rodar a suíte SQL com pgTAP |

Consulte o [roteiro de testes manuais](docs/manual-test-belt.md) e os [critérios de validação por tipo de alteração](AGENTS.md#testing-requirements). Alterações exclusivamente visuais ou de documentação podem dispensar a suíte SQL conforme o filtro da [CI](.github/workflows/ci.yml).

## Arquitetura e publicação

- React, TypeScript, Vite e React Router formam a aplicação web. Tailwind, shadcn/ui e Radix compõem a interface.
- [src/features](src/features) reúne as funcionalidades. TanStack Query mantém o cache persistido. O logout limpa o cache do usuário.
- [src/lib/money.ts](src/lib/money.ts) concentra a divisão do orçamento e a formatação de valores em centavos inteiros.
- [Migrations](supabase/migrations) e [testes SQL](supabase/tests) definem o contrato do Postgres, as políticas de isolamento por usuário e as operações atômicas.

A Vercel publica o frontend a partir da `main`. A integração do Supabase aplica as migrations separadamente. Mudanças em migrations ou testes SQL passam por branch e PR. Confira os dois deploys após o merge. O [guia de operação](docs/DEPLOY.md) cobre configuração, backups e manutenção.
