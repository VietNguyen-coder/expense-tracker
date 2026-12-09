// Hiển thị SỐ TIỀN kiểu app ngân hàng: con số rõ ràng, chữ "đ" nhỏ và nhạt hơn bên cạnh.
//   <Money amount={1250000} />            → 1.250.000 đ
//   <Money amount={45000} sign="-" />     → −45.000 đ
// Dùng ở những chỗ số tiền là "nhân vật chính" (số dư, tổng thu/chi). Chỗ chữ thường thì formatVND là đủ.
const formatter = new Intl.NumberFormat("vi-VN");

type Props = {
  amount: number;
  sign?: "+" | "-"; // dấu đặt trước số (thu "+", chi "−")
  className?: string;
};

export function Money({ amount, sign, className = "" }: Props) {
  // Số âm (VD ví thẻ tín dụng đang nợ): tự thêm dấu trừ
  const prefix = sign === "-" || amount < 0 ? "−" : sign === "+" ? "+" : "";
  return (
    <span className={`whitespace-nowrap tabular-nums ${className}`}>
      {prefix}
      {formatter.format(Math.abs(amount))}
      {/* 0.6em: luôn bằng 60% cỡ chữ của con số, dù số to hay nhỏ */}
      <span className="ml-0.5 text-[0.6em] font-medium opacity-60">đ</span>
    </span>
  );
}
