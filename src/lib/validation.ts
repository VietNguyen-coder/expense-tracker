// KIỂM TRA DỮ LIỆU NHẬP bằng thư viện zod.
//
// Ý tưởng: mô tả "dữ liệu hợp lệ trông như thế nào" MỘT lần (gọi là schema),
// rồi dùng schema đó ở CẢ 2 nơi:
// - Trình duyệt: báo lỗi ngay khi bấm Lưu, không phải chờ server.
// - Server Action: kiểm tra LẠI. Bắt buộc, vì ai cũng có thể gửi yêu cầu thẳng tới server
//   mà không đi qua form (VD: dùng công cụ gửi request) → không được tin dữ liệu từ trình duyệt.
import { z } from "zod";

const type = z.enum(["income", "expense"], { error: "Vui lòng chọn Chi hoặc Thu." });

// Số tiền giao dịch / chuyển tiền: số nguyên dương
const amount = z
  .number({ error: "Số tiền không hợp lệ." })
  .int("Số tiền phải là số nguyên.")
  .positive("Vui lòng nhập số tiền lớn hơn 0.")
  .max(999_999_999_999, "Số tiền quá lớn.");

const occurredOn = z.iso.date({ error: "Vui lòng chọn ngày hợp lệ." });

// Ghi chú không bắt buộc: bỏ khoảng trắng thừa; để trống thì lưu NULL
const note = z
  .string()
  .trim()
  .max(200, "Ghi chú tối đa 200 ký tự.")
  .transform((v) => v || null);

export const transactionSchema = z.object({
  // Có id = đang SỬA giao dịch cũ; không có = THÊM mới
  id: z.uuid().optional(),
  type,
  amount,
  categoryId: z.uuid({ error: "Vui lòng chọn danh mục." }),
  occurredOn,
  note,
  // null = không gán ví (giao dịch cũ trước khi có tính năng ví)
  walletId: z.uuid({ error: "Ví không hợp lệ." }).nullable(),
});

// z.input = kiểu dữ liệu TRƯỚC khi kiểm tra (form gửi lên)
export type TransactionInput = z.input<typeof transactionSchema>;

export const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Vui lòng nhập tên danh mục.").max(50, "Tên tối đa 50 ký tự."),
  type,
  icon: z.string().trim().min(1, "Vui lòng chọn biểu tượng.").max(16, "Biểu tượng không hợp lệ."),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Màu không hợp lệ."),
});

export type CategoryInput = z.input<typeof categorySchema>;

export const walletSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Vui lòng nhập tên ví.").max(40, "Tên tối đa 40 ký tự."),
  icon: z.string().trim().min(1, "Vui lòng chọn biểu tượng.").max(16, "Biểu tượng không hợp lệ."),
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Màu không hợp lệ."),
  // Số dư HIỆN TẠI người dùng nhập (xem đúng số trong app ngân hàng). Có thể âm: thẻ tín dụng đang nợ.
  balance: z
    .number({ error: "Số dư không hợp lệ." })
    .int("Số dư phải là số nguyên.")
    .min(-999_999_999_999, "Số dư quá lớn.")
    .max(999_999_999_999, "Số dư quá lớn."),
});

export type WalletInput = z.input<typeof walletSchema>;

export const transferSchema = z
  .object({
    fromWalletId: z.uuid({ error: "Vui lòng chọn ví chuyển đi." }),
    toWalletId: z.uuid({ error: "Vui lòng chọn ví nhận." }),
    amount,
    occurredOn,
    note,
  })
  // .refine: kiểm tra liên quan tới NHIỀU ô cùng lúc — 2 ví phải khác nhau
  .refine((d) => d.fromWalletId !== d.toWalletId, {
    message: "Ví nhận phải khác ví chuyển đi.",
    path: ["toWalletId"],
  });

export type TransferInput = z.input<typeof transferSchema>;

// Lấy lỗi ĐẦU TIÊN của mỗi ô: { amount: "Vui lòng nhập số tiền lớn hơn 0.", ... }
// để hiện ngay dưới đúng ô bị sai.
export function fieldErrors(error: z.ZodError) {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    result[field] ??= issue.message;
  }
  return result;
}
