// Trang VÍ ("/wallets"): số dư từng ví (tiền mặt, ngân hàng, ví điện tử...), tổng tài sản,
// và lịch sử chuyển tiền giữa các ví trong tháng.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { deleteTransfer, deleteWallet } from "@/app/(app)/actions";
import { DeleteButton } from "@/components/delete-button";
import { MonthNav } from "@/components/month-nav";
import { TransferDialog } from "@/components/transfer-dialog";
import { WalletDialog } from "@/components/wallet-dialog";
import { getTransfers, getWallets } from "@/lib/data";
import { Money } from "@/components/money";
import { formatShortDate, formatVND } from "@/lib/format";
import { parseMonth } from "@/lib/month";

export default function WalletsPage({ searchParams }: PageProps<"/wallets">) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link href="/" aria-label="Về trang tổng quan" className="flex size-9 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <h1 className="text-lg font-semibold">Ví của tôi</h1>
        </div>
        <WalletDialog />
      </div>

      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-zinc-200" aria-busy="true" />}>
        <WalletList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function WalletList({ searchParams }: Pick<PageProps<"/wallets">, "searchParams">) {
  const { month } = await searchParams;
  const range = parseMonth(month);
  const [wallets, transfers] = await Promise.all([getWallets(), getTransfers(range)]);
  const total = wallets.reduce((sum, w) => sum + w.balance, 0);

  // Trạng thái TRỐNG: giải thích ví dùng để làm gì
  if (wallets.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
        <p className="text-4xl">👛</p>
        <p className="mt-3 font-semibold">Chưa có ví nào</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-500">
          Tạo một ví cho mỗi nơi bạn giữ tiền: 💵 Tiền mặt, 🏦 tài khoản ngân hàng, 📱 MoMo, 💳 thẻ tín dụng... rồi nhập
          số dư hiện tại. Từ đó mỗi khoản thu chi sẽ tự cộng trừ vào đúng ví.
        </p>
      </div>
    );
  }

  return (
    <>
      <section className="rounded-2xl bg-brand-600 p-5 text-white">
        <p className="text-sm text-brand-100">Tổng số dư</p>
        <p className="mt-1 text-3xl font-bold tracking-tight">
          <Money amount={total} />
        </p>
        <p className="mt-1 text-sm text-brand-100">{wallets.length} ví</p>
      </section>

      <section className="card px-3 sm:px-4">
        <ul className="divide-y divide-zinc-100">
          {wallets.map((w) => (
            <li key={w.id} className="flex items-center gap-3 py-3">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-lg"
                style={{ backgroundColor: `${w.color}22` }}
              >
                {w.icon}
              </span>
              {/* Bấm tên ví → xem các giao dịch của ví đó */}
              <Link href={`/transactions?wallet=${w.id}`} className="min-w-0 flex-1 hover:underline">
                <p className="truncate font-medium">{w.name}</p>
                <p className="text-sm text-zinc-500">Xem giao dịch →</p>
              </Link>
              <p className={`shrink-0 font-semibold ${w.balance < 0 ? "text-rose-600" : "text-zinc-900"}`}>
                <Money amount={w.balance} />
              </p>
              <div className="flex shrink-0">
                <WalletDialog wallet={w} />
                <DeleteButton
                  action={deleteWallet.bind(null, w.id)}
                  confirmText={`Xoá ví "${w.name}"? Chỉ xoá được ví chưa có giao dịch.`}
                  label={`Xoá ví ${w.name}`}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Lịch sử chuyển tiền theo tháng */}
      <section className="space-y-3 card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Chuyển tiền</h2>
          <TransferDialog wallets={wallets} />
        </div>
        <MonthNav range={range} path="/wallets" />
        {wallets.length < 2 ? (
          <p className="py-2 text-sm text-zinc-500">Cần ít nhất 2 ví để chuyển tiền giữa chúng.</p>
        ) : transfers.length === 0 ? (
          <p className="py-2 text-sm text-zinc-500">Tháng này chưa chuyển tiền giữa các ví.</p>
        ) : (
          <ul className="divide-y divide-zinc-100">
            {transfers.map((t) => (
              <li key={t.id} className="flex items-center gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {t.from_wallet.icon} {t.from_wallet.name} → {t.to_wallet.icon} {t.to_wallet.name}
                  </p>
                  <p className="truncate text-sm text-zinc-500">
                    {formatShortDate(t.occurred_on)}
                    {t.note && ` · ${t.note}`}
                  </p>
                </div>
                <p className="shrink-0 font-semibold">
                  <Money amount={t.amount} />
                </p>
                <DeleteButton
                  action={deleteTransfer.bind(null, t.id)}
                  confirmText={`Xoá lần chuyển ${formatVND(t.amount)}? Số dư 2 ví sẽ được tính lại.`}
                  label="Xoá lần chuyển tiền"
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
