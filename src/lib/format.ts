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

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

// "2026-12-03" → "Thứ 4, 03/12"
// Date.UTC + getUTCDay: tính thứ theo giờ quốc tế ở cả 2 bước, nên không bị lệch ngày do múi giờ.
export function formatDayHeading(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${weekday}, ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
}

// Số gọn cho trục biểu đồ: 1500000 → "1,5tr", 250000 → "250k"
export function formatCompactVND(amount: number) {
  if (amount >= 1_000_000_000) return `${trimNumber(amount / 1_000_000_000)}tỷ`;
  if (amount >= 1_000_000) return `${trimNumber(amount / 1_000_000)}tr`;
  if (amount >= 1_000) return `${trimNumber(amount / 1_000)}k`;
  return String(amount);
}

// 1.5 → "1,5"; 2 → "2" (tối đa 1 chữ số thập phân, dùng dấu phẩy kiểu Việt Nam)
function trimNumber(n: number) {
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(n);
}
