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
import type { Category, NoteHint, Transaction, TransactionType, Transfer, Wallet } from "@/lib/types";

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

// Giao dịch trong 1 khoảng ngày [from, to) — "to" KHÔNG tính (VD ngày đầu tháng sau).
// Nhận cả 1 tháng (MonthRange) lẫn 1 ngày ({ from: "2026-12-09", to: "2026-12-10" }).
export const getTransactions = cache(async (range: Pick<MonthRange, "from" | "to">): Promise<Transaction[]> => {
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

// Thu − chi của các giao dịch CÓ GÁN VÍ, từ ngày `from` trở về sau.
// Dùng để tính ngược "số dư đầu tháng":  số dư đầu tháng = tổng số dư hiện tại − (thu − chi từ đầu tháng tới nay).
// (Chuyển tiền giữa các ví không làm đổi TỔNG số dư nên không cần tính.)
// Supabase trả tối đa 1000 dòng mỗi lần → đọc theo từng "trang" 1000 dòng cho tới hết.
export const getWalletNetSince = cache(async (from: string): Promise<number> => {
  const supabase = await createClient();
  const PAGE = 1000;
  let net = 0;
  for (let start = 0; ; start += PAGE) {
    const { data, error } = await supabase
      .from("transactions")
      .select("type, amount")
      .not("wallet_id", "is", null)
      .gte("occurred_on", from)
      .order("id")
      .range(start, start + PAGE - 1);
    if (error) throw new Error(`Không tính được số dư: ${error.message}`);
    for (const t of data) net += t.type === "income" ? t.amount : -t.amount;
    if (data.length < PAGE) return net;
  }
});


// Ghi chú đã dùng gần đây → form nhập nhanh GỢI Ý và TỰ CHỌN danh mục.
// VD trước đây ghi "Phở" vào "Ăn uống" → lần sau gõ "phở" là tự chọn "Ăn uống".
export const getNoteHints = cache(async (): Promise<NoteHint[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("note, type, category_id")
    .not("note", "is", null)
    .order("created_at", { ascending: false })
    .limit(300);
  if (error) throw new Error(`Không tải được ghi chú: ${error.message}`);

  // Mỗi ghi chú (không phân biệt hoa thường) chỉ giữ lần dùng GẦN NHẤT
  const seen = new Set<string>();
  const hints: NoteHint[] = [];
  for (const row of data as { note: string; type: TransactionType; category_id: string }[]) {
    const key = row.note.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    hints.push({ note: row.note.trim(), type: row.type, categoryId: row.category_id });
  }
  return hints;
});
