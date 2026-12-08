"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Camera, Eye, Plus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { ImagePreview } from "@/components/image-preview";
import { Button } from "@/components/ui/button";
import { mixingStepPhotosPath, saveMixingPhotos, type MixingRecordStep, type MixingRecordsList } from "@/lib/mixing-records";
import { uuid } from "@/lib/uuid";
import { createMixingRecord } from "./mixing-record-actions";
import { ProductionPhotoForm } from "./weighing-photos-dialog";

const outline = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";

export function AddMixingRecordDialog({ orderId, batchNumber, templates, listHref }: {
  orderId: number; batchNumber: string; templates: MixingRecordsList["templates"]; listHref: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const submission = useRef<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const template = Number(new FormData(event.currentTarget).get("template"));
    submission.current ??= uuid();
    const submissionId = submission.current;
    setError("");
    startTransition(async () => {
      try {
        const result = await createMixingRecord(orderId, template, submissionId);
        if (result.id === undefined) return setError(result.error);
        setOpen(false);
        router.push(`${listHref}&mixingRecord=${result.id}`);
      } catch {
        setError("Không thể tạo phiếu pha chế. Vui lòng thử lại.");
      }
    });
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => {
      if (pending) return;
      if (next) { setError(""); submission.current = null; }
      setOpen(next);
    }}>
      <Dialog.Trigger asChild>
        <Button type="button" disabled={!templates.length} className="h-8 gap-1.5 px-2.5 py-0 text-xs has-[>svg]:px-2.5">
          <Plus aria-hidden="true" className="size-3.5" /> Thêm mới
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
          <Dialog.Title className="pr-8 text-lg font-semibold">Tạo phiếu pha chế</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-gray-600">Số lô: {batchNumber}</Dialog.Description>
          <Dialog.Close asChild>
            <Button type="button" disabled={pending} aria-label="Đóng" className={`absolute top-3 right-3 size-8 p-0 has-[>svg]:px-0 ${outline}`}><X aria-hidden="true" className="size-4" /></Button>
          </Dialog.Close>
          <form onSubmit={submit} className="mt-4 space-y-4">
            <label className="grid gap-1 text-sm font-medium">
              Biểu mẫu pha chế
              <select name="template" defaultValue="" required disabled={pending} onChange={() => { submission.current = null; }}
                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600">
                <option value="" disabled>Chọn biểu mẫu pha chế</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>Phiên bản {template.version} · {template.description} · {template.batch_size} {template.unit_of_measure}</option>
                ))}
              </select>
            </label>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild><Button type="button" disabled={pending} className={outline}>Hủy</Button></Dialog.Close>
              <Button type="submit" disabled={pending}>{pending ? "Đang tạo…" : "Tạo phiếu"}</Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function MixingStepPhotoDialog({ orderId, recordId, batchNumber, step, mode, completed = false }: {
  orderId: number; recordId: number; batchNumber: string; step: MixingRecordStep; mode: "capture" | "view"; completed?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const path = mixingStepPhotosPath(orderId, recordId, step.id);
  const viewing = mode === "view";
  const action = viewing ? "Xem ảnh" : "Chụp ảnh";
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button type="button" aria-label={`${action} bước ${step.step_order}: ${step.step_name}`} title={action}
          disabled={viewing ? !step.photos.length : completed}
          className={`h-8 gap-1 px-2 text-xs has-[>svg]:px-2 ${outline}`}>
          {viewing ? <Eye aria-hidden="true" className="size-4" /> : <Camera aria-hidden="true" className="size-4" />}
          {viewing && step.photos.length > 0 && step.photos.length}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <ProductionPhotoForm title={viewing ? "Ảnh đã chụp" : "Chụp ảnh pha chế"} description={`Bước ${step.step_order}: ${step.step_name} · Số lô ${batchNumber}`}
          uploadField="upload_id" filenamePrefix="anh-pha-che" savePhotos={viewing || completed ? undefined : (data) => saveMixingPhotos(path, data)} onSaved={() => setOpen(false)}>
          {viewing && (
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {step.photos.map((photo, index) => {
                  const src = `/api/production-orders${path}/${photo.id}`;
                  const label = `Ảnh pha chế ${index + 1} · ${photo.photographer_name}`;
                  return (
                    <ImagePreview key={photo.id} src={src} title={label} filename={`anh-pha-che-${photo.id}`}>
                      <button type="button" aria-label={`Xem ${label}`} className="cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-blue-600">
                        <Image unoptimized src={`${src}?size=thumbnail`} alt="" width={160} height={120} className="aspect-[4/3] w-full rounded-md bg-gray-50 object-contain" />
                      </button>
                    </ImagePreview>
                  );
                })}
              </div>
          )}
        </ProductionPhotoForm>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
