-- LINKO - RECEIPT | Hosted multi-user database foundation
-- Apply only to a new Supabase project after reviewing the schema.
create extension if not exists pgcrypto;

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_name text not null,
  business_phone text,
  currency_code char(3) not null default 'NGN',
  currency_symbol text not null default '₦',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_name text not null,
  customer_phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.receipts (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  receipt_number text not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name_snapshot text not null default '',
  customer_phone_snapshot text not null default '',
  business_name_snapshot text not null,
  business_phone_snapshot text,
  currency_code char(3) not null,
  currency_symbol text not null,
  subtotal numeric(14,2) not null check (subtotal >= 0),
  discount numeric(14,2) not null default 0 check (discount >= 0),
  total numeric(14,2) not null check (total >= 0),
  amount_paid numeric(14,2) not null default 0 check (amount_paid >= 0),
  issued_at timestamptz not null default now(),
  unique (business_id, receipt_number)
);

create table if not exists public.receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts(id) on delete cascade,
  description text not null,
  quantity numeric(12,3) not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) generated always as (quantity * unit_price) stored
);

create index if not exists customers_business_idx on public.customers(business_id);
create index if not exists receipts_business_issued_idx on public.receipts(business_id, issued_at desc);
create index if not exists receipt_items_receipt_idx on public.receipt_items(receipt_id);

alter table public.businesses enable row level security;
alter table public.customers enable row level security;
alter table public.receipts enable row level security;
alter table public.receipt_items enable row level security;

create policy "Owners manage own businesses" on public.businesses
for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Owners manage own customers" on public.customers
for all using (exists (
  select 1 from public.businesses b where b.id = customers.business_id and b.owner_id = auth.uid()
)) with check (exists (
  select 1 from public.businesses b where b.id = customers.business_id and b.owner_id = auth.uid()
));

create policy "Owners manage own receipts" on public.receipts
for all using (exists (
  select 1 from public.businesses b where b.id = receipts.business_id and b.owner_id = auth.uid()
)) with check (exists (
  select 1 from public.businesses b where b.id = receipts.business_id and b.owner_id = auth.uid()
));

create policy "Owners manage items for own receipts" on public.receipt_items
for all using (exists (
  select 1 from public.receipts r join public.businesses b on b.id = r.business_id
  where r.id = receipt_items.receipt_id and b.owner_id = auth.uid()
)) with check (exists (
  select 1 from public.receipts r join public.businesses b on b.id = r.business_id
  where r.id = receipt_items.receipt_id and b.owner_id = auth.uid()
));
