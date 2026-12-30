-- Older entries, recurring items and system movements have no known method.
alter table public.entries
  add column payment_method text
  constraint entries_payment_method_check
  check (payment_method in ('pix', 'debit', 'credit'));
