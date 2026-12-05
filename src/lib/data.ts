// ĐỌC DỮ LIỆU từ Supabase — chỉ dùng trên SERVER (Server Component).
//
// Gom mọi câu truy vấn vào 1 file:
// - Trang chỉ việc gọi getTransactions(...) mà không cần biết SQL/Supabase viết thế nào.
// - Mai này đổi database, chỉ sửa file này.
//
// "server-only": nếu lỡ import file này vào Client Component, Next.js báo lỗi ngay lúc build
// → không bao giờ vô tình đưa code truy vấn xuống trình duyệt.
import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { MonthRange } from "@/lib/month";
import type { Category, Transaction, Transfer, Wallet } from "@/lib/types";

// Cột cần lấy của bảng categories (dùng lại ở nhiều câu truy vấn)
const CATEGORY_COLUMNS = "id, name, type, icon, color, user_id";
// Thông tin ví gọn đi kèm giao dịch / lần chuyển tiền
const WALLET_REF = "id, name, icon";

// cache() của React: trong CÙNG 1 lần tải trang, gọi getCategories() 3 lần
// thì chỉ truy vấn database 1 lần (header, hộp thoại, trang... dùng chung kết quả).
export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  // RLS tự lọc: chỉ trả danh mục mặc định (user_id = NULL) + danh mục của chính mình
  const { data, error } = await supabase
    .from("categories")
    .select(CATEGORY_COLUMNS)
    // Danh mục mặc định lên trước (nullsFirst), rồi đến danh mục tự tạo theo thứ tự tạo
    .order("user_id", { ascending: true, nullsFirst: true })
    .order("created_at", { ascending: true });

  // Lỗi bất ngờ (mất mạng, database sập...) → ném lỗi để error.tsx hiện màn hình "Thử lại"
  if (error) throw new Error(`Không tải được danh mục: ${error.message}`);
  return data;
});

// Giao dịch trong 1 khoảng ngày [from, to) — "to" KHÔNG tính (ngày đầu tháng sau).
export const getTransactions = cache(async (range: MonthRange): Promise<Transaction[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    // "category:categories(...)" = NỐI BẢNG: lấy luôn danh mục của từng giao dịch trong 1 câu truy vấn,
    // kết quả đặt vào thuộc tính "category". (Supabase tự hiểu nhờ khoá ngoại category_id.)
    // "!inner" không cần ở đây vì giao dịch nào cũng bắt buộc có danh mục.
    // Nối thêm bảng wallets: giao dịch chưa gán ví thì "wallet" là null
    .select(
      `id, type, amount, occurred_on, note, category:categories(${CATEGORY_COLUMNS}), wallet:wallets(${WALLET_REF})`,
    )
    .gte("occurred_on", range.from) // >= ngày đầu tháng
    .lt("occurred_on", range.to) // <  ngày đầu tháng sau
    // Mới nhất lên trên; cùng ngày thì giao dịch nhập sau lên trên
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Không tải được giao dịch: ${error.message}`);
  // Supabase không biết chắc "category" là 1 object hay 1 mảng → ta khẳng định kiểu cho TypeScript
  return data as unknown as Transaction[];
});

// Các ví kèm SỐ DƯ HIỆN TẠI. Đọc từ view wallet_balances (supabase/003-vi.sql):
// database tự cộng thu/chi/chuyển tiền của từng ví, server chỉ nhận về vài dòng kết quả.
export const getWallets = cache(async (): Promise<Wallet[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallet_balances")
    .select("id, name, icon, color, initial_balance, balance")
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Không tải được ví: ${error.message}`);
  return data;
});

// Các lần chuyển tiền trong 1 tháng.
// Bảng transfers có 2 khoá ngoại cùng trỏ tới wallets → phải ghi rõ tên khoá ngoại (!...)
// để Supabase biết nối theo cột nào: from_wallet_id hay to_wallet_id.
export const getTransfers = cache(async (range: MonthRange): Promise<Transfer[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transfers")
    .select(
      `id, amount, occurred_on, note,
       from_wallet:wallets!transfers_from_wallet_id_fkey(${WALLET_REF}),
       to_wallet:wallets!transfers_to_wallet_id_fkey(${WALLET_REF})`,
    )
    .gte("occurred_on", range.from)
    .lt("occurred_on", range.to)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Không tải được lịch sử chuyển tiền: ${error.message}`);
  return data as unknown as Transfer[];
});
