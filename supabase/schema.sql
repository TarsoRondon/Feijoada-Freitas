create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password_hash text not null,
  must_change_password boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null default 0 check (unit_price >= 0),
  total numeric(10,2) not null default 0 check (total >= 0),
  modality text not null check (modality in ('Entrega','Retirada','Presente')),
  payment_method text not null default 'Pix' check (payment_method in ('Pix','Dinheiro')),
  payment_status text not null default 'Pendente' check (payment_status in ('Pago','Pendente')),
  conference_status text not null default 'A conferir' check (conference_status in ('A conferir','Verificado','Cancelado')),
  order_date date not null default current_date,
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists orders_order_date_idx on public.orders(order_date desc);
create index if not exists orders_due_date_idx on public.orders(due_date);
-- Access is server-side only using the Supabase service role key; never expose that key to the browser.
