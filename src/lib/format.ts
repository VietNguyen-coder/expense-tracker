// Các hàm định dạng hiển thị. Tách riêng để mọi trang dùng chung một kiểu.

const vndFormatter = new Intl.NumberFormat("vi-VN");

// 8000000 → "8.000.000 đ"
export function formatVND(amount: number) {
  return `${vndFormatter.format(amount)} đ`;
}

// Có dấu +/- phía trước: thu là "+", chi là "-"
export function formatSignedVND(amount: number, type: "income" | "expense") {
  return `${type === "income" ? "+" : "-"}${formatVND(amount)}`;
}

// "2026-12-03" → "3/12"
// Tự tách chuỗi thay vì dùng new Date(): new Date("2026-12-03") hiểu là 0 giờ giờ quốc tế (UTC),
// ở múi giờ khác có thể bị lùi sang ngày hôm trước.
export function formatShortDate(isoDate: string) {
  const [, month, day] = isoDate.split("-");
  return `${Number(day)}/${Number(month)}`;
}
