// Kiểu dữ liệu dùng chung, đặt tên giống hệt cột trong database (thư mục supabase/).
// Nhờ vậy khi đổi từ dữ liệu giả sang dữ liệu thật (ngày 8), giao diện gần như không phải sửa.

export type TransactionType = "income" | "expense"; // thu | chi

export type Category = {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  user_id: string | null; // null = danh mục mặc định (ai cũng thấy, không sửa/xoá được)
};

// Ví / tài khoản: tiền mặt, ngân hàng, ví điện tử... (supabase/003-vi.sql)
export type Wallet = {
  id: string;
  name: string;
  icon: string;
  color: string;
  initial_balance: number; // số dư lúc bắt đầu ghi chép
  balance: number; // số dư hiện tại, database tự tính (view wallet_balances)
};

// Phần thông tin ví đi kèm mỗi giao dịch / lần chuyển tiền
export type WalletRef = Pick<Wallet, "id" | "name" | "icon">;

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number; // số nguyên, đơn vị VND (database lưu bigint)
  occurred_on: string; // ngày dạng "YYYY-MM-DD"
  note: string | null;
  category: Category; // danh mục đi kèm, lấy bằng 1 câu truy vấn nối bảng (src/lib/data.ts)
  wallet: WalletRef | null; // null = giao dịch cũ chưa gán ví
};

export type Transfer = {
  id: string;
  amount: number;
  occurred_on: string;
  note: string | null;
  from_wallet: WalletRef;
  to_wallet: WalletRef;
};

// Ghi chú đã dùng trước đây + danh mục của nó → form nhập nhanh tự chọn danh mục (src/lib/data.ts)
export type NoteHint = { note: string; type: TransactionType; categoryId: string };
