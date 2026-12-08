"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import useSWRInfinite from "swr/infinite";
import type { OrderProduct, OrderProductPage } from "@/lib/production-orders";
import { searchOrderProducts } from "./actions";

const iconButton = "absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-md text-slate-500 hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-500";

export function productLabel(product: OrderProduct) {
  return `${product.item_name} (${product.item_code}${product.item_type ? ` · ${product.item_type}` : ""})`;
}

export function ProductCombobox({
  id, selected, initialProducts, disabled, formRef, onSelect,
}: {
  id: string;
  selected?: OrderProduct;
  initialProducts: OrderProductPage | null;
  disabled: boolean;
  formRef: RefObject<HTMLFormElement | null>;
  onSelect: (product: OrderProduct | null) => void;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [keyword, setKeyword] = useState("");
  const trimmedQuery = query.trim();

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(trimmedQuery), 200);
    return () => clearTimeout(timer);
  }, [trimmedQuery]);

  const { data, error, isValidating, size, setSize } = useSWRInfinite(
    (index: number, previous: OrderProductPage | null) => {
      if (!open || keyword !== trimmedQuery || (previous && !previous.hasMore)) return null;
      return ["production-order-products", keyword, index + 1] as const;
    },
    async ([, query, page]) => {
      const result = await searchOrderProducts(query, page);
      if (!result) throw new Error("Không thể tải danh sách hàng.");
      return result;
    },
    {
      fallbackData: keyword === "" && initialProducts ? [initialProducts] : undefined,
      revalidateFirstPage: false,
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );
  const items = keyword === trimmedQuery ? data?.flatMap((page) => page.items) ?? [] : [];
  const hasMore = data?.at(-1)?.hasMore;
  const loading = keyword !== trimmedQuery || isValidating;

  return (
    <Combobox.Root<OrderProduct>
      name="item_id"
      required
      autoHighlight
      filter={null}
      items={items}
      open={open}
      value={selected ?? null}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
      onInputValueChange={(value, { reason }) => {
        if (reason === "input-change" || reason === "input-clear") setQuery(value);
      }}
      onValueChange={onSelect}
      itemToStringLabel={productLabel}
      itemToStringValue={(product) => String(product.id)}
      isItemEqualToValue={(product, value) => product.id === value.id}
      disabled={disabled}
    >
      <div ref={anchor} className="relative">
        <Combobox.Input
          id={id}
          placeholder="Gõ tên hoặc mã hàng để chọn"
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (open && event.key === "Enter" && (loading || !items.length)) event.preventDefault();
          }}
          className="h-9 w-full rounded-md border border-gray-300 bg-white px-3 pr-9 text-sm shadow-xs outline-none placeholder:text-slate-500 focus:border-slate-400 focus:ring-[3px] focus:ring-slate-400/45"
        />
        {selected ? (
          <Combobox.Clear aria-label="Bỏ chọn sản phẩm" className={iconButton}>
            <X aria-hidden="true" size={15} />
          </Combobox.Clear>
        ) : (
          <Combobox.Trigger aria-label="Mở danh sách sản phẩm" className={iconButton}>
            <ChevronDown aria-hidden="true" size={15} />
          </Combobox.Trigger>
        )}
      </div>
      <Combobox.Portal container={formRef}>
        <Combobox.Positioner anchor={anchor} sideOffset={5} align="start" className="z-10">
          <Combobox.Popup className="w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-md border border-gray-200 bg-white text-gray-900 shadow-md">
            <Combobox.Empty className="px-3 py-2 text-sm text-slate-600 empty:hidden">
              {!loading && !error && "Không tìm thấy hàng phù hợp."}
            </Combobox.Empty>
            <Combobox.List
              className="max-h-[min(22rem,var(--available-height))] overflow-y-auto p-1 empty:p-0"
              onScroll={(event) => {
                const list = event.currentTarget;
                if (hasMore && !loading && !error && list.scrollHeight - list.scrollTop - list.clientHeight < 64) {
                  void setSize(size + 1);
                }
              }}
            >
              {(product: OrderProduct) => (
                <Combobox.Item
                  key={product.id}
                  value={product}
                  className="relative cursor-default select-none rounded-sm py-1.5 pr-8 pl-2 text-sm leading-5 wrap-anywhere data-highlighted:bg-slate-100"
                >
                  {productLabel(product)}
                  <Combobox.ItemIndicator className="absolute inset-y-0 right-2 flex items-center text-slate-700">
                    <Check aria-hidden="true" size={15} />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
            {loading && <p role="status" className="px-3 py-2 text-sm text-slate-600">Đang tải danh sách hàng…</p>}
            {!loading && error && <p role="alert" className="px-3 py-2 text-sm text-red-700">Không thể tải danh sách hàng.</p>}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
