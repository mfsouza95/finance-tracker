# Finance Tracker — Validação da Etapa 07

**Resultado** — O proprietário aprovou a Etapa 07 e encerrou as oito etapas do redesign. A reconciliação financeira passou. O extrato de reservas voltou a caber em 360 px, e os formulários testados mantiveram as ações acessíveis. A divergência anterior ao redesign na seleção do mês para movimentos de fundos ficou registrada como [dívida técnica independente](TECHNICAL_DEBT.md).

## Escopo e ambiente

Comparei o histórico desde `e4c33b2`, último commit antes do redesign, com `a04911a` e as mudanças locais em `feat/ux-ui-redesign`. Usei [as regras de negócio](BUSINESS_RULES.md), [o guia do projeto](../AGENTS.md), [o roteiro manual](manual-test-belt.md) e as seções 5.1 a 5.3 do plano local. A [documentação de progresso](REDESIGN_PROGRESS.md) registra as decisões aprovadas que atualizaram a especificação.

O diff inclui navegação, cabeçalho, Home, extrato, Métricas, Ritmo, formulários, fundos, recorrentes, estilos, testes e documentação. A revisão do código confirmou a preservação de `src/lib/money.ts`, `entrySchema.ts`, `paymentTotals.ts`, das funções de Ritmo, autenticação, contratos, migrations e testes SQL. A consulta de lançamentos ganhou paginação e informações para ordenação e exibição. Os totais continuam usando as entradas dos potes.

Executei os testes no Windows com Node 24.14.1, pnpm 11.1.1 e Chrome headless. O CI usa Node 22. Usei uma cópia temporária da revisão anterior e uma instância Supabase exclusiva `qa07-4bca` com API na porta 56421 e Postgres na 56422. Confirmei o alvo antes do reset. As contas, os lançamentos e os perfis de navegador eram descartáveis. O ambiente foi encerrado e removido após a avaliação.

| Verificação | Resultado |
| --- | --- |
| `pnpm exec vitest run` na revisão anterior | 65 testes em 6 arquivos |
| `pnpm typecheck` e `pnpm lint` | Aprovados |
| `pnpm test` | 92 testes em 11 arquivos |
| `pnpm build` | Aprovado |
| `pnpm exec supabase db reset --local` com workdir isolado | Migrations aplicadas |
| `pnpm exec supabase test db --local` no mesmo workdir | 263 testes em 20 arquivos |
| `git diff --check` | Aprovado |

## Reconciliação financeira

Os valores abaixo estão em **centavos**. Executei as funções das duas revisões com as mesmas entradas e comparei os resultados com a matriz do plano. Também conferi F01 e F10 nas duas interfaces usando a mesma conta fictícia e os mesmos registros. A versão anterior carregou a fonte de sistema na cópia temporária, por isso a comparação entre versões se limitou aos dados e comportamentos.

| Cenário | Essencial | Lazer com extras | Saldo Essencial | Saldo Lazer | Disponível para gastar | Gasto | Restante | Meta | Previsão |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| F01 | 278200 | 442448 | 55194 | 9874 | 720648 | 655580 | 65068 | 111280 | 176348 |
| F02 | 6004 | 2001 | 6004 | 2001 | 8005 | 0 | 8005 | 2002 | 10007 |
| F03 | 250000 | 170000 | -10000 | 30000 | 420000 | 400000 | 20000 | 100000 | 120000 |
| F04 · orçamento zero | 0 | 0 | -400 | 0 | 0 | 400 | -400 | 0 | -400 |
| F04 · previsão zero | 5000 | 3000 | -3000 | 1000 | 8000 | 10000 | -2000 | 2000 | 0 |
| F05 · 55/25/20 | 275000 | 145000 | 15000 | 5000 | 420000 | 400000 | 20000 | 100000 | 120000 |

F02 preservou os 10007 centavos da renda. Em F04, a interface mostrou **Sem orçamento**, manteve os déficits e sugeriu 0,00 no fechamento. Em F05, adicionei e excluí um extra de 20000 e alterei o split. A meta permaneceu em 20% e os lançamentos conservaram seus valores.

| Cenário | Evidência |
| --- | --- |
| F06 · reserva | Depósitos de 30000 e 20000 geraram dois lançamentos. Saída de 12000 deixou 38000. O banco rejeitou 40000. A saída apareceu em Todos e ficou fora dos totais e do Ritmo. |
| F07 · cofrinho | Depósito de 1000 atingiu a meta. Marcar e desmarcar a conclusão preservou o saldo e o histórico. O caso sem meta foi verificado por renderização com dados simulados. |
| F08 · conclusão | A devolução acrescentou 38000 aos extras do último mês aberto. Reabrir preservou o ajuste e o saldo zero. |
| F09 · exclusão | Conferi a âncora, fechei outro mês, confirmei a permanência do saldo e restaurei a reserva. A purga e a reabertura após a purga foram verificadas pelo pgTAP. |
| F10 · pagamentos | Pix 192006, Débito 0, Crédito 412574 e Não informado 51000 somaram 655580 nas duas versões. Os depósitos entraram uma vez. A saída da reserva ficou fora. |
| F11 · fechamento | Confirmei 120000, reabri, verifiquei a remoção do resumo e fechei novamente com 130000. A interface bloqueou edição e novos gastos no mês fechado. |

## Jornadas e integridade

| Cenários | Verificação |
| --- | --- |
| J01–J02 | Home apresentou dois saldos e os ritmos diário e semanal. Digitar 2590 produziu 25,90. Backspace gerou 2,59. A colagem de R$ 1.234,56 preservou o valor. O envio gravou 2590 centavos. Os testes cobriram pagamentos obrigatórios, entradas inválidas e valores legados. |
| J03–J04 | Em janeiro de 2027, registrei pagamento em 30/12/2026. A compra ficou em janeiro, no grupo de dezembro. A ordem coincidiu com a consulta do banco por `paid_on DESC, created_at DESC, id DESC`. Os testes cobriram empates até microssegundos e ID. |
| J05–J06 | Filtros dos potes, retorno a Todos, expansão, edição e exclusão passaram. Alterar descrição e Débito para Crédito preservou a ordem dos IDs. Na saída de reserva, a origem indeterminada apareceu somente ao expandir. |
| J07 | Com dois meses abertos, a seleção anterior manteve seus saldos e o Ritmo identificou o mês mais recente. O depósito informou o último mês aberto. A exceção dos formulários de conclusão e exclusão está registrada abaixo. |
| J08–J10 | A sequência real do Ritmo total foi 6000, 9000 e 7500. A recarga preservou as seis referências e suas bases. A comparação inicial entre versões confirmou 16267 por dia e -572046 na semana. Conferi aviso dispensável, prazo futuro, hoje, vencido, ausência de data e ausência de mês aberto. |
| J11–J12 | O pgTAP cobriu idempotência, dia 31, fevereiro, arquivamento, parcelas, janelas, cancelamento, reativação e edição de meses abertos. Na interface, conferi o modelo mensal, a parcela 3/4 e a alteração do método de pagamento. A soma do compromisso usa o mês do calendário. |
| J13–J14 | As cinco rotas, recarga, voltar e avançar passaram. A busca por descrição e categoria, o filtro de pagamento, a limpeza e a categoria arquivada passaram. A gestão permanece em Métricas para meses abertos. |
| J15 | Uma segunda conta recebeu zero lançamentos da primeira pela API. Sair eliminou os registros da conta anterior do cache persistido. O novo login mostrou a própria conta. A suíte SQL confirmou RLS e bloqueio de escritas indevidas. |

O cache distingue entradas dos potes, saídas e históricos de fundos. Os testes verificaram a invalidação dos registros afetados, inclusive os novos sufixos das chaves. O Ritmo usa uma consulta compartilhada por mês e dia, com tentativas limitadas e recuperação explícita. A revisão de código encontrou apenas a preferência da sidebar como persistência adicional de interface. A busca em `src` por logs, depuração e fixtures de produção ficou vazia.

## Responsividade e acessibilidade

Executei a matriz com viewport CSS em Chrome headless nos temas escuro e claro. Verifiquei as duas posições da navegação, as cinco rotas, a largura dos contêineres, o alinhamento dos valores e o dialog de lançamento. Testei foco inicial, Tab, setas nos pagamentos, Escape, retorno ao acionador e foco após navegação móvel. Em Data e Descrição, o estilo computado confirmou a borda escarlate de 1 px.

| Viewport | Resultado |
| --- | --- |
| 2560 × 1440 e 1920 × 1080 | Duas regiões, sem rolagem global com a fixture F01. |
| 1536 × 864 | Duas regiões, valores alinhados nas duas posições da sidebar. |
| 1366 × 768 | Apoio abaixo com sidebar aberta. Duas regiões ao recolher. |
| 1280 × 720 | Rolagem vertical com o apoio abaixo. |
| 1080 × 1920 | Potes lado a lado, apoio abaixo. |
| 390 × 844 e 360 × 800 | Potes empilhados, folha inferior e navegação móvel. |

Na repetição final, a Home apresentou zero overflow horizontal e zero diferença entre as bordas direitas dos valores do extrato nas oito resoluções. O teste de volume exibiu 1020 lançamentos com paginação, valores de até 98765432109 centavos e nomes extensos. Em 360 px, Enter expandiu a última linha e Tab alcançou a edição. A rolagem vertical permaneceu disponível.

### Correções verificadas

- `FundHistoryRow.tsx` — o novo histórico em Reservas criava até 784 px de excesso horizontal com nomes extensos. A largura mínima e a quebra de texto eliminaram o excesso. O nome completo ficou legível.
- `RecurringPanel.tsx` — uma categoria longa empurrava o botão Criar para fora do dialog. A falha também ocorria em `e4c33b2`. A coluna limitada e o empilhamento de parcelas e mês inicial corrigiram o corte.
- `DepositDialog.tsx`, `DeleteFundDialog.tsx` e `CompleteFundDialog.tsx` — nomes longos causavam overflow nos formulários de fundos. A repetição em 360 px confirmou a largura útil de 328 px e a ausência de excesso horizontal.
- `PaceSection.tsx` e `PaceSection.test.tsx` — o aviso indicava três dias até a fatura e o Ritmo mostrava quatro. O texto agora explicita a inclusão de hoje. O teste cobre hoje, prazo vencido, prazo futuro e fim do mês.
- `AddEntryForm.tsx` — o ajuste aprovado de foco em Data e Descrição foi incluído na validação.

### Evidências

As capturas de dados fictícios ficam na pasta de visualizações da sessão, fora do repositório. Os nomes abaixo identificam cada arquivo.

| Evidência | Arquivos PNG |
| --- | --- |
| Home horizontal, vertical e celular | `home1920`, `home1080`, `home1280`, `home360` |
| Tema claro | `light1920`, `light360` |
| Lançamento | `dialog1920`, `dialog360` |
| Reservas antes e depois | `fundstress`, `fundfixed` |
| Recorrentes antes e depois | `recstress`, `recfixed` |
| Depósito, última linha e detalhe de Métricas | `depositfixed`, `lastrow`, `longmetrics` |

## Pendências e riscos

1. **Mês de destino em fundos.** Com janeiro fechado e dezembro aberto, a conclusão de uma reserva com saldo exigiu abrir janeiro. `CompleteFundDialog.tsx` e `DeleteFundDialog.tsx` consultam o mês corrente desde `e4c33b2`. O contrato usa o último mês aberto. A exclusão sem saídas apresenta o mesmo risco para a devolução a Extras. Recomendo tratar a divergência em correção funcional separada, com teste de competência e confirmação do mês de destino.
2. **Cobertura manual.** Faltam a conferência nos monitores físicos, toque, teclado virtual, leitor de tela, outros navegadores e validação em Node 22 no CI. A matriz automatizada usou uma amostra de dados e a verificação de volume foi dirigida a casos específicos. A revisão de contraste das superfícies neutras segue como melhoria futura fora do revamp.
3. **Fluxos externos e concorrência.** Login por senha, logout e troca de conta foram exercitados. OAuth, link por e-mail, recuperação de senha, operação offline e falha de rede real ficaram fora da execução local. O teste de paginação usou registros estáveis. Mutações concorrentes entre páginas podem deslocar os offsets.
4. **Decisões aprovadas.** O extrato mantém saídas de origem indeterminada em Todos, inclusive ajustes, com explicação no detalhe. O compromisso recorrente acompanha o calendário. O alinhamento do extrato usa colunas compartilhadas e o lançamento usa o dialog responsivo de 512 px. Essas decisões prevalecem sobre as versões intermediárias do protótipo.

## Verificação pelo proprietário

Use uma conta descartável em ambiente isolado. Confira F01 com renda de R$ 5.564,00, divisão 50/30/20, extras de R$ 2.755,28 e gastos de R$ 2.230,06 e R$ 4.325,74. Compare o total de R$ 6.555,80 com Métricas e a previsão de R$ 1.763,48. Registre uma compra retroativa, altere o pagamento e confira o grupo de data. Em 360 px, abra uma reserva de nome extenso e o formulário de recorrentes com parcelas. Repita a navegação por teclado e toque. Para reproduzir a pendência de fundos, mantenha um mês anterior aberto e o mês atual fechado, depois abra o dialog de conclusão de uma reserva com saldo.

O commit final está autorizado na branch de redesign. Merge na main e deploy aguardam autorização explícita.
