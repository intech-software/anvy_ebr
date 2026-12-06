"use client";

import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { OrderProduct, OrderProductPage, ProductionOrder } from "@/lib/production-orders";
import { saveProductionOrder } from "./actions";
import { ProductCombobox } from "./product-combobox";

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
  const formRef = useRef<HTMLFormElement>(null);
  const [error, submit, pending] = useActionState(
    (_previous: string, data: FormData) => saveProductionOrder(order?.id ?? null, listPage, data),
    "",
  );
  const [selected, setSelected] = useState<OrderProduct | undefined>(order?.item);
  const [batchNumber, setBatchNumber] = useState(order?.batch_number ?? "");
  const [batchSize, setBatchSize] = useState(order?.batch_size ?? "");
  const [unitOverride, setUnitOverride] = useState(order?.unit || undefined);
  const unit = unitOverride ?? selected?.unit ?? "";

  return (
    <form ref={formRef} action={submit} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor={`${formId}-product`} className="block text-sm font-medium">Mã sản phẩm <span aria-hidden="true">*</span></label>
          <ProductCombobox
            id={`${formId}-product`}
            selected={selected}
            initialProducts={initialProducts}
            disabled={pending}
            formRef={formRef}
            onSelect={(product) => {
              if (product?.id !== selected?.id) setUnitOverride(undefined);
              setSelected(product ?? undefined);
            }}
          />
        </div>
        <div>
          <label htmlFor={`${formId}-batch`} className="mb-1 block text-sm font-medium">Số lô</label>
          <input id={`${formId}-batch`} name="batch_number" value={batchNumber} onChange={(event) => setBatchNumber(event.target.value)} maxLength={191} required className={fieldClass} />
        </div>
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
          <input id={`${formId}-unit`} name="unit" value={unit} onChange={(event) => setUnitOverride(event.target.value)} maxLength={191} required className={fieldClass} />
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
