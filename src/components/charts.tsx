"use client";
// BIỂU ĐỒ bằng thư viện Recharts.
//
// Vì sao "use client"? Recharts cần đo kích thước khung trên màn hình và vẽ lại khi rê chuột
// (hiện tooltip) → phải chạy ở trình duyệt.
// Dữ liệu đã được tính sẵn ở server (src/lib/stats.ts), component này chỉ việc VẼ.
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactVND, formatVND } from "@/lib/format";
import type { CategorySlice, DayFlow } from "@/lib/stats";

// ---------------------------------------------------------------------
// Ngày 15: Biểu đồ TRÒN — chi theo danh mục
// ---------------------------------------------------------------------
export function CategoryPieChart({ data }: { data: CategorySlice[] }) {
  return (
    // Điện thoại: biểu đồ trên, chú thích dưới. Màn hình rộng: nằm cạnh nhau.
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-48 w-48 shrink-0">
        {/* ResponsiveContainer: biểu đồ tự co giãn theo khung bên ngoài */}
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {/* innerRadius > 0 → biểu đồ "bánh donut" có lỗ ở giữa, dễ nhìn hơn bánh đặc */}
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="100%" paddingAngle={1}>
              {/* Cell: tô mỗi miếng bằng đúng màu của danh mục */}
              {data.map((slice) => (
                <Cell key={slice.name} fill={slice.color} stroke="white" />
              ))}
            </Pie>
            <Tooltip formatter={(value) => formatVND(Number(value))} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Chú thích tự làm: rõ ràng hơn chú thích mặc định, hiện cả số tiền và phần trăm */}
      <ul className="w-full space-y-2 text-sm">
        {data.map((slice) => (
          <li key={slice.name} className="flex items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="min-w-0 flex-1 truncate">
              {slice.icon} {slice.name}
            </span>
            <span className="shrink-0 text-zinc-500">{slice.percent.toFixed(0)}%</span>
            <span className="w-28 shrink-0 text-right font-medium">{formatVND(slice.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------------
// Biểu đồ cột ĐÔI — thu (xanh) và chi (đỏ) từng ngày trong tháng
// ---------------------------------------------------------------------
const FLOW_LABELS: Record<string, string> = { income: "Thu", expense: "Chi" };

export function FlowBarChart({ data }: { data: DayFlow[] }) {
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barGap={1}>
          <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} interval="preserveStartEnd" />
          <YAxis tickFormatter={formatCompactVND} tickLine={false} axisLine={false} fontSize={12} width={44} />
          <Tooltip
            cursor={{ fill: "#f4f4f5" }}
            labelFormatter={(day) => `Ngày ${day}`}
            formatter={(value, name) => [formatVND(Number(value)), FLOW_LABELS[String(name)]]}
          />
          <Legend formatter={(name) => FLOW_LABELS[String(name)]} iconType="circle" iconSize={8} />
          <Bar dataKey="income" fill="#16a34a" radius={[3, 3, 0, 0]} maxBarSize={12} />
          <Bar dataKey="expense" fill="#ef4444" radius={[3, 3, 0, 0]} maxBarSize={12} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------
// Biểu đồ VÙNG — số dư cuối mỗi ngày (tiền đang có tăng hay giảm dần trong tháng)
// ---------------------------------------------------------------------
export function BalanceAreaChart({ data }: { data: { day: number; balance: number }[] }) {
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          {/* Tô màu nhạt dần từ trên xuống: <defs> định nghĩa "dải màu" rồi dùng lại bằng url(#...) */}
          <defs>
            <linearGradient id="balanceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} interval="preserveStartEnd" />
          <YAxis
            tickFormatter={formatCompactVND}
            tickLine={false}
            axisLine={false}
            fontSize={12}
            width={44}
            domain={["auto", "auto"]}
          />
          <Tooltip labelFormatter={(day) => `Cuối ngày ${day}`} formatter={(value) => [formatVND(Number(value)), "Số dư"]} />
          <Area type="monotone" dataKey="balance" stroke="#2563eb" strokeWidth={2} fill="url(#balanceFill)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
