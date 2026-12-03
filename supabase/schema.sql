-- =====================================================================
-- Database cho app Quản lý chi tiêu
-- Cách chạy: Supabase Dashboard → SQL Editor → New query → dán toàn bộ file → Run
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Bảng danh mục (Ăn uống, Đi lại, Lương...)
--    user_id = NULL  → danh mục mặc định, ai cũng thấy
--    user_id = có    → danh mục riêng của 1 người dùng
-- ---------------------------------------------------------------------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 50),
  type        text not null check (type in ('income', 'expense')),
  icon        text not null default '💰',
  color       text not null default '#64748b',
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. Bảng giao dịch (mỗi khoản thu hoặc chi là 1 dòng)
--    amount lưu số nguyên theo VND (không dùng số thập phân để tránh sai số)
-- ---------------------------------------------------------------------
create table public.transactions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id  uuid not null references public.categories (id) on delete restrict,
  type         text not null check (type in ('income', 'expense')),
  amount       bigint not null check (amount > 0),
  occurred_on  date not null default current_date,
  note         text check (char_length(note) <= 200),
  created_at   timestamptz not null default now()
);

-- Tăng tốc truy vấn "giao dịch của tôi trong tháng X"
create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc);

-- ---------------------------------------------------------------------
-- 3. Bảo mật theo dòng (Row Level Security)
--    Mỗi người chỉ đọc/sửa được dữ liệu của chính mình.
-- ---------------------------------------------------------------------
alter table public.categories   enable row level security;
alter table public.transactions enable row level security;

-- Danh mục: thấy danh mục mặc định + danh mục của mình
create policy "categories_select" on public.categories
  for select to authenticated
  using (user_id is null or user_id = auth.uid());

-- Danh mục: chỉ thêm/sửa/xoá danh mục của mình (không đụng được danh mục mặc định)
create policy "categories_insert" on public.categories
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "categories_update" on public.categories
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "categories_delete" on public.categories
  for delete to authenticated
  using (user_id = auth.uid());

-- Giao dịch: chỉ thao tác trên giao dịch của mình
create policy "transactions_select" on public.transactions
  for select to authenticated
  using (user_id = auth.uid());

create policy "transactions_insert" on public.transactions
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "transactions_update" on public.transactions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "transactions_delete" on public.transactions
  for delete to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- 4. Danh mục mặc định
-- ---------------------------------------------------------------------
insert into public.categories (name, type, icon, color) values
  ('Ăn uống',   'expense', '🍜', '#ef4444'),
  ('Đi lại',    'expense', '🛵', '#f97316'),
  ('Mua sắm',   'expense', '🛍️', '#eab308'),
  ('Nhà ở',     'expense', '🏠', '#8b5cf6'),
  ('Hoá đơn',   'expense', '🧾', '#06b6d4'),
  ('Giải trí',  'expense', '🎮', '#ec4899'),
  ('Sức khoẻ',  'expense', '💊', '#10b981'),
  ('Học tập',   'expense', '📚', '#3b82f6'),
  ('Khác',      'expense', '📦', '#64748b'),
  ('Lương',     'income',  '💼', '#22c55e'),
  ('Thưởng',    'income',  '🎁', '#14b8a6'),
  ('Làm thêm',  'income',  '💻', '#0ea5e9'),
  ('Thu khác',  'income',  '💰', '#84cc16');
