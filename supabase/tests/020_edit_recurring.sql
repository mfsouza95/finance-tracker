create extension if not exists pgtap;
begin;
select plan(6);
insert into auth.users (id, email, aud, role)
values ('20202020-0000-4000-8000-000000000001', 'edit@test.local', 'authenticated', 'authenticated');
set local role authenticated;
set local "request.jwt.claim.sub" = '20202020-0000-4000-8000-000000000001';
insert into public.categories (user_id, name, bucket) values (auth.uid(), 'Bills', 'essential');
select public.create_recurring_template('Plan', 101, 10::smallint, null, 'fun',
  5::smallint, 2030::smallint, 1::smallint);
select public.open_month(2030::smallint, n::smallint, 10000) from generate_series(1,3) n;
select public.close_month(id, 0) from public.months where month = 1;
update public.entries set note = 'edited' where installment_index = 2;
delete from public.entries where installment_index = 3;
select public.edit_recurring_template(id, 'essential', true, (select id from public.categories), 'pix')
from public.recurring_templates;
select is((select count(*) from public.entries), 2::bigint, 'deleted installment stays deleted');
select ok((select bucket = 'fun' and payment_method is null from public.entries
           where installment_index = 1), 'closed month unchanged');
select ok((select bucket = 'essential' and category_id is not null and payment_method = 'pix'
           and note = 'edited' and amount_cents = 101 from public.entries where installment_index = 2),
          'open installment moves without losing its note or amount');
select public.edit_recurring_template(id, 'fun', false, null, 'credit') from public.recurring_templates;
select is((select payment_method from public.entries where installment_index = 2), 'pix', 'future only');
select public.open_month(2030::smallint, 4::smallint, 10000);
select ok((select payment_method = 'credit' and bucket = 'fun' and category_id is null
           from public.entries where installment_index = 4), 'future entry inherits changes');
select throws_ok($$select public.edit_recurring_template(id, 'fun', true, null, 'invalid')
                   from public.recurring_templates$$, '23514', null, 'invalid method rejected');
select * from finish();
rollback;
