import { formatCents, parseBrlToCents } from '@/lib/money'

function displayAmount(cents: number) {
  const formatted = formatCents(cents).replace(/^R\$\s*/u, '')
  // A value too large for the formatter to round-trip must fail validation.
  return parseBrlToCents(formatted) === cents ? formatted : ''
}

// The browser supplies the edited text, including the result of Backspace.
// Only digits carry value. The two rightmost digits are always cents.
export function maskEntryAmount(value: string) {
  // Keep invalid signs visible so editing a negative paste cannot turn it
  // into a positive expense. The existing schema rejects this input.
  if (value.includes('-')) return value
  const digits = value.replace(/\D/g, '')
  if (!digits) return ''
  const cents = Number(digits)
  if (cents === 0 || !Number.isSafeInteger(cents)) return ''
  return displayAmount(cents)
}

// Clipboard amounts already have units. In particular, "12" means R$ 12,00.
export function pastedEntryAmount(value: string) {
  const cents = parseBrlToCents(value)
  if (cents === null || cents < 0) return value.trim().replace(/^R\$\s*/u, '')
  return displayAmount(cents)
}
