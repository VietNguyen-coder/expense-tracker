"use server";
// SERVER ACTIONS cho giao dịch và danh mục: thêm, sửa, xoá.
//
// Mỗi hàm làm theo 4 bước giống nhau:
//   1. Kiểm tra ĐÃ ĐĂNG NHẬP chưa (Server Action gọi được bằng request trực tiếp, không chỉ qua giao diện)
//   2. Kiểm tra DỮ LIỆU bằng zod (src/lib/validation.ts)
//   3. Ghi vào database (RLS đảm bảo chỉ đụng được dữ liệu của chính mình)
//   4. refresh() → Next.js dựng lại trang đang xem và gửi kèm trong CÙNG phản hồi,
//      nên danh sách/tổng tiền cập nhật ngay mà không phải tải lại trang.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  categorySchema,
  fieldErrors,
  transactionSchema,
  transferSchema,
  walletSchema,
  type CategoryInput,
  type TransactionInput,
  type TransferInput,
  type WalletInput,
} from "@/lib/validation";

// Kết quả trả về cho giao diện: thành công kèm câu thông báo, hoặc lỗi (chung + theo từng ô)
export type ActionResult =
  | { ok: true; message: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const NOT_LOGGED_IN: ActionResult = { ok: false, error: "Phiên đăng nhập đã hết hạn, hãy đăng nhập lại." };
const UNKNOWN_ERROR: ActionResult = { ok: false, error: "Có lỗi xảy ra, vui lòng thử lại." };

// Bước 1: lấy người dùng đang đăng nhập. getClaims() kiểm tra chữ ký vé đăng nhập (không tin cookie mù quáng).
async function getUser() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  return userId ? { supabase, userId } : null;
}

// ---------------------------------------------------------------------
// GIAO DỊCH
// ---------------------------------------------------------------------

// Dùng chung cho THÊM (không có id) và SỬA (có id)
export async function saveTransaction(input: TransactionInput): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu chưa hợp lệ.", fieldErrors: fieldErrors(parsed.error) };
  }
  const { id, type, amount, categoryId, occurredOn, note, walletId } = parsed.data;

  // Ví (nếu có chọn) phải là ví của mình. RLS chỉ trả về ví của mình → không thấy = không phải của mình.
  // (Database cũng tự chặn bằng hàm owns_wallet trong 003-vi.sql — 2 lớp bảo vệ.)
  if (walletId) {
    const { data: wallet } = await user.supabase.from("wallets").select("id").eq("id", walletId).maybeSingle();
    if (!wallet) return { ok: false, error: "Ví không tồn tại.", fieldErrors: { walletId: "Hãy chọn lại ví." } };
  }

  // Danh mục phải tồn tại, mình được thấy (RLS lo), và ĐÚNG LOẠI:
  // không cho ghi một khoản "Chi" vào danh mục "Lương".
  const { data: category } = await user.supabase.from("categories").select("type").eq("id", categoryId).maybeSingle();
  if (!category) return { ok: false, error: "Danh mục không tồn tại.", fieldErrors: { categoryId: "Danh mục không tồn tại." } };
  if (category.type !== type) {
    return { ok: false, error: "Danh mục không khớp loại Thu/Chi.", fieldErrors: { categoryId: "Hãy chọn lại danh mục." } };
  }

  // Tên cột trong database (snake_case) khác tên trong code (camelCase) → đổi lại cho khớp
  const row = { type, amount, category_id: categoryId, occurred_on: occurredOn, note, wallet_id: walletId };

  if (id) {
    // .select("id") để biết có dòng nào thật sự được sửa không.
    // Sửa giao dịch của người khác → RLS lọc mất → 0 dòng → báo "không tìm thấy".
    const { data, error } = await user.supabase.from("transactions").update(row).eq("id", id).select("id");
    if (error) return UNKNOWN_ERROR;
    if (data.length === 0) return { ok: false, error: "Không tìm thấy giao dịch (có thể đã bị xoá)." };
    refresh();
    return { ok: true, message: "Đã lưu thay đổi." };
  }

  const { error } = await user.supabase.from("transactions").insert({ ...row, user_id: user.userId });
  if (error) return UNKNOWN_ERROR;
  refresh();
  return { ok: true, message: "Đã thêm giao dịch." };
}

export async function deleteTransaction(id: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const { data, error } = await user.supabase.from("transactions").delete().eq("id", id).select("id");
  if (error) return UNKNOWN_ERROR;
  if (data.length === 0) return { ok: false, error: "Không tìm thấy giao dịch (có thể đã bị xoá)." };
  refresh();
  return { ok: true, message: "Đã xoá giao dịch." };
}

// ---------------------------------------------------------------------
// DANH MỤC (chỉ danh mục tự tạo; danh mục mặc định có user_id = NULL nên RLS chặn sửa/xoá)
// ---------------------------------------------------------------------

export async function saveCategory(input: CategoryInput): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu chưa hợp lệ.", fieldErrors: fieldErrors(parsed.error) };
  }
  const { id, name, type, icon, color } = parsed.data;

  if (id) {
    // KHÔNG cho đổi loại Thu/Chi khi sửa: giao dịch cũ trong danh mục sẽ bị lệch loại.
    const { data, error } = await user.supabase
      .from("categories")
      .update({ name, icon, color })
      .eq("id", id)
      .select("id");
    if (error) return UNKNOWN_ERROR;
    if (data.length === 0) return { ok: false, error: "Không sửa được danh mục này." };
    refresh();
    return { ok: true, message: "Đã lưu danh mục." };
  }

  // Danh mục tự tạo phải ghi rõ user_id (cột này mặc định NULL = danh mục chung)
  const { error } = await user.supabase.from("categories").insert({ name, type, icon, color, user_id: user.userId });
  if (error) return UNKNOWN_ERROR;
  refresh();
  return { ok: true, message: "Đã thêm danh mục." };
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const { data, error } = await user.supabase.from("categories").delete().eq("id", id).select("id");
  if (error) {
    // 23503 = mã lỗi Postgres "vi phạm khoá ngoại": schema.sql đặt "on delete restrict",
    // nên danh mục còn giao dịch thì database KHÔNG cho xoá → không bao giờ mất dữ liệu.
    if (error.code === "23503") {
      return { ok: false, error: "Danh mục đang có giao dịch. Hãy chuyển hoặc xoá các giao dịch đó trước." };
    }
    return UNKNOWN_ERROR;
  }
  if (data.length === 0) return { ok: false, error: "Không xoá được danh mục này." };
  refresh();
  return { ok: true, message: "Đã xoá danh mục." };
}

// ---------------------------------------------------------------------
// VÍ / TÀI KHOẢN (supabase/003-vi.sql)
// ---------------------------------------------------------------------

// Người dùng nhập SỐ DƯ HIỆN TẠI (xem trong app ngân hàng), không phải "số dư ban đầu".
// Database lưu initial_balance, nên ta tính ngược:
//   số dư hiện tại = initial_balance + (thu − chi ± chuyển tiền)
//   → initial_balance mới = initial_balance cũ + (số dư muốn đặt − số dư hiện tại)
// Nhờ vậy khi số trong app lệch với ngân hàng (quên ghi vài khoản), chỉ cần sửa ví và gõ lại số đúng.
export async function saveWallet(input: WalletInput): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const parsed = walletSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu chưa hợp lệ.", fieldErrors: fieldErrors(parsed.error) };
  }
  const { id, name, icon, color, balance } = parsed.data;

  if (id) {
    const { data: current } = await user.supabase
      .from("wallet_balances")
      .select("initial_balance, balance")
      .eq("id", id)
      .maybeSingle();
    if (!current) return { ok: false, error: "Không tìm thấy ví." };

    const initial_balance = current.initial_balance + (balance - current.balance);
    const { error } = await user.supabase.from("wallets").update({ name, icon, color, initial_balance }).eq("id", id);
    if (error) return UNKNOWN_ERROR;
    refresh();
    return { ok: true, message: "Đã lưu ví." };
  }

  // Ví mới chưa có giao dịch nào → số dư ban đầu chính là số dư hiện tại
  const { error } = await user.supabase
    .from("wallets")
    .insert({ name, icon, color, initial_balance: balance, user_id: user.userId });
  if (error) return UNKNOWN_ERROR;
  refresh();
  return { ok: true, message: "Đã thêm ví." };
}

export async function deleteWallet(id: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const { data, error } = await user.supabase.from("wallets").delete().eq("id", id).select("id");
  if (error) {
    // Ví còn giao dịch / lần chuyển tiền → khoá ngoại "on delete restrict" chặn lại
    if (error.code === "23503") {
      return { ok: false, error: "Ví đang có giao dịch hoặc chuyển tiền. Hãy xoá hoặc chuyển chúng sang ví khác trước." };
    }
    return UNKNOWN_ERROR;
  }
  if (data.length === 0) return { ok: false, error: "Không xoá được ví này." };
  refresh();
  return { ok: true, message: "Đã xoá ví." };
}

export async function saveTransfer(input: TransferInput): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const parsed = transferSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Dữ liệu chưa hợp lệ.", fieldErrors: fieldErrors(parsed.error) };
  }
  const { fromWalletId, toWalletId, amount, occurredOn, note } = parsed.data;

  // Cả 2 ví phải là của mình (RLS chỉ trả về ví của mình)
  const { data: wallets } = await user.supabase.from("wallets").select("id").in("id", [fromWalletId, toWalletId]);
  if (wallets?.length !== 2) return { ok: false, error: "Ví không tồn tại." };

  const { error } = await user.supabase.from("transfers").insert({
    from_wallet_id: fromWalletId,
    to_wallet_id: toWalletId,
    amount,
    occurred_on: occurredOn,
    note,
    user_id: user.userId,
  });
  if (error) return UNKNOWN_ERROR;
  refresh();
  return { ok: true, message: "Đã ghi chuyển tiền." };
}

export async function deleteTransfer(id: string): Promise<ActionResult> {
  const user = await getUser();
  if (!user) return NOT_LOGGED_IN;

  const { data, error } = await user.supabase.from("transfers").delete().eq("id", id).select("id");
  if (error) return UNKNOWN_ERROR;
  if (data.length === 0) return { ok: false, error: "Không tìm thấy lần chuyển tiền này." };
  refresh();
  return { ok: true, message: "Đã xoá lần chuyển tiền." };
}
