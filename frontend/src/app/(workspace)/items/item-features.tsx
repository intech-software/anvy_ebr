"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Feature } from "@/lib/item-features";
import { findFeatureSources, saveFeatures } from "./actions";

type Source = { id: number; item_code: string; item_name: string };
const codePrefix = (code: string) => code.trim().toUpperCase().match(/^[A-Z]+/)?.[0] ?? "";

export function ItemFeatures({ itemId, code, initial }: { itemId: number; code: string; initial: Feature[] }) {
  const [rows, setRows] = useState(initial);
  const prefix = codePrefix(code);
  const [pending, setPending] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<Source>();
  const [results, setResults] = useState<Awaited<ReturnType<typeof findFeatureSources>>>();
  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      const data = await findFeatureSources(query, page, prefix).catch(() => null);
      if (active) setResults(data);
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [open, query, page, prefix]);

  async function save(input: Parameters<typeof saveFeatures>[1]) {
    if (pending) return;
    setPending(true);
    const data = await saveFeatures(itemId, input).catch(() => null);
    setPending(false);
    if (!data) return toast.error("Không thể lưu cấu hình. Vui lòng thử lại.");
    setRows(data);
    setOpen(false);
    toast.success("Đã lưu cấu hình tính năng.");
  }

  function actionTable() {
    const features = rows.filter(f => f.kind === "action");
    return <div className="overflow-x-auto rounded-md border border-gray-200">
      <table className="w-full min-w-[32rem] text-left text-sm">
        <thead className="bg-gray-100 text-gray-700"><tr>
          <th className="p-2">Tính năng</th><th>Loại</th><th className="w-20 text-center">Trạng thái</th>
          <th className="w-24 text-center">Bắt buộc có dữ liệu</th><th className="w-20 text-center">Thứ tự</th>
        </tr></thead>
        <tbody>{features.map(({ key, label, enabled, required, order, section }) => {
          return <tr key={key} className="border-t border-gray-200 bg-white">
            <th scope="row" className="p-2 font-medium">{label}</th>
            <td>Nút</td>
            <td className="text-center"><input type="checkbox" role="switch" className="size-4 accent-blue-600" checked={enabled}
              disabled={pending} aria-label={`Bật tắt ${label}`}
              onChange={() => save({ key, enabled: !enabled, required: false, order })} /></td>
            <td className="text-center">{section && <input type="checkbox" className="size-4 accent-blue-600"
              checked={required} disabled={pending || !enabled} aria-label={`Bắt buộc có dữ liệu cho ${label}`}
              onChange={() => save({ key, enabled, required: !required, order })} />}</td>
            <td className="p-1"><Input key={order} type="number" min={0} max={2147483647} required defaultValue={order}
              disabled={pending || !enabled} className="h-8 px-1 text-right" aria-label={`Thứ tự ${label}`}
              onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
              onBlur={e => {
                const next = e.currentTarget.valueAsNumber;
                const valid = e.currentTarget.validity.valid;
                e.currentTarget.value = String(order);
                if (!valid) toast.error("Thứ tự phải là số nguyên từ 0 đến 2147483647.");
                else if (next !== order) void save({ key, enabled, required, order: next });
              }} /></td>
          </tr>;
        })}</tbody>
      </table>
    </div>;
  }

  const sources = results?.items.filter(item => item.id !== itemId && (!prefix || codePrefix(item.item_code) === prefix));
  return <div className="mx-auto my-4 grid w-full max-w-4xl min-w-0 gap-4">
    <section className="min-w-0 space-y-3 rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Tính năng của mã hàng</h2>
        <Dialog.Root open={open} onOpenChange={value => {
          if (pending) return;
          setOpen(value); setSource(undefined); setQuery(""); setPage(1); setResults(undefined);
        }}>
          <Dialog.Trigger asChild><Button disabled={pending}><Copy />Sao chép từ mã hàng</Button></Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 grid max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-1/2 gap-3 overflow-auto rounded-lg bg-white p-5 text-sm shadow-lg">
              <Dialog.Title className="text-lg font-semibold">Sao chép tính năng từ mã hàng khác</Dialog.Title>
              <Dialog.Description>Trạng thái, yêu cầu bắt buộc và thứ tự của mã nguồn sẽ thay thế cấu hình của {code}.</Dialog.Description>
              <Input aria-label="Mã hàng nguồn" placeholder={prefix ? `Tìm mã ${prefix} hoặc tên hàng hóa` : "Tìm theo mã hoặc tên hàng hóa"} value={query} disabled={pending}
                onChange={e => { setQuery(e.target.value); setPage(1); setSource(undefined); setResults(undefined); }} />
              <div className="max-h-56 overflow-auto rounded border border-gray-200 p-2">
                {sources?.length ? sources.map(item => <label key={item.id} className="flex cursor-pointer gap-2 p-2 hover:bg-blue-50">
                  <input type="radio" name="source" disabled={pending} checked={source?.id === item.id} onChange={() => setSource(item)} />
                  {item.item_code} · {item.item_name}
                </label>) : results === undefined ? "Đang tải…" : results === null ? "Không thể tải danh sách mã hàng." : "Không tìm thấy mã hàng khác."}
              </div>
              <div className="flex items-center justify-between">
                <button disabled={pending || page === 1} className="disabled:opacity-40" onClick={() => { setPage(page-1); setSource(undefined); setResults(undefined); }}>Trang trước</button>
                {page}
                <button disabled={pending || !results?.hasMore} className="disabled:opacity-40" onClick={() => { setPage(page+1); setSource(undefined); setResults(undefined); }}>Trang sau</button>
              </div>
              <div className="flex justify-end gap-3">
                <Dialog.Close disabled={pending}>Hủy</Dialog.Close>
                <Button disabled={pending || !source} onClick={() => source && save({ sourceId: source.id })}>Sao chép và ghi đè</Button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </header>
      {actionTable()}
    </section>
  </div>;
}
