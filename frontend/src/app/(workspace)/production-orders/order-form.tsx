"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useActionState, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { OrderProduct, OrderProductPage, ProductionOrder } from "@/lib/production-orders";
import { saveProductionOrder } from "./actions";
import { ProductCombobox, productLabel } from "./product-combobox";

const fieldClass = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const outlineButton = "rounded-md border border-gray-200 px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50";

function suggestExpiryDate(productionDate: string, months?: number | null) {
  if (!productionDate || !months) return "";
  const [year, month, day] = productionDate.split("-").map(Number);
  const targetMonth = month - 1 + months;
  const targetYear = year + Math.floor(targetMonth / 12);
  if (year < 1000 || targetYear > 9999) return "";

  const monthIndex = targetMonth % 12;
  const lastDay = new Date(Date.UTC(targetYear, monthIndex + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, monthIndex, Math.min(day, lastDay))).toISOString().slice(0, 10);
}

export function OrderForm({
  order, listPage, initialProducts, onCancel,
}: {
  order?: ProductionOrder;
  listPage: number;
  initialProducts: OrderProductPage | null;
  onCancel: () => void;
}) {
  const formId = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const keyword = useSearchParams().get("q");
  const [, submit, pending] = useActionState(async (_previous: null, data: FormData) => {
    const result = await saveProductionOrder(order?.id ?? null, listPage, data, keyword);
    if (typeof result === "string") toast.error(result);
    else {
      toast.success(order ? "Đã cập nhật lệnh sản xuất." : "Đã thêm lệnh sản xuất.");
      router.push(result.href);
    }
    return null;
  }, null);
  const [selected, setSelected] = useState<OrderProduct | undefined>(order?.item);
  const [orderCode, setOrderCode] = useState(order?.order_code ?? "");
  const [batchNumber, setBatchNumber] = useState(order?.batch_number ?? "");
  const [batchSize, setBatchSize] = useState(order?.batch_size ?? "");
  const [productionDate, setProductionDate] = useState(order?.production_date ?? "");
  const [expiryOverride, setExpiryOverride] = useState(order ? order.expiry_date ?? "" : undefined);
  const expiryDate = expiryOverride ?? suggestExpiryDate(productionDate, selected?.shelf_life_months);
  const [unitOverride, setUnitOverride] = useState(order?.unit || undefined);
  const unit = unitOverride ?? selected?.unit ?? "";

  return (
    <form ref={formRef} action={submit} className="space-y-4">
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-2">
          <label htmlFor={`${formId}-product`} className="block text-sm font-medium">Mã sản phẩm{!order && <span aria-hidden="true"> *</span>}</label>
          {order ? (
            <>
              <Input id={`${formId}-product`} value={productLabel(order.item)} readOnly className="bg-gray-50 text-gray-700" />
              <input type="hidden" name="item_id" value={order.item.id} />
            </>
          ) : (
            <ProductCombobox
              id={`${formId}-product`}
              selected={selected}
              initialProducts={initialProducts}
              disabled={pending}
              formRef={formRef}
              onSelect={(product) => {
                if (product?.id !== selected?.id) {
                  setUnitOverride(undefined);
                  setExpiryOverride(undefined);
                }
                setSelected(product ?? undefined);
              }}
            />
          )}
        </div>
        <div>
          <label htmlFor={`${formId}-order-code`} className="mb-1 block text-sm font-medium">Mã lệnh</label>
          <input id={`${formId}-order-code`} name="order_code" value={orderCode} onChange={(event) => setOrderCode(event.target.value)} maxLength={191} className={fieldClass} />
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
        <div>
          <label htmlFor={`${formId}-production-date`} className="mb-1 block text-sm font-medium">Ngày sản xuất</label>
          <input
            id={`${formId}-production-date`}
            name="production_date"
            type="date"
            min="1000-01-01"
            max="9999-12-31"
            value={productionDate}
            onChange={(event) => {
              setProductionDate(event.target.value);
              if (!order) setExpiryOverride(undefined);
            }}
            className={fieldClass}
          />
        </div>
        <div>
          <label htmlFor={`${formId}-expiry-date`} className="mb-1 block text-sm font-medium">Hạn sử dụng</label>
          <input id={`${formId}-expiry-date`} name="expiry_date" type="date" min={productionDate || "1000-01-01"} max="9999-12-31" value={expiryDate} onChange={(event) => setExpiryOverride(event.target.value)} className={fieldClass} />
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <button type="button" disabled={pending} onClick={onCancel} className={outlineButton}>Hủy</button>
        <Button type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
      </div>
    </form>
  );
}
