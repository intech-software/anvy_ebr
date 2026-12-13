"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { toast } from "sonner";
import type { Item } from "@/lib/items";
import { saveItem } from "./actions";

const inputClass =
  "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const cancelClass =
  "rounded-md border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50 disabled:opacity-60";
const unitOptions = ["Hộp", "Lọ", "Viên", "Gói", "Ống"];
const cartonSizes = [
  "535 x 340 x 160 mm",
  "457 x 325 x 309 mm",
  "555 x 258 x 235 mm",
  "460 x 290 x 138 mm",
  "488 x 240 x 255 mm",
  "600 x 435 x 300 mm",
];

type ItemFormProps =
  | { item: Item; listPage: number; onCancel: () => void; onCreated?: never }
  | { item?: never; listPage?: never; onCancel: () => void; onCreated: () => void };

export function ItemForm({ item, listPage, onCancel, onCreated }: ItemFormProps) {
  const formId = useId();
  const router = useRouter();
  const keyword = useSearchParams().get("q");
  const initialName = item?.item_name.replace(/\r\n?|\n/g, " ") ?? "";
  const [, submit, pending] = useActionState(async (_previous: null, data: FormData) => {
    const originalName = data.get("item_name") === initialName ? item?.item_name : undefined;
    const result = await saveItem(item?.id ?? null, data, listPage, originalName, keyword);
    if (typeof result === "string") toast.error(result);
    else {
      toast.success(item ? "Đã cập nhật hàng hoá." : "Đã thêm hàng hoá.");
      if (result.href) router.push(result.href);
      else onCreated?.();
    }
    return null;
  }, null);
  const [code, setCode] = useState(item?.item_code ?? "");
  const [name, setName] = useState(initialName);
  const [itemType, setItemType] = useState<string>(item?.item_type ?? "");
  const savedUnit = item?.unit ?? "";
  const [unit, setUnit] = useState(savedUnit);
  const [packagingSpec, setPackagingSpec] = useState(item?.packaging_spec ?? "");
  const savedCartonSize = item?.carton_size ?? "";
  const normalizedCartonSize = savedCartonSize.trim().replace(/\s+/g, " ");
  const standardCartonSize = cartonSizes.find((size) => size === normalizedCartonSize);
  const [cartonSize, setCartonSize] = useState(standardCartonSize ?? savedCartonSize);
  const [shelfLife, setShelfLife] = useState(item?.shelf_life_months?.toString() ?? "");

  return (
    <form action={submit} className="space-y-4">
      <div>
        <label htmlFor={`${formId}-type`} className="mb-1 block text-sm font-medium">Loại hàng hoá</label>
        <select
          id={`${formId}-type`}
          className={`${inputClass} bg-white`}
          name="item_type"
          value={itemType}
          onChange={(event) => setItemType(event.target.value)}
        >
          <option value="">Chưa phân loại</option>
          <option value="BTP">BTP (Bán thành phẩm)</option>
          <option value="TP">TP (Thành phẩm)</option>
        </select>
      </div>
      <div>
        <label htmlFor={`${formId}-code`} className="mb-1 block text-sm font-medium">Mã hàng</label>
        <input
          id={`${formId}-code`}
          className={inputClass}
          name="item_code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          autoComplete="off"
          maxLength={191}
          required
        />
      </div>
      <div>
        <label htmlFor={`${formId}-name`} className="mb-1 block text-sm font-medium">Tên hàng</label>
        <input
          id={`${formId}-name`}
          type="text"
          className={inputClass}
          name="item_name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={1000}
          required
        />
      </div>
      <div>
        <label htmlFor={`${formId}-unit`} className="mb-1 block text-sm font-medium">Đơn vị tính</label>
        <select
          id={`${formId}-unit`}
          className={`${inputClass} bg-white`}
          name="unit"
          value={unit}
          onChange={(event) => setUnit(event.target.value)}
        >
          <option value="">Chọn đơn vị tính</option>
          {unitOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          {savedUnit && !unitOptions.includes(savedUnit) && (
            <option value={savedUnit}>{savedUnit}</option>
          )}
        </select>
      </div>
      <div>
        <label htmlFor={`${formId}-packaging`} className="mb-1 block text-sm font-medium">Quy cách đóng gói</label>
        <input
          id={`${formId}-packaging`}
          className={inputClass}
          name="packaging_spec"
          value={packagingSpec}
          onChange={(event) => setPackagingSpec(event.target.value)}
          maxLength={191}
        />
      </div>
      <div>
        <label htmlFor={`${formId}-carton`} className="mb-1 block text-sm font-medium">Cỡ thùng carton</label>
        <select
          id={`${formId}-carton`}
          className={`${inputClass} bg-white`}
          name="carton_size"
          value={cartonSize}
          onChange={(event) => setCartonSize(event.target.value)}
        >
          <option value="">Chọn cỡ thùng carton</option>
          {cartonSizes.map((size) => <option key={size} value={size}>{size}</option>)}
          {savedCartonSize && !standardCartonSize && (
            <option value={savedCartonSize}>{savedCartonSize}</option>
          )}
        </select>
      </div>
      <div>
        <label htmlFor={`${formId}-shelf-life`} className="mb-1 block text-sm font-medium">Hạn dùng (tháng)</label>
        <input
          id={`${formId}-shelf-life`}
          name="shelf_life_months"
          type="number"
          min={1}
          max={2_147_483_647}
          step={1}
          value={shelfLife}
          onChange={(event) => setShelfLife(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={pending} onClick={onCancel} className={cancelClass}>
          Hủy
        </button>
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-gray-950 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-60"
        >
          {pending ? "Đang lưu…" : item ? "Lưu hàng hoá" : "Lưu"}
        </button>
      </div>
    </form>
  );
}
