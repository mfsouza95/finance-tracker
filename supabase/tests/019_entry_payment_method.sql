create extension if not exists pgtap;
begin;
select plan(3);

insert into auth.users (id, email, aud, role)
values ('19191919-0000-0000-0000-000000000001', 'payment@test.local', 'authenticated', 'authenticated');
set local role authenticated;
set local "request.jwt.claim.sub" = '19191919-0000-0000-0000-000000000001';
select public.open_month(2026::smallint, 12::smallint, 50000);

insert into public.entries (user_id, month_id, bucket, amount_cents, paid_on, payment_method)
select auth.uid(), m.id, 'fun', 100, current_date, method
from public.months m cross join (values ('pix'), ('debit'), ('credit')) v(method);
select is((select count(distinct payment_method) from public.entries), 3::bigint,
          'all payment methods round trip');

insert into public.entries (user_id, month_id, bucket, amount_cents, paid_on)
select auth.uid(), id, 'essential', 100, current_date from public.months;
select is((select count(*) from public.entries where payment_method is null), 1::bigint,
          'legacy inserts stay unclassified');
select throws_ok($$update public.entries set payment_method = 'invalid'$$,
                 '23514', null, 'reject unsupported methods');
select * from finish();
rollback;
