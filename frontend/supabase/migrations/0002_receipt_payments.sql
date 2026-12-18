-- LINKO RECEIPT V1.1: payment ledger and balances.
-- Apply after 0001_linko_receipt_schema.sql in the same Supabase project.
create type public.receipt_payment_method as enum ('Cash', 'Bank transfer', 'Card', 'Other');

alter table public.receipts
  add column if not exists due_date date,
  add column if not exists payment_status text not null default 'UNPAID';

alter table public.receipts
  add constraint receipts_payment_status_check
  check (payment_status in ('PAID', 'PARTIAL', 'UNPAID'));

create table if not exists public.receipt_payments (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts(id) on delete restrict,
  amount numeric(14,2) not null check (amount > 0),
  payment_method public.receipt_payment_method not null,
  payment_note text,
  paid_at timestamptz not null default now(),
  idempotency_key uuid not null unique,
  created_at timestamptz not null default now()
);
create index if not exists receipt_payments_receipt_paid_idx on public.receipt_payments(receipt_id, paid_at desc);

-- Backfill legacy initial payments once. The deterministic key prevents duplicates on reruns.
insert into public.receipt_payments (receipt_id, amount, payment_method, paid_at, idempotency_key)
select r.id, r.amount_paid, 'Other', r.issued_at,
       (substr(md5(r.id::text || ':legacy-initial-payment'),1,8)||'-'||substr(md5(r.id::text || ':legacy-initial-payment'),9,4)||'-'||substr(md5(r.id::text || ':legacy-initial-payment'),13,4)||'-'||substr(md5(r.id::text || ':legacy-initial-payment'),17,4)||'-'||substr(md5(r.id::text || ':legacy-initial-payment'),21,12))::uuid
from public.receipts r
where r.amount_paid > 0
on conflict (idempotency_key) do nothing;

update public.receipts
set payment_status = case when amount_paid >= total then 'PAID' when amount_paid > 0 then 'PARTIAL' else 'UNPAID' end;

create or replace function public.record_receipt_payment(
  p_receipt_id uuid,
  p_amount numeric,
  p_method public.receipt_payment_method,
  p_idempotency_key uuid,
  p_note text default null
) returns public.receipts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_receipt public.receipts;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;
  select * into v_receipt from public.receipts where id = p_receipt_id for update;
  if not found then raise exception 'Receipt not found'; end if;
  if not exists (select 1 from public.businesses b where b.id = v_receipt.business_id and b.owner_id = auth.uid()) then
    raise exception 'Not authorised to record payment for this receipt';
  end if;
  if exists (select 1 from public.receipt_payments where idempotency_key = p_idempotency_key) then
    return v_receipt;
  end if;
  if p_amount > greatest(0, v_receipt.total - v_receipt.amount_paid) then
    raise exception 'Payment exceeds outstanding balance';
  end if;
  insert into public.receipt_payments(receipt_id, amount, payment_method, payment_note, idempotency_key)
  values (p_receipt_id, p_amount, p_method, nullif(trim(p_note), ''), p_idempotency_key);
  update public.receipts
  set amount_paid = amount_paid + p_amount,
      payment_status = case when amount_paid + p_amount >= total then 'PAID' when amount_paid + p_amount > 0 then 'PARTIAL' else 'UNPAID' end
  where id = p_receipt_id returning * into v_receipt;
  return v_receipt;
end;
$$;

alter table public.receipt_payments enable row level security;
create policy "Owners view payments for own receipts" on public.receipt_payments
for select using (exists (
  select 1 from public.receipts r join public.businesses b on b.id = r.business_id
  where r.id = receipt_payments.receipt_id and b.owner_id = auth.uid()
));
