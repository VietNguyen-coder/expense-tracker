-- =====================================================================
-- 003: VÍ / TÀI KHOẢN (tiền mặt, ngân hàng, ví điện tử...) và CHUYỂN TIỀN giữa các ví
-- Chạy SAU schema.sql và 002-cap-quyen.sql:
--   Supabase Dashboard → SQL Editor → New query → dán toàn bộ file → Run
--
-- Chỉ THÊM bảng/cột mới, không xoá gì → giao dịch cũ vẫn còn nguyên
-- (giao dịch cũ có wallet_id = NULL, hiện là "Chưa gán ví").
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Bảng ví
--    initial_balance = số dư lúc bắt đầu ghi chép. Có thể âm (VD: thẻ tín dụng đang nợ).
--    KHÔNG lưu số tài khoản, số thẻ: app chỉ cần biết tên để phân biệt.
-- ---------------------------------------------------------------------
create table public.wallets (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 40),
  icon             text not null default '💵',
  color            text not null default '#22c55e',
  initial_balance  bigint not null default 0,
  created_at       timestamptz not null default now()
);

create index wallets_user_idx on public.wallets (user_id);

-- ---------------------------------------------------------------------
-- 2. Giao dịch thuộc ví nào (không bắt buộc, để giao dịch cũ không bị lỗi)
--    on delete restrict: ví còn giao dịch thì không xoá được → không mất dữ liệu
-- ---------------------------------------------------------------------
alter table public.transactions
  add column wallet_id uuid references public.wallets (id) on delete restrict;

create index transactions_wallet_idx on public.transactions (wallet_id);

-- ---------------------------------------------------------------------
-- 3. Bảng chuyển tiền giữa 2 ví (VD: rút 2 triệu từ Vietcombank ra tiền mặt)
--    Tách riêng khỏi bảng transactions vì chuyển tiền KHÔNG phải thu hay chi:
--    tổng tài sản không đổi, chỉ đổi chỗ để → không được tính vào tổng thu/chi của tháng.
-- ---------------------------------------------------------------------
create table public.transfers (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  from_wallet_id  uuid not null references public.wallets (id) on delete restrict,
  to_wallet_id    uuid not null references public.wallets (id) on delete restrict,
  amount          bigint not null check (amount > 0),
  occurred_on     date not null default current_date,
  note            text check (char_length(note) <= 200),
  created_at      timestamptz not null default now(),
  check (from_wallet_id <> to_wallet_id) -- không chuyển từ ví sang chính nó
);

create index transfers_user_date_idx on public.transfers (user_id, occurred_on desc);
create index transfers_from_idx on public.transfers (from_wallet_id);
create index transfers_to_idx on public.transfers (to_wallet_id);

-- ---------------------------------------------------------------------
-- 4. Bảo mật theo dòng (RLS)
-- ---------------------------------------------------------------------
alter table public.wallets   enable row level security;
alter table public.transfers enable row level security;

create policy "wallets_all" on public.wallets
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Hàm kiểm tra "ví này có phải của tôi không" (NULL = không gán ví → cho qua).
-- Vì sao cần? Khoá ngoại chỉ kiểm tra ví CÓ TỒN TẠI, không kiểm tra ví của AI.
-- Thiếu bước này, ai đó biết id ví của người khác có thể ghi giao dịch vào ví đó.
create function public.owns_wallet(wid uuid)
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select wid is null
      or exists (select 1 from public.wallets w where w.id = wid and w.user_id = auth.uid());
$$;

create policy "transfers_select" on public.transfers
  for select to authenticated
  using (user_id = auth.uid());

create policy "transfers_insert" on public.transfers
  for insert to authenticated
  with check (user_id = auth.uid() and public.owns_wallet(from_wallet_id) and public.owns_wallet(to_wallet_id));

create policy "transfers_delete" on public.transfers
  for delete to authenticated
  using (user_id = auth.uid());

-- Giao dịch: thay 2 policy thêm/sửa cũ bằng bản có kiểm tra ví
drop policy "transactions_insert" on public.transactions;
drop policy "transactions_update" on public.transactions;

create policy "transactions_insert" on public.transactions
  for insert to authenticated
  with check (user_id = auth.uid() and public.owns_wallet(wallet_id));

create policy "transactions_update" on public.transactions
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.owns_wallet(wallet_id));

-- ---------------------------------------------------------------------
-- 5. View tính SỐ DƯ từng ví ngay trong database:
--    số dư = số dư ban đầu + thu − chi + tiền chuyển đến − tiền chuyển đi
--    Để database cộng (SUM) thay vì tải hết giao dịch về server → vẫn nhanh khi có hàng chục nghìn dòng.
--    security_invoker = true: view chạy với quyền NGƯỜI XEM → RLS vẫn áp dụng, chỉ thấy ví của mình.
-- ---------------------------------------------------------------------
create view public.wallet_balances
with (security_invoker = true) as
select
  w.id,
  w.user_id,
  w.name,
  w.icon,
  w.color,
  w.initial_balance,
  w.created_at,
  (
    w.initial_balance
    + coalesce((select sum(case when t.type = 'income' then t.amount else -t.amount end)
                from public.transactions t where t.wallet_id = w.id), 0)
    + coalesce((select sum(tr.amount) from public.transfers tr where tr.to_wallet_id = w.id), 0)
    - coalesce((select sum(tr.amount) from public.transfers tr where tr.from_wallet_id = w.id), 0)
  )::bigint as balance
from public.wallets w;

-- ---------------------------------------------------------------------
-- 6. Cấp quyền (xem giải thích trong 002-cap-quyen.sql)
-- ---------------------------------------------------------------------
grant select, insert, update, delete on public.wallets   to authenticated;
grant select, insert, delete         on public.transfers to authenticated;
grant select                         on public.wallet_balances to authenticated;
