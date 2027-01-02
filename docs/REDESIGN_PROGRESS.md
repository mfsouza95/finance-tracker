# Finance Tracker — Progresso do redesign

## Etapa 00 · Auditoria aprovada

O diagnóstico, a especificação e o plano incremental estão em `sketches/`. A branch `feat/ux-ui-redesign` foi criada a partir de `origin/main` em `e4c33b2`. O CI executa em pushes na main e em PRs. O guia de deploy identifica a main como origem de produção. A configuração externa das integrações não foi verificada. O PR fica para o fim do redesign.

### Decisões aprovadas para etapas futuras

- **Etapa 04** — Exibir saídas de reserva de origem indeterminada com tratamento neutro, identificação explícita e nome da reserva quando disponível. Manter fora dos totais dos potes, das métricas de gastos e do Ritmo. Preservar a consulta dos registros. A solução usa o contrato atual.
- **Etapa 05** — Usar o mês atual do calendário para o compromisso ativo, independente do mês selecionado. Mostrar período, total, divisão por pote e lista individual com indicadores. Somar modelos ativos aplicáveis, inclusive sem categoria. Excluir categorias arquivadas e parcelas fora da janela. Uma entrada excluída não cancela o modelo. O indicador é informativo, sem nova dedução ou reconstrução histórica.

### Backlog fora do redesign

- Redesign do Histórico.
- Análises históricas de recorrências.
- Identificação explícita da origem das saídas de reserva no contrato de dados, registrada como débito técnico.
- Simulador de compras.
- Redesign completo do formulário de lançamento.

## Etapa 01 · Design system

Commit `9b7fb75` publicado em `origin/feat/ux-ui-redesign`. O PR fica para o fim do redesign.

- [x] Centralizar tokens em `src/index.css`, com paleta escura revisada, tema claro e seleção pelo sistema. Ajustar os tons de texto e ação para contraste e preservar a identidade preto, branco e vermelho.
- [x] Reutilizar `Badge`, `Money`, `ProgressBar` e `BucketCard`. Tags textuais azul ardósia, violeta e âmbar identificam Essencial, Lazer e Reserva. Gastos comuns usam texto neutro. Saldos mantêm sinal e cor semântica.
- [x] Refinar botões, campos, diálogos e folhas, incluindo raios, foco, estados de interação e redução de movimento. Manter Geist e numerais tabulares.
- [x] Validar typecheck, lint, testes e build. Escopo de UI e Markdown conforme o filtro do CI.
- [ ] Revisar visualmente Home e Métricas nos dois temas, incluindo foco, valores largos e possíveis cortes. A prévia local expirou no navegador integrado e o controle do Firefox no Windows foi interrompido por falta de suporte à política de URLs. O servidor foi encerrado e os arquivos temporários removidos.

| Verificação | Baseline | Etapa 01 |
|---|---|---|
| `pnpm typecheck` | Aprovado | Aprovado |
| `pnpm lint` | Aprovado | Aprovado |
| `pnpm test` | 65 testes em 6 arquivos | 65 testes em 6 arquivos |
| `pnpm build` | Aprovado | Aprovado |

O contraste calculado para texto branco no botão primário foi 5,18:1 no escuro e 5,49:1 no claro. As três tags ficaram entre 5,96:1 e 6,90:1 nos dois temas. As bordas de campos medidas atingiram pelo menos 3,67:1. Esses valores correspondem aos tokens, com validação visual ainda pendente.

## Etapa 02 · Navegação, cabeçalho e fatura

Entrega validada e aprovada pelo proprietário. Commit local `42cf129` em `feat/ux-ui-redesign`. Etapa 03 autorizada.

- [x] Agrupar os cinco links em Geral e Planejamento. A barra recolhida usa 56 px no desktop, com ícones, nomes acessíveis e tooltips. No celular, a faixa de 24 px abre o menu. Preservar preferência no desktop, fechamento ao selecionar uma rota ou pressionar Escape no celular e retorno do foco.
- [x] Organizar o cabeçalho pela largura útil do shell. A partir de 720 px, alinhar título, seletor e ações na mesma linha. Em espaços menores, empilhar seletor e ações. Mostrar o estado aberto, fechado ou não cadastrado e identificar o destino na folha de lançamento.
- [x] Exibir datas do mês selecionado em uma faixa no cabeçalho. O aviso dispensável segue o último aberto. A contagem é atualizada na troca de dia e ao recuperar o foco. O prazo usa tratamento neutro até 10 dias, âmbar aos 5 e vermelho aos 3, hoje ou em atraso.
- [x] Em atraso, oferecer **Fechar mês** quando o mês acompanhado está selecionado. Caso contrário, **Ver mês aberto** navega à Home e seleciona o mês do aviso. A confirmação nomeia o período. O componente `MonthTotals` compartilha o cálculo do Resumo com o aviso e aguarda os dados de gastos e extras antes de permitir a confirmação.
- [x] Atualizar o guia do projeto, README, regras de negócio e roteiro manual. O escopo inclui apenas TSX, CSS e Markdown.
- [x] Executar `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm build` com sucesso. A suíte manteve 65 testes em seis arquivos. Uma verificação temporária de renderização estática com dados fictícios passou em 15 cenários de rotas, menu, estado do mês e prazos. Os arquivos de revisão foram removidos.
- [x] Validação do proprietário recebida. A prévia local excedeu o tempo de conexão no navegador integrado durante a verificação automatizada. A matriz de viewports segue prevista para a Etapa 06.

## Etapa 03 · Potes e Ritmo integrado

Etapa 03 validada e aprovada funcionalmente pelo proprietário. Commit local `c3bd36a` em `feat/ux-ui-redesign`. A composição permanece transitória até a conclusão da Etapa 05. A revisão e os refinamentos de layout ficam para a Etapa 06.

- [x] `Dashboard`, `BucketPanel` e `BucketCard` apresentam saldo, gasto, orçamento, percentual de consumo e Ritmo diário e semanal por pote. O texto admite consumo superior a 100% e a barra para em 100%. Com orçamento zero, **Sem orçamento** substitui o percentual.
- [x] `PaceSection` substitui `PaceCard` e mantém uma consulta por mês e dia, um controle de recálculo e o total expansível. Os dois cards identificam o último mês aberto quando ele difere da seleção. **Ver mês do ritmo** seleciona esse mês. Sem mês aberto, a seção indica indisponibilidade.
- [x] Reutilizar `computeBuckets`, `scopeBudgetCents`, `scopeSpentCents`, `bucketRest`, `spentInWindow` e `paceLeft`. As funções de cálculo, os hooks de snapshots, as chaves de cache e as escritas permanecem intactos. A leitura aguarda dados estáveis e o recálculo preserva os seis registros e seus baselines.
- [x] Manter gestão de categorias, grupos expansíveis e ações individuais. A composição intermediária tem sete cartões e preserva os cinco painéis de apoio. Os potes ficam lado a lado a partir de 640 px úteis. A coluna de apoio passa à direita a partir de 1280 px. A interação de filtro depende do extrato da Etapa 04.
- [x] Atualizar `AGENTS.md`, README, regras de negócio e roteiro manual. O escopo é TSX, CSS e Markdown.
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm build` passaram. A suíte passou de 65 para 69 testes em sete arquivos. Os quatro casos de `PaceSection.test.tsx` verificam os seis valores salvos, a diferença entre meses, depósitos, baselines, atrasos, fallback, ausência de mês aberto, orçamento zero e excesso de consumo. Os testes de `loadPeriod` cobrem a leitura sem gravação e concorrência entre abas.
- [ ] Conferir em navegador a composição, valores longos, rolagem, foco, recálculo, retry e persistência após recarregar. A renderização foi testada com cache fictício em memória. A prévia local nas etapas anteriores excedeu o tempo de conexão do navegador integrado. Não foi feita validação interativa com Supabase nesta etapa.

## Etapa 04 · Extrato e Métricas

Etapa 04 validada e aprovada pelo proprietário. Commit local `a882626` em `feat/ux-ui-redesign`. A composição visual segue transitória até a Etapa 05, com refinamentos previstos para a Etapa 06.

- [x] A Home reúne os lançamentos do mês selecionado por data efetiva decrescente. O desempate usa `created_at` com precisão de microssegundos e depois `id`, ambos decrescentes. O extrato deriva uma nova lista e conserva a ordem de cadastro para os grupos analíticos.
- [x] Os cards e os botões Todos, Essencial e Lazer compartilham a seleção. Repetir o clique no card volta a Todos. A troca de mês reinicia o filtro. **Ver todos em Métricas** abre `/metricas` com o mês compartilhado e o pote selecionado.
- [x] As saídas de reserva aparecem apenas em Todos com **Origem não identificada**, nome da reserva ou identificação de vínculo ausente. A opção aprovada preserva movimentos administrativos na consulta neutra. Nota, pagamento e estado do fundo não determinam a origem. O contrato explícito de origem permanece no backlog.
- [x] Depósitos permanecem no pote de origem, inclusive sem vínculo. As saídas de reserva e os extras ficam fora da base dos gastos. Totais de pagamentos, saldos e Ritmo continuam usando as consultas dos potes.
- [x] Métricas oferece busca por descrição ou categoria, filtros de pote, categoria, pagamento e data, além de grupos expansíveis com soma e quantidade. Os totais representam o mês inteiro. Grupos arquivados com histórico permanecem visíveis. A gestão de categorias por pote foi transferida para Métricas em mês aberto.
- [x] Manter edição de descrição e pagamento e exclusão confirmada nos lançamentos elegíveis. Saídas de reservas ativas têm os controles existentes em mês aberto. As demais saídas e os meses fechados permitem consulta. Reservas ganhou acesso ao histórico das reservas existentes.
- [x] Versionar as chaves das consultas ampliadas, mantendo prefixos de invalidação. As consultas paginam por intervalos estáveis e contagem exata para evitar truncamento pelo limite do PostgREST. Atualizar o guia, README, regras e roteiro de testes.
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm test` e `pnpm build` passaram. A suíte passou de 69 para 75 testes em nove arquivos. Os novos testes cobrem ordenação, filtros, depósitos, saídas, paginação, grupos arquivados e estados de mês. `supabase db reset --local` e `supabase test db --local` passaram na instância descartável `qa-0yneyn3e`, porta 56322, com 263 testes em 20 arquivos. A instância e o diretório temporário foram removidos.
- [x] Validação do proprietário recebida.

## Etapa 05 · Visão do mês, Recorrentes e Planejamento

Etapa 05 validada e aprovada pelo proprietário.

- A Home reúne seis componentes. Visão do mês destaca a previsão em aberto e o realizado após o fechamento. A comparação com a meta usa a previsão. Os controles de ajuste, extras, fechamento e reabertura continuam disponíveis.
- Recorrentes mostra o compromisso ativo do mês do calendário por pote e no total, com a lista individual e gestão. Modelos inativos, arquivados ou fora da janela ficam fora do indicador. O cálculo é informativo.
- Planejamento reúne saldos acumulados, estados e progresso das metas. Reservas e Cofrinhos concentram a gestão. O extrato mantém as ações elegíveis de lançamentos.
- Typecheck, lint, build e 78 testes em dez arquivos passaram. Os três novos testes de renderização cobrem elegibilidade dos modelos, previsão negativa e realizado, metas e atalhos. A primeira execução do teste de resumo usou cache vencido. A fixture agora mantém os dados válidos durante a renderização. Escopo TSX e Markdown, conforme filtro de UI do CI.
- Validação do proprietário recebida. A verificação automatizada usou dados em memória.

## Pendência para a Etapa 06

Conferir e corrigir o alinhamento vertical das pílulas e dos valores monetários no extrato unificado, inclusive com nomes longos e linhas quebradas. A etapa aguarda autorização.
