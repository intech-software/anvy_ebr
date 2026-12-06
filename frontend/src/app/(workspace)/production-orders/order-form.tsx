"use client";

import { useActionState, useId, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { OrderProduct, OrderProductPage, ProductionOrder } from "@/lib/production-orders";
import { saveProductionOrder, searchOrderProducts } from "./actions";

const fieldClass = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const outlineButton = "rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";

export function OrderForm({
  order, listPage, initialProducts, onCancel,
}: {
  order?: ProductionOrder;
  listPage: number;
  initialProducts: OrderProductPage | null;
  onCancel: () => void;
}) {
  const formId = useId();
  const [error, submit, pending] = useActionState(
    (_previous: string, data: FormData) => saveProductionOrder(order?.id ?? null, listPage, data),
    "",
  );
  const [selected, setSelected] = useState(order?.item);
  const [batchNumber, setBatchNumber] = useState(order?.batch_number ?? "");
  const [batchSize, setBatchSize] = useState(order?.batch_size ?? "");
  const [unit, setUnit] = useState(order?.unit ?? "");
  const [query, setQuery] = useState("");
  const [searching, startSearch] = useTransition();
  const [search, setSearch] = useState({ query: "", page: 1, data: initialProducts, error: !initialProducts });
  const products = search.data?.items ?? [];
  const options = selected && !products.some(({ id }) => id === selected.id) ? [selected, ...products] : products;

  function findProducts(keyword: string, page: number) {
    if (pending || searching) return;
    startSearch(async () => {
      const data = await searchOrderProducts(keyword, page);
      setSearch((current) => data ? { query: keyword, page, data, error: false } : { ...current, error: true });
    });
  }

  return (
    <form action={submit} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor={`${formId}-product`} className="block text-sm font-medium">Mã sản phẩm</label>
          <div className="flex gap-2">
            <input
              type="search"
              aria-label="Tìm sản phẩm"
              placeholder="Tìm theo mã hoặc tên sản phẩm"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                findProducts(query, 1);
              }}
              maxLength={191}
              className={`${fieldClass} min-w-0`}
            />
            <button type="button" disabled={searching} onClick={() => findProducts(query, 1)} className={`${outlineButton} shrink-0`}>
              Tìm
            </button>
          </div>
          <select
            id={`${formId}-product`}
            name="item_id"
            value={selected?.id ?? ""}
            onChange={(event) => {
              const product = options.find(({ id }) => String(id) === event.target.value);
              setSelected(product);
              setUnit(product?.unit ?? "");
            }}
            required
            className={fieldClass}
          >
            <option value="">Chọn sản phẩm</option>
            {options.map((product: OrderProduct) => (
              <option key={product.id} value={product.id}>
                {product.item_code} · {product.item_type ?? "Chưa phân loại"} · {product.item_name}
              </option>
            ))}
          </select>
          {searching && <p role="status" className="text-sm text-gray-600">Đang tìm sản phẩm…</p>}
          {search.error && <p role="alert" className="text-sm text-red-700">Không thể tải sản phẩm. Vui lòng thử lại.</p>}
          {!searching && search.data && !products.length && <p className="text-sm text-gray-600">Không tìm thấy sản phẩm.</p>}
          {(search.page > 1 || search.data?.hasMore) && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <button type="button" disabled={searching || search.page === 1} onClick={() => findProducts(search.query, search.page - 1)} className={outlineButton}>Sản phẩm trước</button>
              <span className="text-gray-600">Trang {search.page}</span>
              <button type="button" disabled={searching || !search.data?.hasMore} onClick={() => findProducts(search.query, search.page + 1)} className={outlineButton}>Sản phẩm sau</button>
            </div>
          )}
        </div>
        <div>
          <label htmlFor={`${formId}-batch`} className="mb-1 block text-sm font-medium">Số lô</label>
          <input id={`${formId}-batch`} name="batch_number" value={batchNumber} onChange={(event) => setBatchNumber(event.target.value)} maxLength={191} required className={fieldClass} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${formId}-size`} className="mb-1 block text-sm font-medium">Cỡ lô</label>
            <input
              id={`${formId}-size`}
              name="batch_size"
              inputMode="decimal"
              pattern="[0-9]{1,15}([.,][0-9]{1,3})?"
              title="Nhập số lớn hơn 0, tối đa 3 chữ số thập phân."
              maxLength={19}
              value={batchSize}
              onChange={(event) => setBatchSize(event.target.value)}
              required
              className={fieldClass}
            />
          </div>
          <div>
            <label htmlFor={`${formId}-unit`} className="mb-1 block text-sm font-medium">Đơn vị tính</label>
            <input id={`${formId}-unit`} name="unit" value={unit} onChange={(event) => setUnit(event.target.value)} maxLength={191} required className={fieldClass} />
          </div>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" disabled={pending} onClick={onCancel} className={outlineButton}>Hủy</button>
        <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
      </div>
    </form>
  );
}
