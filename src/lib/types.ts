// Kiểu dữ liệu dùng chung, đặt tên giống hệt cột trong database (supabase/schema.sql).
// Nhờ vậy ngày 8, khi đổi từ dữ liệu giả sang dữ liệu thật, giao diện gần như không phải sửa.

export type TransactionType = "income" | "expense"; // thu | chi

export type Category = {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
};

export type Transaction = {
  id: string;
  type: TransactionType;
  amount: number; // số nguyên, đơn vị VND (database lưu bigint)
  occurred_on: string; // ngày dạng "YYYY-MM-DD"
  note: string | null;
  category: Category; // danh mục đi kèm (ngày 8 sẽ lấy bằng 1 câu truy vấn nối bảng)
};
