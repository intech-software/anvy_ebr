"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Copy, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MixingTemplateSources } from "@/lib/mixing-activity-templates";
import { uuid } from "@/lib/uuid";
import { copyMixingActivityTemplate, searchMixingTemplateSources } from "./actions";

const outline = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";

export function CopyMixingActivityTemplateDialog({ itemId, itemCode }: { itemId: number; itemCode: string }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!pending) setOpen(next); }}>
      <Dialog.Trigger asChild>
        <Button type="button" className={`h-8 gap-1.5 px-2.5 text-xs has-[>svg]:px-2.5 ${outline}`}><Copy aria-hidden="true" className="size-3.5" /> Copy từ</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
          onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
          onInteractOutside={(event) => { if (pending) event.preventDefault(); }}>
          <Dialog.Title className="pr-8 text-lg font-semibold">Copy từ biểu mẫu pha chế</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-gray-600">Chọn biểu mẫu nguồn để sao chép sang mã hàng {itemCode}.</Dialog.Description>
          <Dialog.Close asChild>
            <Button type="button" aria-label="Đóng hộp thoại" disabled={pending} className={`absolute top-3 right-3 size-8 p-0 has-[>svg]:px-0 ${outline}`}><X aria-hidden="true" className="size-4" /></Button>
          </Dialog.Close>
          <CopyTemplateForm pending={pending} onSubmit={(sourceId, submissionId, onError) => {
            startTransition(async () => {
              try {
                const error = await copyMixingActivityTemplate(itemId, sourceId, submissionId);
                if (error) onError(error);
                else setOpen(false);
              } catch {
                onError("Không thể sao chép biểu mẫu pha chế. Vui lòng thử lại.");
              }
            });
          }} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CopyTemplateForm({ pending, onSubmit }: {
  pending: boolean;
  onSubmit: (sourceId: number, submissionId: string, onError: (message: string) => void) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [page, setPage] = useState(1);
  const [choice, setChoice] = useState<number>();
  const [error, setError] = useState("");
  const [results, setResults] = useState<{ keyword: string; page: number; data: MixingTemplateSources | null }>();
  const submission = useRef<string | null>(null);
  const query = keyword.trim();
  const shown = results?.keyword === query && results.page === page ? results : undefined;

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      const data = await searchMixingTemplateSources(query, page).catch(() => null);
      if (active) setResults({ keyword: query, page, data });
    }, query ? 200 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [query, page]);

  function select(id: number | undefined) {
    submission.current = null;
    setError("");
    setChoice(id);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!choice || pending) return;
    submission.current ??= uuid();
    setError("");
    onSubmit(choice, submission.current, setError);
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3">
      <Input aria-label="Tìm biểu mẫu nguồn" placeholder="Tìm theo mã hàng, tên hàng, phiên bản hoặc mô tả" value={keyword} maxLength={191}
        disabled={pending} onChange={(event) => { setKeyword(event.target.value); setPage(1); select(undefined); }} />
      <fieldset disabled={pending} className="max-h-64 overflow-y-auto rounded-md border border-gray-200">
        <legend className="sr-only">Biểu mẫu nguồn</legend>
        {!shown ? <p role="status" className="p-3 text-sm text-gray-600">Đang tải biểu mẫu…</p>
          : !shown.data ? <p role="alert" className="p-3 text-sm text-red-700">Không thể tải biểu mẫu nguồn.</p>
          : !shown.data.templates.length ? <p className="p-3 text-sm text-gray-600">Không tìm thấy biểu mẫu.</p>
          : shown.data.templates.map((entry) => (
            <label key={entry.id} className="flex cursor-pointer items-start gap-2 border-b border-gray-100 p-2 last:border-b-0 hover:bg-gray-50 has-checked:bg-blue-50">
              <input type="radio" name="source" value={entry.id} checked={choice === entry.id} onChange={() => select(entry.id)} className="mt-1" />
              <span className="min-w-0 text-sm">
                <span className="block font-medium wrap-anywhere">{entry.item.item_code} · {entry.item.item_type === "UNCLASSIFIED" ? "Chưa phân loại" : entry.item.item_type} · {entry.item.item_name}</span>
                <span className="block wrap-anywhere text-gray-600">Phiên bản {entry.version} · {entry.batch_size} {entry.unit_of_measure} · {entry.description}</span>
              </span>
            </label>
          ))}
      </fieldset>
      {(page > 1 || shown?.data?.hasMore) && (
        <div className="flex items-center justify-between gap-2">
          <Button type="button" disabled={pending || page === 1} className={`h-8 ${outline}`} onClick={() => { select(undefined); setPage(page - 1); }}>Trang trước</Button>
          <span className="text-sm text-gray-600">Trang {page}</span>
          <Button type="button" disabled={pending || !shown?.data?.hasMore} className={`h-8 ${outline}`} onClick={() => { select(undefined); setPage(page + 1); }}>Trang sau</Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2">
        <Dialog.Close asChild><Button type="button" disabled={pending} className={outline}>Hủy</Button></Dialog.Close>
        <Button type="submit" disabled={pending || !choice}><Copy aria-hidden="true" className="size-4" /> {pending ? "Đang copy…" : "Copy"}</Button>
      </div>
    </form>
  );
}
