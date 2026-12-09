// Xử lý THÁNG đang xem. Tháng lưu trên đường dẫn dạng ?month=2026-12
// (giống bộ lọc ?type=... : tải lại trang hay gửi link vẫn giữ đúng tháng).

export type MonthRange = {
  key: string; // "2026-12"  — dùng trên URL
  label: string; // "Tháng 12/2026" — dùng để hiển thị
  from: string; // "2026-12-01" — ngày đầu tháng
  to: string; // "2027-01-01" — ngày đầu tháng SAU (không tính)
  prev: string; // "2026-11"
  next: string; // "2027-01"
  days: number; // số ngày trong tháng (28–31)
};

const pad = (n: number) => String(n).padStart(2, "0");

// Ngày hôm nay theo GIỜ VIỆT NAM, dạng "YYYY-MM-DD".
// Vì sao không dùng new Date() thẳng? Server của Vercel chạy giờ quốc tế (UTC), chậm hơn Việt Nam 7 tiếng:
// 6 giờ sáng ngày 1/1 ở Việt Nam thì server vẫn đang là 31/12 → tháng mặc định bị sai.
// "en-CA" là định dạng có sẵn cho ra đúng kiểu "2026-12-05".
export function todayInVietnam() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

// Từ năm + tháng (1–12) tính ra mọi thứ cần dùng. Tháng 13 tự thành tháng 1 năm sau nhờ hàm % và chia.
function build(year: number, month: number): MonthRange {
  const index = year * 12 + (month - 1); // đếm tháng từ năm 0 → cộng trừ tháng cho dễ
  const toKey = (i: number) => `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`;
  // Date.UTC(năm, tháng, 0) = ngày cuối của tháng trước nó → getUTCDate() là số ngày trong tháng
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    key: toKey(index),
    label: `Tháng ${month}/${year}`,
    from: `${toKey(index)}-01`,
    to: `${toKey(index + 1)}-01`,
    prev: toKey(index - 1),
    next: toKey(index + 1),
    days,
  };
}

// Đọc ?month=... từ URL. Sai định dạng hoặc không có → tháng hiện tại.
export function parseMonth(value: string | string[] | undefined): MonthRange {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})$/.exec(value) : null;
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12) return build(year, month);
  }
  const [year, month] = todayInVietnam().split("-").map(Number);
  return build(year, month);
}

// Tháng đang xem có phải tháng hiện tại không (để ẩn nút "về tháng này")
export function isCurrentMonth(range: MonthRange) {
  return todayInVietnam().startsWith(range.key);
}

// ---------------------------------------------------------------------
// NGÀY đang xem ở thẻ "Hôm nay" của trang Tổng quan. Lưu trên URL dạng ?day=2026-12-09
// (bấm ◀ để ghi bù cho hôm qua, tải lại trang vẫn giữ đúng ngày).
// ---------------------------------------------------------------------

// Cộng/trừ n ngày: shiftDay("2026-12-31", 1) → "2027-01-01". Tính bằng UTC để không lệch múi giờ.
export function shiftDay(isoDate: string, n: number) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + n));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

// Đọc ?day=... từ URL. Sai định dạng / không có / ngày trong tương lai → hôm nay.
export function parseDay(value: string | string[] | undefined) {
  const today = todayInVietnam();
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return today;
  // shiftDay(x, 0) chuẩn hoá ngày: "2026-02-31" → "2026-03-03" ≠ chuỗi gốc → ngày không có thật
  if (shiftDay(value, 0) !== value || value > today) return today;
  return value;
}
