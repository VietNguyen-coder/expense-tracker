// Trang DANH MỤC ("/categories") — xem wireframe số 5 trong docs/THIET-KE.md.
// - Danh mục mặc định (user_id = NULL): chỉ xem, không sửa/xoá được (RLS trong database chặn).
// - Danh mục của tôi: thêm / sửa / xoá.
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { deleteCategory } from "@/app/(app)/actions";
import { CategoryDialog } from "@/components/category-dialog";
import { DeleteButton } from "@/components/delete-button";
import { getCategories } from "@/lib/data";
import type { Category } from "@/lib/types";

export default function CategoriesPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link href="/" aria-label="Về trang tổng quan" className="flex size-9 items-center justify-center rounded-full text-zinc-600 hover:bg-zinc-100">
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <h1 className="text-lg font-semibold">Danh mục</h1>
        </div>
        <CategoryDialog />
      </div>

      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-zinc-200" aria-busy="true" />}>
        <CategoryList />
      </Suspense>
    </div>
  );
}

async function CategoryList() {
  const categories = await getCategories();
  const defaults = categories.filter((c) => c.user_id === null);
  const mine = categories.filter((c) => c.user_id !== null);

  return (
    <>
      <section className="card p-4">
        <h2 className="font-semibold">Của tôi</h2>
        {mine.length === 0 ? (
          <p className="py-4 text-sm text-zinc-500">
            Chưa có danh mục riêng. Bấm <span className="font-semibold">+ Thêm</span> để tạo, VD: ☕ Cà phê, ⛽ Xăng xe.
          </p>
        ) : (
          <ul className="mt-1 divide-y divide-zinc-100">
            {mine.map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2">
                <CategoryBadge category={c} />
                <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
                <TypeTag type={c.type} />
                <div className="flex shrink-0">
                  <CategoryDialog category={c} />
                  <DeleteButton
                    action={deleteCategory.bind(null, c.id)}
                    confirmText={`Xoá danh mục "${c.name}"?`}
                    label={`Xoá danh mục ${c.name}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card p-4">
        <h2 className="font-semibold">Mặc định</h2>
        <p className="text-sm text-zinc-500">Có sẵn cho mọi người, không sửa được.</p>
        {(["expense", "income"] as const).map((type) => (
          <div key={type} className="mt-3">
            <h3 className="mb-2 text-sm font-medium text-zinc-600">{type === "expense" ? "Chi" : "Thu"}</h3>
            <ul className="flex flex-wrap gap-2">
              {defaults
                .filter((c) => c.type === type)
                .map((c) => (
                  <li key={c.id} className="flex items-center gap-1.5 rounded-full bg-zinc-100 py-1 pr-3 pl-1 text-sm">
                    <CategoryBadge category={c} small />
                    {c.name}
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}

function CategoryBadge({ category, small = false }: { category: Category; small?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full ${small ? "size-7 text-sm" : "size-10 text-lg"}`}
      style={{ backgroundColor: `${category.color}22` }}
    >
      {category.icon}
    </span>
  );
}

function TypeTag({ type }: { type: Category["type"] }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
        type === "expense" ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {type === "expense" ? "Chi" : "Thu"}
    </span>
  );
}
