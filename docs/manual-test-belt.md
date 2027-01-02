# Manual test belt

Use [local setup](../README.md#desenvolvimento-local) with disposable test data. Confirm the Supabase URL points to the local instance. A reset erases the selected database. Never run reset tests on a restored copy.

## 1. Auth

- [ ] Open the app signed out → sign-in page shows
- [ ] Enter an email → "link enviado" state, email lands in Mailpit (http://127.0.0.1:54324)
- [ ] Click the link → redirected back to the app, signed in
- [ ] Reload → still signed in (session persists)
- [ ] Sair → back to sign-in page
- [ ] Sign in again → still works

## 2. Open month

- [ ] Fresh user sees "Abrir {mês}" prompt
- [ ] Net income rejects junk: `abc`, `12,345`, empty
- [ ] Accepts `5000` and `5.000,00` equally → month opens, buckets = 50/30/20 of net
- [ ] Open with "Fechamento da fatura" and "Dia do pagamento" filled → header shows both dates for the selected month
- [ ] Summary shows: Renda líquida, Total para gastar (net − invest), Investimento previsto, Restante = total para gastar

## 3. Categories

- [ ] Métricas → "Gerenciar categorias" → add a category to Essencial (e.g. Mercado) and one to Lazer (e.g. Streaming)
- [ ] Same name twice in the same bucket → "Já existe uma categoria com esse nome"
- [ ] Same name in the OTHER bucket → allowed
- [ ] Archive a category → struck through in manager, gone from the entry form's select
- [ ] Unarchive → comes back

## 4. Entries

- [ ] "Lançar gasto" opens Novo lançamento, centered at 768 px or wider and anchored to the bottom below 768 px. Check the month and initial focus on Valor. Missing pote, invalid amount or missing payment method shows a validation message.
- [ ] Tab through Valor, Descrição, payment, Data, Pote ou categoria, Cancelar and Lançar. Check that Data and Pote ou categoria share a row on desktop and stack on mobile. Use arrows to change payment. Escape and Cancelar restore focus to Lançar gasto without submitting. Resize across 768 px with a draft and check that fields retain their values.
- [ ] At 360 px, check the keyboard, scroll and bottom actions. With reduced motion enabled, open and close without animated movement.
- [ ] Type 123456 in Valor. Check the sequence 0,01 → 0,12 → 1,23 → 12,34 → 123,45 → 1.234,56. Backspace reverses the sequence until the field is empty. Verify the R$ prefix and the focus indicator.
- [ ] Paste `25,90`, `25.90`, `1.250`, `R$ 1.250,00` and `12`. The last value is R$ 12,00. Check that zero, negative and malformed values fail validation. Submit R$ 25,90 and check the recorded value.
- [ ] Date outside the viewed month → accepted (months are labelled buckets; any date can be recorded into them)
- [ ] Entry appears by payment date on Home and under its category in Métricas; count and sum update; bucket card Gasto/Restante update; summary Restante drops
- [ ] Overspend a bucket → Restante goes negative, progress bar red
- [ ] In Métricas, expand a category → each entry listed; delete one → totals update
- [ ] Log a backdated purchase. Its date group on Home follows paid_on. Its category and the purchase within it move to the top in Métricas. Editing the note preserves both orders.
- [ ] Select Sem categoria in either bucket. Empty active categories stay at the bottom.
- [ ] Date defaults to today clamped to the selected month.

- [ ] Toggle each bucket card with click, Enter and Space. Check the matching filter, second click back to Todos and reset on month change. Follow Ver todos em Métricas and check the month and bucket.
- [ ] Check a reserve outflow with payment, a completion adjustment and an outflow after fund removal. All appear only in Todos. The collapsed row shows the reserve badge. Expand it to see “origem não identificada”. Deposits remain in the source bucket.

## 4b. Métricas

- [ ] Search by description and archived category. Combine bucket, category, date and payment filters. Totals for the entire month stay fixed. Clear filters and verify the full list.

- [ ] Create two months with a gap. The dropdown lists open and closed months newest first. Arrows skip the gap.
- [ ] Add one expense each via Pix, Débito and Crédito. Their totals plus Não informado match the Resumo spending total.
- [ ] A deposit counts once. A subsequent bank spend leaves the total unchanged.

## 5. Month settings (Ajustar mês)

- [ ] Change net income → buckets and Restante recompute
- [ ] Apply a preset (e.g. 55/25/20) → buckets recompute
- [ ] Custom pcts that sum to ≠100 → "Os percentuais precisam somar 100", nothing saved
- [ ] pct > 100 or non-integer → rejected
- [ ] Edit "Fechamento da fatura" / "Dia do pagamento" → header updates; clear one → its label disappears

## 6. Close month

- [ ] "Fechar mês" → dialog shows Investimento previsto, invested field prefilled
- [ ] Confirm → month badge flips to Fechado
- [ ] After close: no delete buttons on entries, no "Gerenciar categorias", no Ajustar/Fechar buttons, add-entry dialog says read-only
- [ ] History shows a row: month name, líquido, per-bucket rest, invested
- [ ] Reload → month stays closed
- [ ] "Reabrir mês" → confirm → month is open again: entries editable, settings/add back, history row gone
- [ ] Re-close the same month → new summary written with current entries

## 7. Month rollover & navigation

- [ ] At desktop width, collapse the sidebar → five icon links have accessible names, tooltips and an active state. Navigate with Tab and Enter, use Back/Forward and reload to check the sidebar preference.
- [ ] Below 768 px, open the menu → page content is inert. Select a route or press Escape → menu closes and focus returns to the toggle.
- [ ] Check the header and global expense dialog for an open, closed and unregistered month. The dialog names the selected month and only shows the form for an open month.

- [ ] Close the current month → ◀/▶ arrows in the header navigate months
- [ ] Navigate to a future month → "ainda não começou" message, no open form
- [ ] Navigate to a past month without a row → open form works (backfill)
- [ ] On a new calendar month → "Abrir {mês}" prompt; enter net → opens; recurring templates generate entries
- [ ] "Voltar para o mês atual" returns to the open month
- [ ] Navigate to a past closed month → read-only view of its entries
- [ ] Re-opening the app never duplicates entries (idempotent `open_month`)

## 7b. Stale session

- [ ] On a disposable instance only, run `pnpm exec supabase db reset --local` while signed in → open-month attempt shows the error with a hint and a Sair button
- [ ] Sair → sign in again → fresh account bootstraps (profile + settings recreated by trigger)

## 7c. Two open months, deposits & fatura deadline

- [ ] With a month open, open the NEXT month too → both open at once
- [ ] Depositar while VIEWING the older month → dialog says "O valor sai dos potes de {mês mais novo}" and the entries land there anyway
- [ ] Deposit with a date outside the target month's calendar (e.g. last month) → accepted, entry shows that date
- [ ] Set the latest open month's fatura to 11 days out → dates only. Check 10 days → neutral notice, 5 → amber, 3 or today → red, yesterday → "Fatura fechada há 1 dia · mês aberto".
- [ ] Dismiss the header notice → dates remain visible. Reload → the notice returns.
- [ ] View an older month while the latest is overdue → the notice names the latest month. Use "Ver mês aberto" → Home selects that month. Open "Fechar mês" and check the period and estimate against the summary. Cancel → the month remains open.
- [ ] Banner only tracks the LATEST open month — an older open month's closes_on never triggers it
- [ ] Flag a bank for deletion while two months are open → close the OLDER month → bank stays in Excluídas; close the newer (anchor) month → purged, balance in that month's extras

## 7d. Ritmo in the bucket cards

- [ ] Open a month → each bucket shows Resta hoje and Resta na semana with usage bars. Expand Ritmo total to see both combined figures.
- [ ] Month with no fatura date → allowance divides by days to the label month end; set "Fechamento da fatura" → next period (or Recalcular) uses it as the bound
- [ ] Log entries → the figures drop and the bars fill, but the underlying allowance stays fixed for the day/week
- [ ] Recalcular → all figures recompute from the CURRENT remaining budget and the period counter restarts at the new allowance (a big purchase is absorbed into a smaller daily share, not shown as instant debt); only spend logged AFTER the recalc counts against it
- [ ] Spend past the daily figure → Diário goes negative in red and its bar fills solid red
- [ ] Check that each bucket updates its own daily and weekly figures. With zero budget, check Sem orçamento and the signed balance. Above 100%, check the full percentage and capped bar.
- [ ] Piggy/bank deposit → does NOT bust the day's figure; the remaining budget shrinks so the next period (or Recalcular) shows a smaller allowance
- [ ] Fatura date in the past, month still open → Diário shows the whole remaining budget (days left clamps to 1)
- [ ] Two open months → pod follows the NEWER one; a same-date entry logged into the older month does NOT lower the pod's numbers
- [ ] Viewing a month that isn't the pace target (e.g. closed October) → both cards name the latest open month beside the pace figures. "Ver mês do ritmo" selects it. With no open month, the pace is unavailable and the recalculate button is absent.
- [ ] New day / new Monday → fresh figures derived automatically; reloading mid-period never changes the allowance, only the spent part

## 8. Multi-user (optional, second browser/incognito)

- [ ] Sign in as a different email → sees the "Abrir mês" prompt, not your data
- [ ] Categories/months are fully separate

## 9. Recorrentes & parcelas

- [ ] Recorrentes panel → Novo: name + value + category + day, parcelas empty → template appears, entry lands in the open month right away
- [ ] Novo with "Parcelas" = 3 and 1ª parcela = current month → template shows `1/3` badge, entry in the open month shows `1/3` on the row
- [ ] Bad input rejected: parcelas = 1, empty name, day 32, archived category absent from picker
- [ ] Cancel → badge shows "inativa", no more generation; Reativar resumes at the right parcela
- [ ] Open the next month when it arrives → next installment generated (e.g. `2/3`), unbounded templates generate again
- [ ] Delete a generated installment entry → plan badge unaffected; next month still generates the right index
- [ ] Archived category's template is skipped on `open_month` (covered by `supabase test db`)

- [ ] Edit a recurring item with the pencil. Switch buckets, choose a matching category and select a payment method. With the checkbox enabled, open entries update and closed ones stay unchanged.
- [ ] Uncheck the option and change the method again. Only future entries inherit it. Verify a deleted installment stays deleted and an edited note remains intact.

## 10. Extras (extra income)

- [ ] Resumo → "Extras": amount + date + note → row appears with `+R$` and fun card's Orçamento grows by that amount
- [ ] Summary card shows an "Extras" stat when extras exist; "Total para gastar" and "Restante do mês" include them
- [ ] Delete an extra → budget returns to the plain split
- [ ] Close the month → extras locked; history row shows "extras +R$ X" and fun budget includes them
- [ ] Reopen → extras editable/deletable again

## 11. Reservas & cofrinhos

- [ ] Reservas page → Novo: name only → bank appears in the list with the switch on
- [ ] Reserva ativa card → the new bank shows; with 2+ active banks, ◀/▶ cycle through them (e.g. `1/2`)
- [ ] Depositar (+ icon): put 100 in Essencial only → a "Reservas" category appears in Essencial with the entry; Essencial Gasto rises 100; bank balance shows 100
- [ ] Depositar with a split (Essencial + Lazer) → one entry in each bucket, balance = the sum
- [ ] "Lançar gasto" → the bank's name appears under a Reservas optgroup; log an entry against it → it shows nowhere in Essencial/Lazer, appears in Todos as an unidentified outflow, balance drops
- [ ] Try to log more than the bank has → rejected ("insufficient fund balance")
- [ ] Switch the bank off → it disappears from the add-entry select and the Reserva ativa card, stays in the Reservas list
- [ ] Reserva ativa card with 5+ spends → list scrolls, every spend reachable, card height stays fixed
- [ ] Concluir a bank with balance (✓ icon) → same extras choice as delete: accept → extras grow; either way balance drains to 0 via a "Concluída" entry and the bank appears under that month in Histórico
- [ ] Expand a completed bank in Histórico → every deposit, spend and the drain row listed with dates and signs; Reabrir brings the bank back at zero (drain stays in the ledger)
- [ ] Try completing the same bank twice or spending from a completed bank → rejected
- [ ] Delete a bank with NO spends → erased for real; with balance the dialog offers extras-or-discard plus "Mudei de ideia, não excluir" (just cancels)
- [ ] Delete a bank WITH spends → dialog warns it only goes when the month closes; bank moves to Excluídas on /reservas with its balance and a Recuperar button
- [ ] Recuperar a flagged bank → returns to the live list, active, balance intact
- [ ] Close the flagged bank's anchor month (the latest open one when it was marked) → bank gone forever, remaining balance appears in Extras (and in the summary's extra_income_cents)
- [ ] Close a different month than the anchor → flagged banks untouched
- [ ] /cofrinhos → Novo: name + goal required; progress bar fills as deposits land; ✓ moves it to Concluídos (undo brings it back); delete offers the same extras transfer
- [ ] Deposit and entries on a closed month are rejected (read-only still holds)
