alter table public.recurring_templates
  add column payment_method text check (payment_method in ('pix', 'debit', 'credit'));

-- Both open_month and template backfill insert entries with this link.
create function public.copy_recurring_payment()
returns trigger language plpgsql security invoker set search_path = ''
as $$
begin
  select t.payment_method into new.payment_method
  from public.recurring_templates t
  where t.user_id = new.user_id and t.id = new.recurring_template_id;
  return new;
end;
$$;

create trigger entries_copy_recurring_payment
  before insert on public.entries
  for each row when (new.recurring_template_id is not null)
  execute function public.copy_recurring_payment();

create function public.edit_recurring_template(
  p_id uuid, p_bucket public.bucket, p_apply_open boolean,
  p_category_id uuid default null, p_payment_method text default null
)
returns void language plpgsql security invoker set search_path = ''
as $$
declare
  t public.recurring_templates;
begin
  select * into strict t from public.recurring_templates
  where id = p_id and user_id = auth.uid() for update;

  if p_category_id is not null and not exists (
    select 1 from public.categories c
    where c.user_id = t.user_id and c.id = p_category_id
      and (not c.archived or c.id = t.category_id)
  ) then
    raise exception 'category unavailable';
  end if;

  update public.recurring_templates
  set category_id = p_category_id, bucket = p_bucket, payment_method = p_payment_method
  where id = t.id and user_id = t.user_id
  returning * into strict t;

  if p_apply_open then
    update public.entries e
    set category_id = t.category_id, bucket = t.bucket, payment_method = t.payment_method
    from public.months m
    where e.user_id = t.user_id and e.recurring_template_id = t.id
      and m.id = e.month_id and m.user_id = e.user_id and m.status = 'open';
  end if;
end;
$$;

revoke all on function public.edit_recurring_template(uuid, public.bucket, boolean, uuid, text)
  from public, anon;
grant execute on function public.edit_recurring_template(uuid, public.bucket, boolean, uuid, text)
  to authenticated;
