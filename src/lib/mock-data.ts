// DỮ LIỆU GIẢ — chỉ dùng để dựng giao diện (ngày 4–6).
// Ngày 8 sẽ xoá file này và đọc dữ liệu thật từ Supabase.
import type { Category, Transaction } from "./types";

// Lấy đúng tên, biểu tượng, màu như danh mục mặc định trong schema.sql
const cat = {
  anUong: { id: "c1", name: "Ăn uống", type: "expense", icon: "🍜", color: "#ef4444" },
  diLai: { id: "c2", name: "Đi lại", type: "expense", icon: "🛵", color: "#f97316" },
  muaSam: { id: "c3", name: "Mua sắm", type: "expense", icon: "🛍️", color: "#eab308" },
  nhaO: { id: "c4", name: "Nhà ở", type: "expense", icon: "🏠", color: "#8b5cf6" },
  hoaDon: { id: "c5", name: "Hoá đơn", type: "expense", icon: "🧾", color: "#06b6d4" },
  luong: { id: "c10", name: "Lương", type: "income", icon: "💼", color: "#22c55e" },
  lamThem: { id: "c12", name: "Làm thêm", type: "income", icon: "💻", color: "#0ea5e9" },
} satisfies Record<string, Category>;

export const mockTransactions: Transaction[] = [
  { id: "t1", type: "expense", amount: 45000, occurred_on: "2026-12-03", note: "Ăn trưa", category: cat.anUong },
  { id: "t2", type: "expense", amount: 25000, occurred_on: "2026-12-03", note: "Cà phê", category: cat.anUong },
  { id: "t3", type: "expense", amount: 80000, occurred_on: "2026-12-02", note: "Đổ xăng", category: cat.diLai },
  { id: "t4", type: "expense", amount: 450000, occurred_on: "2026-12-02", note: "Tiền điện nước", category: cat.hoaDon },
  { id: "t5", type: "income", amount: 1500000, occurred_on: "2026-12-02", note: "Làm web cho bạn", category: cat.lamThem },
  { id: "t6", type: "expense", amount: 320000, occurred_on: "2026-12-01", note: "Áo khoác", category: cat.muaSam },
  { id: "t7", type: "expense", amount: 2500000, occurred_on: "2026-12-01", note: "Tiền nhà", category: cat.nhaO },
  { id: "t8", type: "income", amount: 8000000, occurred_on: "2026-12-01", note: "Lương tháng 11", category: cat.luong },
];
