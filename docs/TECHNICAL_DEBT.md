# Dívida técnica independente · Competência dos movimentos de reservas

**Aberta** — Divergência presente em `e4c33b2`, anterior ao redesign. A [validação da Etapa 07](REDESIGN_VALIDATION.md) confirmou o bloqueio na conclusão e identificou a mesma condição na exclusão por revisão de código.

Com janeiro fechado, dezembro aberto e uma reserva com saldo positivo, o formulário de conclusão pede a abertura de janeiro. `CompleteFundDialog.tsx` e `DeleteFundDialog.tsx` consultam o mês do calendário. Na exclusão de uma reserva sem saídas, essa condição também pode impedir a devolução a Extras. As [regras de negócio](BUSINESS_RULES.md) determinam o último mês aberto por ano e mês.

Para resolver a pendência, usar o último mês aberto nos dois formulários e identificar o destino antes da confirmação. Validar com meses abertos descontínuos, mês corrente fechado e ausência de mês aberto. Conferir o ajuste de conclusão, a devolução a Extras e a preservação da âncora de exclusão quando houver saídas.
