# Contexto técnico para o redesign

Referência verificada na `main` em `e4c33b2`, após o PR #7. Para as regras financeiras, consulte [BUSINESS_RULES.md](BUSINESS_RULES.md). Para o contrato de desenvolvimento e os comandos de validação, use [AGENTS.md](../AGENTS.md). Os pontos abaixo explicam onde mudanças de interface podem alterar o comportamento.

## Navegação e destino dos lançamentos

O [SelectedMonthProvider](../src/features/months/SelectedMonthProvider.tsx) envolve as rotas em [App.tsx](../src/App.tsx). A escolha vive em memória. Trocar de página preserva o mês, voltar no navegador muda a rota e recarregar inicializa a seleção pelo mês do calendário. Mover o provider para dentro de cada página perderia a seleção ao navegar.

O [AppLayout](../src/app/AppLayout.tsx) usa essa seleção para o formulário global **Lançar gasto**, inclusive em Métricas. O [formulário](../src/features/entries/AddEntryForm.tsx) envia o ID do mês recebido e fecha após o sucesso. Se o redesign permitir trocar de mês com o formulário aberto, fixe o destino ao abrir ou peça confirmação antes de trocar. Hoje a folha modal impede essa interação.

O [PaceCard](../src/features/pace/PaceCard.tsx) consulta o último mês aberto separadamente. Ao visualizar outro mês, o atalho de retorno muda a seleção compartilhada. Teste com dois meses abertos e um fechado, acompanhando o cabeçalho e o destino do lançamento ao passar de Métricas para Mês.

## Ritmo e responsividade da aplicação

Após a introdução do Ritmo, houve relatos de salvamento aparentemente interminável, cliques lentos e controles visuais instáveis. A correção em `2757dd1` interrompeu gravações repetidas. O erro de CORS relatado na época ficou sem confirmação. A melhora foi observada após o deploy.

- A [consulta do Ritmo](../src/features/pace/hooks.ts) pode gravar durante a leitura. O cartão aguarda mês, despesas e extras com sucesso e sem busca em andamento. Um saldo provisório poderia virar a referência fixa do período.
- [loadPeriod](../src/features/pace/loadPeriod.ts) insere apenas as referências ausentes e relê o banco para incorporar a versão vencedora em outra aba. Se ainda faltar alguma, a consulta falha. Preserve esse fluxo ao separar os cartões diário e semanal. A chave compartilhada usa mês e dia. Incluir despesas na chave provocaria novas consultas a cada lançamento.
- O cartão verifica a data a cada 30 segundos e ao recuperar o foco. O botão de recálculo fica bloqueado durante a busca, o envio e a troca de dia. Preserve a distinção entre tentar novamente a leitura e recalcular o orçamento.

Em dados descartáveis, abra duas abas, registre um gasto e alterne o foco. Na aba Rede, confira se a leitura de um período completo dispensa gravações em `pace_snapshots` e se o formulário termina normalmente. Para simular um conjunto incompleto ou uma corrida entre abas, use os [testes de loadPeriod](../src/features/pace/loadPeriod.test.ts).

## Cache e edição

O [cliente de consultas](../src/lib/queryClient.ts) considera os dados recentes por 30 segundos e faz uma nova tentativa em caso de falha. O cache persistido pode sobreviver à troca de versão. Ao acrescentar um campo obrigatório a uma consulta, diferencie a chave nova e preserve o prefixo usado na invalidação. A [consulta de gastos da reserva](../src/features/funds/hooks.ts) ganhou o sufixo `payment` para distinguir linhas antigas sem o campo de linhas com pagamento nulo.

O [editor de lançamento](../src/features/entries/EditEntryDialog.tsx) guarda os valores da abertura e [monta a atualização](../src/features/entries/entrySchema.ts) apenas com diferenças. Isso evita sobrescrever uma nota alterada em outra aba ao corrigir só o pagamento. A [mutação](../src/features/entries/hooks.ts) invalida a lista correspondente e, quando aplicável, o histórico da reserva. Métricas reaproveita a lista dos potes. Preserve a edição por ID e o tratamento de falha com o formulário aberto.

## Layout e validação visual

- A [sidebar](../src/app/NavigationShell.tsx) ocupa 24 px recolhida e 224 px aberta com a escala padrão. Nome e ícone formam um conjunto fixo. Em telas estreitas, o cabeçalho reserva uma linha para ele. No mobile, o conteúdo deslocado fica inerte até fechar o menu. Teste Tab, Escape e retorno do foco ao botão.
- O [grid](../src/index.css) mede a largura do contêiner `shell`. Em 1440 px com a barra aberta, sobram 1216 px e o painel usa duas colunas. Para exercitar o arranjo de três painéis por linha, teste também em 1920 px. Preserve os limites de altura e a rolagem interna dos cards. Listas longas já fizeram os painéis crescerem além da grade.
- Em [Extras](../src/features/extras/ExtrasDialog.tsx), notas extensas já cobriram datas e empurraram valores para fora do diálogo. A solução combina largura mínima zero, quebra de texto, valor sem encolhimento e campos empilhados abaixo de 390 px. Teste uma nota sem espaços, várias linhas e um valor largo. Confira a largura do diálogo inteiro, pois o rodapé usa margens negativas.

Nos PRs #6 e #7, as verificações no Chrome usaram conteúdo e respostas simulados. Para o redesign, complemente o [roteiro manual](manual-test-belt.md) com dados descartáveis em 360, 768, 1024, 1440 e 1920 px, nos dois temas. Confira o seletor de mês, a rolagem de cada painel, o teclado virtual e a persistência da edição após recarregar. O projeto ainda depende de validação manual para esses fluxos.
