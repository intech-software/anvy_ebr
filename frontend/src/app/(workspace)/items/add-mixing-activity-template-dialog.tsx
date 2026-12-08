"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Copy, EllipsisVertical, Plus, X } from "lucide-react";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { mixingActivityTemplateUnits, type MixingActivityTemplate } from "@/lib/mixing-activity-templates";
import { uuid } from "@/lib/uuid";
import { copyMixingActivityTemplate, createMixingActivityTemplate } from "./actions";

const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";

export function AddMixingActivityTemplateDialog({ itemId, itemCode, source }: { itemId: number; itemCode: string; source?: MixingActivityTemplate }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const submission = useRef<string | null>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const fieldId = useId();

  function changeOpen(next: boolean) {
    if (pending) return;
    setOpen(next);
    if (next) {
      setError("");
      submission.current = null;
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    submission.current ??= uuid();
    const submissionId = submission.current;
    data.set("submission_id", submissionId);
    setError("");
    startTransition(async () => {
      try {
        const result = source
          ? await copyMixingActivityTemplate(itemId, source.id, submissionId, data)
          : await createMixingActivityTemplate(itemId, data);
        if (result) setError(result);
        else setOpen(false);
      } catch {
        setError("Không thể lưu biểu mẫu pha chế. Vui lòng thử lại.");
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      {source ? (
        <Dropdown.Root modal={false}>
          <Dropdown.Trigger asChild>
            <Button ref={menuTrigger} type="button" aria-label={`Thao tác biểu mẫu phiên bản ${source.version}`}
              className="size-8 bg-transparent p-0 text-gray-700 hover:bg-gray-100 has-[>svg]:px-0">
              <EllipsisVertical aria-hidden="true" className="size-4" />
            </Button>
          </Dropdown.Trigger>
          <Dropdown.Portal>
            <Dropdown.Content align="end" sideOffset={5} className="z-30 rounded-md border border-gray-200 bg-white p-1 shadow-md"
              onCloseAutoFocus={(event) => { if (open) event.preventDefault(); }}>
              <Dropdown.Item onSelect={() => changeOpen(true)} className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-gray-100">
                <Copy aria-hidden="true" size={16} /> Nhân bản
              </Dropdown.Item>
            </Dropdown.Content>
          </Dropdown.Portal>
        </Dropdown.Root>
      ) : <Dialog.Trigger asChild>
        <Button type="button" className="h-8 gap-1.5 px-2.5 py-0 text-xs has-[>svg]:px-2.5">
          <Plus aria-hidden="true" className="size-3.5" /> Thêm
        </Button>
      </Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content
          className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
          onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
          onInteractOutside={(event) => { if (pending) event.preventDefault(); }}
          onCloseAutoFocus={(event) => { if (source) { event.preventDefault(); menuTrigger.current?.focus(); } }}
        >
          <Dialog.Title className="pr-8 text-lg font-semibold">{source ? "Nhân bản biểu mẫu theo dõi pha chế" : "Nhập biểu mẫu theo dõi pha chế"}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-gray-600">
            {source ? `Sao chép giai đoạn và bước từ biểu mẫu phiên bản ${source.version} của mã hàng ${itemCode}.` : `Thiết lập phiên bản và cỡ lô áp dụng cho mã hàng ${itemCode}.`}
          </Dialog.Description>
          <Dialog.Close asChild>
            <button type="button" aria-label="Đóng hộp thoại" disabled={pending} className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100">
              <X aria-hidden="true" size={16} />
            </button>
          </Dialog.Close>
          <form onSubmit={submit} onChange={() => { submission.current = null; }} className="mt-4">
            <fieldset disabled={pending} className="space-y-4">
              <label className="grid gap-1 text-sm font-medium" htmlFor={`${fieldId}-version`}>
                Phiên bản *
                <Input id={`${fieldId}-version`} className={field} name="version" type="number" min={1} max={2_147_483_647} step={1} defaultValue={source?.version ?? 1} required />
              </label>
              <label className="grid gap-1 text-sm font-medium" htmlFor={`${fieldId}-size`}>
                Cỡ lô *
                <Input id={`${fieldId}-size`} className={field} name="batch_size" inputMode="decimal" defaultValue={source?.batch_size} placeholder="100" pattern="[0-9]{1,15}([.,][0-9]{1,3})?" required />
              </label>
              <label className="grid gap-1 text-sm font-medium" htmlFor={`${fieldId}-unit`}>
                Đơn vị tính *
                <select id={`${fieldId}-unit`} className={field} name="unit_of_measure" defaultValue={source?.unit_of_measure ?? ""} required>
                  <option value="" disabled>Chọn đơn vị tính</option>
                  {mixingActivityTemplateUnits.map((unit) => <option key={unit}>{unit}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium" htmlFor={`${fieldId}-description`}>
                Mô tả *
                <Textarea id={`${fieldId}-description`} className={field} name="description" defaultValue={source?.description} rows={4} maxLength={2000} placeholder="Biểu mẫu theo dõi hoạt động pha cỡ lô 100 kg" required />
              </label>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <Dialog.Close asChild><Button type="button" className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button></Dialog.Close>
                <Button type="submit">{pending ? (source ? "Đang nhân bản…" : "Đang lưu…") : (source ? "Nhân bản" : "Lưu")}</Button>
              </div>
            </fieldset>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
