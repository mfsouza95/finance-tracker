# Regras de negócio do Finance Tracker

O tracker responde a três perguntas. Quanto da renda posso gastar? Quanto ainda está disponível? Quanto devo conseguir investir quando fechar o mês? A resposta depende do orçamento escolhido para o mês e dos lançamentos registrados nele.

Este guia descreve o comportamento atual. Para instalar e rodar o app, veja o [README](../README.md). As instruções de desenvolvimento ficam no [AGENTS.md](../AGENTS.md).

## 1. Potes e painéis

Um **pote** é uma parte da renda. Um **painel** é um cartão da tela. O orçamento tem três potes e a Home reúne Essencial, Lazer e o extrato, com três cartões de apoio e o Ritmo integrado aos potes. Visão do mês destaca a previsão e sua diferença para a meta inicial. Após o fechamento, destaca o valor confirmado e mantém a comparação da previsão com a meta.

| Painel | Pergunta que responde | Como interpretar |
| --- | --- | --- |
| Resumo | Como está o mês selecionado? | Compara renda, extras, orçamento disponível, gastos e previsão de investimento. Permite ajustar ou fechar o mês. |
| Lançamentos recentes | O que foi registrado no mês? | Agrupa por data efetiva. Os filtros dos potes alteram apenas a lista. |
| Ritmo nos potes | Quanto ainda posso gastar hoje e nesta semana? | Usa o mês aberto mais recente e o prazo da fatura. Pode ficar negativo mesmo quando ainda há saldo no mês. |
| Essencial | Quanto resta para despesas prioritárias? | Soma os lançamentos do pote, como aluguel e mercado. A pessoa decide quais despesas considera essenciais. |
| Lazer | Quanto resta para despesas discricionárias? | Soma à parcela da renda todos os extras do mês. Exemplos de uso incluem restaurantes e jogos. |
| Planejamento | Quanto está guardado? | Mostra saldos acumulados de reservas e cofrinhos, metas e atalhos para a gestão. |
| Recorrentes | O que será lançado nos próximos meses? | Reúne assinaturas e compras parceladas. O modelo define os próximos lançamentos. Cada parcela gerada é um lançamento próprio. |

## 2. Divisão da renda e investimento

O mês guarda uma cópia dos percentuais vigentes quando foi aberto. Alterar a divisão de um mês aberto recalcula seus orçamentos e mantém os lançamentos. Isso permite comparar meses que usaram estratégias diferentes.

| Preset | Essencial | Lazer | Investimento |
| --- | ---: | ---: | ---: |
| Padrão | 50% | 30% | 20% |
| 55/25/20 | 55% | 25% | 20% |
| 60/20/20 | 60% | 20% | 20% |
| 70/20/10 | 70% | 20% | 10% |

Também é possível definir três percentuais inteiros entre 0 e 100 que somem 100. Todos os cálculos usam centavos inteiros. Essencial e a parte de Lazer vinda da renda são arredondados para baixo. Investimento recebe a diferença para que nenhum centavo se perca.

**Exemplo de arredondamento.** Com R$ 100,07 e divisão 60/20/20, Essencial recebe R$ 60,04, Lazer recebe R$ 20,01 e a meta de investimento fica em R$ 20,02. Juntos, os três valores recompõem a renda.

### Como conferir o Resumo

| Indicador | Regra |
| --- | --- |
| Essencial | Renda líquida × percentual essencial ÷ 100, arredondado para baixo |
| Lazer base | Renda líquida × percentual de lazer ÷ 100, arredondado para baixo |
| Meta de investimento | Renda líquida − Essencial − Lazer base |
| Orçamento de Lazer | Lazer base + soma dos extras |
| Total para gastar | Renda líquida − meta de investimento + extras |
| Gasto mensal | Gastos de Essencial + gastos de Lazer |
| Restante de cada pote | Orçamento do pote − gastos do pote |
| Restante do mês | Total para gastar − gasto mensal |
| Investimento previsto | Meta de investimento + restante de Essencial + restante de Lazer |
| Investimento realizado | Valor confirmado pela pessoa ao fechar o mês |

**Exemplo de um mês com excesso em um pote.** A renda é de R$ 5.000, a divisão é 50/30/20 e entram R$ 200 em extras. O total para gastar fica em R$ 4.200.

| Pote | Orçamento | Gasto | Restante |
| --- | ---: | ---: | ---: |
| Essencial | R$ 2.500 | R$ 2.600 | −R$ 100 |
| Lazer | R$ 1.700 | R$ 1.400 | R$ 300 |
| **Total** | **R$ 4.200** | **R$ 4.000** | **R$ 200** |

Essencial continua exibindo o excesso de R$ 100. A sobra de Lazer compensa esse excesso na previsão geral, que fica em **R$ 1.200**. Não há transferência automática de orçamento entre os potes.

## 3. Qual mês recebe cada movimento?

O mês é o orçamento ao qual o lançamento pertence. A data de pagamento registra quando a operação aconteceu. Essa separação permite acompanhar faturas que atravessam a virada do calendário.

| Situação | Mês considerado |
| --- | --- |
| Compra manual, gasto com reserva ou extra manual | Mês aberto selecionado, inclusive com data fora dele |
| Resumo, Essencial, Lazer e Métricas | Mês selecionado |
| Ritmo e aviso de fatura | Mês aberto mais recente, comparando ano e mês |
| Depósito em reserva ou cofrinho | Mês aberto mais recente, mesmo com outra data de depósito |
| Saldo devolvido a Extras ao concluir ou excluir imediatamente um fundo | Mês aberto mais recente |
| Saldo de uma reserva com exclusão pendente | Mês que efetiva a exclusão no fechamento |

Se outubro continua aberto em 2 de novembro e novembro ainda não foi aberto, outubro continua recebendo os depósitos. Se novembro também estiver aberto, os depósitos vão para novembro, mesmo ao visualizar outubro. Reabrir setembro não muda esse destino.

O cabeçalho mostra o estado do mês selecionado e as datas disponíveis de fatura e salário. O aviso dispensável acompanha a fatura do último mês aberto, que também orienta o Ritmo. Aparece quando faltam até 10 dias, muda de urgência aos 5 e aos 3 dias e informa o atraso. Dispensar o aviso mantém as datas visíveis. O dia de pagamento é informativo. Nenhuma dessas datas fecha o mês automaticamente.

Se outubro está selecionado e a fatura de novembro já venceu, o aviso identifica novembro e oferece **Ver mês aberto**. O atalho seleciona novembro na Home. O fechamento é manual e a confirmação identifica o mês que será encerrado.

## 4. Categorias, lançamentos e pagamentos

- Cada compra ocupa uma linha própria. O grupo mostra a soma e a quantidade de lançamentos. Expandir o grupo revela as linhas individuais.
- A categoria determina o pote. Para lançar sem categoria, escolha **Sem categoria** em Essencial ou Lazer. O limite pertence ao pote inteiro.
- Depois de receber lançamentos, a categoria mantém seu pote. Arquivá-la remove a opção de novos lançamentos e preserva os valores registrados. Os totais continuam incluindo os gastos históricos.
- Na Home e no extrato de Métricas, a data de pagamento mais recente vem primeiro. Empates usam data e hora de cadastro e depois ID, ambos em ordem decrescente. Uma compra registrada hoje com pagamento há três dias aparece no grupo de três dias atrás, mesmo fora do calendário do mês selecionado.
- Em Métricas, o grupo da categoria com o cadastro mais recente vem primeiro. O exemplo retroativo leva o grupo ao topo. Editar a nota não muda nenhuma das ordens. Categorias arquivadas com gastos continuam visíveis. Categorias ativas sem gastos ficam por último em ordem alfabética.
- **Todos** inclui saídas de reserva com origem não identificada. A linha recolhida identifica a reserva quando disponível. Ao expandir, aparece a indicação **origem não identificada**. O vínculo e o meio de pagamento não distinguem uma compra de um ajuste. A identificação neutra preserva a consulta sem acrescentar valores aos potes, ao Ritmo ou aos totais de Métricas. Depósitos permanecem no pote de origem, mesmo após a remoção do vínculo.
- O extrato de Métricas permite buscar e filtrar. Os totais por categoria e pagamento continuam referentes ao mês inteiro. Em mês aberto, a gestão de categorias fica junto dos grupos por pote.
- Em mês aberto, o lápis do lançamento altera a descrição e a forma de pagamento apenas daquele lançamento. A troca redistribui o gasto em Métricas quando ele pertence a um bucket. Não altera o total, o modelo recorrente nem outras parcelas. Deixar o texto vazio remove a descrição. O lápis em **Recorrentes** edita o modelo, com alcance diferente.
- Todo novo gasto manual exige Pix, Débito ou Crédito. O meio de pagamento classifica o gasto. Ele não determina o pote, o vencimento da fatura nem o número de parcelas.

### Extras

Cada recebimento tem valor, data e nota opcional. O valor entra integralmente em Lazer, fora da divisão da renda. Dessa forma, o extra mantém intacta a meta de investimento definida na abertura. Se sobrar, ele aumenta o investimento previsto pelo saldo de Lazer. Excluir um extra em mês aberto desfaz esse acréscimo.

## 5. Recorrentes e parcelas

A lista de **Recorrentes** exibe a compra parcelada até o mês da última parcela, inclusive. No mês seguinte, o plano sai da lista. Uma assinatura sem prazo permanece visível enquanto ativa. Após o cancelamento, ela sai da lista quando o mês da última cobrança vinculada estiver fechado. A competência mais recente é determinada pelo ano e mês do orçamento, independentemente da data de pagamento. Reabrir esse mês devolve a assinatura à lista. Sem cobranças vinculadas, a assinatura cancelada continua disponível para reativação. A ocultação preserva os modelos e os lançamentos históricos.

O **Comprometimento mensal ativo** soma os modelos aplicáveis ao mês do calendário por pote, independentemente do mês selecionado. Inclui assinaturas ativas sem categoria e exclui modelos inativos, categorias arquivadas e parcelas futuras ou vencidas. Em março, uma compra de quatro parcelas iniciada em janeiro está na posição 3/4. Apagar a entrada de março mantém o compromisso do modelo ativo. O indicador serve ao planejamento e evita descontar a mesma cobrança duas vezes.

Ao criar um mês, o tracker gera uma entrada por modelo ativo aplicável. Se o dia escolhido não existir, usa o último dia do mês. Uma cobrança no dia 31 cai em 28 ou 29 de fevereiro. Modelos com categoria arquivada ficam de fora.

| Ação | Resultado |
| --- | --- |
| Criar uma assinatura sem prazo | Gera entradas nos meses já abertos a partir do mês de criação. Um mês passado reaberto não recebe a cobrança retroativamente. |
| Criar uma compra parcelada | Gera as parcelas nos meses abertos dentro da janela do plano, inclusive anteriores ao cadastro. |
| Abrir novamente um mês que já está aberto | Mantém renda, datas e lançamentos. Não duplica cobranças nem recupera uma entrada excluída. |
| Cancelar e reativar | Interrompe e retoma a geração futura. Não apaga lançamentos existentes nem reinicia a numeração. |
| Reabrir um mês fechado | Permite correções manuais. Não gera parcelas que ficaram de fora enquanto estava fechado. |

**A numeração acompanha o calendário.** Em uma compra de quatro parcelas iniciada em janeiro, março corresponde à parcela 3/4 mesmo que fevereiro tenha sido pulado. A última continua em abril. A posição é a diferença em meses desde o início, mais um.

### Editar um modelo

O lápis permite trocar Essencial ou Lazer, escolher uma categoria compatível e definir Pix, Débito, Crédito ou Não informado. Trocar de pote limpa a categoria incompatível. Os próximos lançamentos herdam a nova configuração.

Por padrão, **Atualizar também os lançamentos dos meses abertos** está marcado. A edição alcança todas as entradas ainda vinculadas àquele modelo nesses meses, preservando valor, nota, data e posição da parcela. Desmarcar mantém os lançamentos existentes como estavam. Nenhuma opção altera meses fechados ou recria linhas apagadas.

## 6. Reservas e cofrinhos

Ao separar dinheiro, ele deixa de estar disponível para outras compras do mês. Por isso, **o depósito consome orçamento uma única vez**. Cada parcela não nula do depósito gera um lançamento no pote correspondente, na categoria Reservas ou Cofrinhos. O saldo do fundo é a soma das entradas menos as saídas e pode atravessar meses.

**Exemplo.** Um depósito de R$ 300 de Essencial e R$ 200 de Lazer cria dois lançamentos e deixa R$ 500 na reserva. Uma compra de R$ 120 paga por ela reduz o saldo para R$ 380. O gasto contabilizado nos potes continua em R$ 500. Uma tentativa de gastar R$ 400 pela reserva é recusada. O tracker não completa a diferença com dinheiro de um pote.

### Reserva

- **Ativar ou desativar** controla se a reserva pode pagar compras. Apenas reservas ativas com saldo suficiente podem ser usadas.
- **Concluir** zera o saldo com uma saída de ajuste. É possível devolver o restante a Extras ou descartá-lo. Com saldo positivo, é necessário um mês aberto. A reserva fica inativa e seu extrato permanece no Histórico.
- **Reabrir** mantém a saída de ajuste. A reserva volta com saldo zero. Uma reserva concluída não pode ser excluída enquanto estiver nesse estado.

### Cofrinho

O cofrinho acompanha uma meta de compra. A pessoa marca a meta como cumprida e pode desfazer essa marcação. Concluir a meta não registra uma compra, não zera o saldo e não transforma o cofrinho em meio de pagamento.

### Exclusão

| Situação | O que acontece com o saldo e o histórico |
| --- | --- |
| Fundo sem saídas | Exclusão imediata. O saldo pode voltar a Extras ou ser descartado. Os depósitos continuam nos potes, sem vínculo com o fundo excluído. |
| Reserva com saídas | Fica inativa em **Excluídas** e pode ser recuperada até o fechamento do mês aberto mais recente na data da exclusão. Fechar outro mês não a remove. |
| Exclusão pendente sem mês associado | O próximo fechamento efetiva a exclusão. |

Na exclusão pendente, o saldo restante vira extra do mês que efetiva a exclusão, antes de calcular o resumo. Recuperar a reserva antes desse fechamento preserva o saldo. Reabrir o mês depois não desfaz a exclusão definitiva.

## 7. Ritmo diário e semanal

O Ritmo distribui o saldo disponível pelo tempo restante. Calcula referências independentes para o total, Essencial e Lazer. Cada pote mostra quanto resta hoje e na semana. **Ritmo total** expande os valores combinados. O botão **Recalcular ritmo** atualiza os três escopos juntos.

Se outubro está selecionado e novembro é o último mês aberto, os saldos e o consumo dos potes são de outubro. O Ritmo identifica novembro nos dois cartões e o recálculo usa novembro. Sem mês aberto, o Ritmo fica indisponível. O percentual de consumo pode ultrapassar 100%. Com orçamento zero, a tela mostra **Sem orçamento** e preserva o saldo e o gasto em reais.

1. O prazo é a data de fechamento da fatura ou, se estiver vazia, o último dia do mês do orçamento. O cálculo inclui hoje e o dia final. Se o prazo já passou, considera pelo menos um dia.
2. A referência diária divide o saldo pelos dias restantes. A semanal conta as semanas a partir da segunda-feira atual até o prazo, contando uma semana parcial como inteira. Ambas arredondam o resultado para baixo em centavos.
3. Na primeira consulta do período, o tracker guarda as referências que faltam. A diária vale para aquele dia e a semanal para aquela semana. Recarregar a página preserva os valores.
4. O consumo diário considera a data de hoje. O semanal considera de segunda-feira até hoje. Só entram gastos dos potes do mês acompanhado. Depósitos reduzem o orçamento disponível, mas ficam fora do consumo do período.

**Restante do período = referência − (consumo do período − consumo já considerado no recálculo).**

Na criação normal, o consumo já considerado começa em zero. **Recalcular** distribui novamente o saldo atual e registra quanto já foi gasto no dia e na semana. Isso evita descontar as mesmas compras duas vezes.

**Exemplo.** A referência diária era R$ 100 e já foram gastos R$ 40. O cartão mostra R$ 60. Se o recálculo encontrar R$ 360 disponíveis para quatro dias, passa a mostrar R$ 90. Uma nova compra de R$ 15 reduz o valor para R$ 75.

## 8. Fechamento, histórico e métricas

**Abertura.** A tela permite abrir o mês atual e preencher meses passados. É possível manter mais de um mês aberto. Um mês novo começa com os recorrentes aplicáveis, sem copiar gastos manuais ou sobras do anterior.

**Fechamento.** A pessoa confirma o investimento realizado. A sugestão usa a previsão quando positiva e zero nos demais casos. Uma previsão negativa continua mostrando o déficit, mas o valor confirmado não pode ser negativo. O fechamento guarda renda, extras, orçamentos, gastos, saldos e investimento realizado. Os lançamentos e extras ficam bloqueados para edição.

**Reabertura.** O resumo anterior sai do Histórico e o mês volta a aceitar alterações. Fechar novamente produz um resumo atualizado. Reservas concluídas aparecem pelo mês da conclusão, com o extrato, mesmo quando aquele mês ainda não tem resumo.

**Métricas.** O seletor lista os meses cadastrados, abertos e fechados, do mais recente para o mais antigo. As setas pulam lacunas. Para conferir o total do cartão, some os gastos de Essencial e Lazer no mesmo mês.

| Movimento | Total de Métricas | Consumo do dia ou da semana no Ritmo |
| --- | --- | --- |
| Gasto manual em um pote | Sim, no método escolhido | Sim, se estiver no período e no mês acompanhado |
| Recorrente ou parcela | Sim, no método registrado ou em Não informado | Mesma regra de data e mês |
| Depósito em reserva ou cofrinho | Sim, em Não informado quando sem método | Não |
| Compra paga por uma reserva | Não, o depósito já foi contado | Não |
| Extra recebido | Não, aumenta o orçamento de Lazer | Não |

Registros antigos sem método permanecem em **Não informado**. Essa linha aparece quando há valor a mostrar. Assim, Pix + Débito + Crédito + Não informado deve coincidir com o gasto mensal, inclusive para meses anteriores à criação do seletor.

## 9. Referências para conferir uma mudança

- [Cálculos de dinheiro](../src/lib/money.ts), [Ritmo](../src/features/pace/pace.ts) e [totais por pagamento](../src/features/metrics/paymentTotals.ts).
- [Migrations](../supabase/migrations) e [testes SQL](../supabase/tests) para as operações que precisam acontecer em conjunto e o isolamento de cada conta.
- [Roteiro de testes manuais](manual-test-belt.md) para validar o comportamento pela interface.
