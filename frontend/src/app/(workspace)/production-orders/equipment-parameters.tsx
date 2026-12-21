"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Gauge, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImagePreview } from "@/components/image-preview";
import { equipmentNames, equipmentParameterSchema, equipmentParametersPath, type EquipmentParameter } from "@/lib/equipment-parameters";
import { uuid } from "@/lib/uuid";
import { dateTime, ProductionPhotoPicker } from "./production-check-form";
import { inlineTableClass } from "./inline-table";

export function EquipmentParametersDialog({ orderId, equipmentType }: {
  orderId: number;
  equipmentType: EquipmentParameter["equipment_type"];
}) {
  const machine = equipmentNames[equipmentType].toLocaleLowerCase("vi-VN");
  const subject = equipmentType === "TABLET_PRESS" ? "dập viên" : machine;
  const title = `Lưu thông số ${subject}`;
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const files = useRef<File[]>([]);
  const uploadId = useRef<string | null>(null);
  const router = useRouter();

  function toggle(next: boolean) {
    if (pending) return;
    files.current = [];
    uploadId.current = null;
    setOpen(next);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    if (!String(data.get("parameters") ?? "").trim() && !files.current.length) {
      toast.error("Hãy nhập thông số hoặc chụp ảnh thiết bị.");
      return;
    }
    uploadId.current ??= uuid();
    data.set("upload_id", uploadId.current);
    data.set("equipment_type", equipmentType);
    files.current.forEach(file => data.append("photos", file));
    setPending(true);
    const failure = `Không thể lưu thông số ${subject}. Vui lòng thử lại.`;
    try {
      const response = await fetch(`/api/production-orders${equipmentParametersPath(orderId)}`, { method: "POST", body: data });
      const result = await response.json().catch(() => null);
      if (!response.ok || !equipmentParameterSchema.safeParse(result).success) {
        toast.error(typeof result?.message === "string" ? result.message : failure);
        return;
      }
      files.current = [];
      setOpen(false);
      toast.success(`Đã lưu thông số ${subject}.`);
      router.refresh();
    } catch {
      toast.error(failure);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={toggle}>
      <Dialog.Trigger asChild>
        <button type="button" className="inline-flex max-w-44 flex-col items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-gray-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
          <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><Gauge aria-hidden="true" className="size-5" /></span>
          {title}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-auto rounded-lg bg-white p-6 shadow-lg">
          <Dialog.Title className="mb-4 text-center text-lg font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="sr-only">Nhập thông số hoặc chụp ảnh màn hình {machine}.</Dialog.Description>
          <Dialog.Close asChild>
            <Button disabled={pending} aria-label="Đóng" className="absolute top-3 right-3 size-8 bg-white text-gray-700 hover:bg-gray-100"><X /></Button>
          </Dialog.Close>
          <form onSubmit={submit}>
            <fieldset className="space-y-4" disabled={pending}>
              <label className="grid gap-2 text-sm font-medium">Thông số thiết bị
                <Textarea name="parameters" rows={4} maxLength={10000} className="font-normal" onChange={() => { uploadId.current = null; }} />
              </label>
              <ProductionPhotoPicker uploadLabel="Tải ảnh lên" label="Ảnh thông số thiết bị"
                onChange={selected => { files.current = selected; uploadId.current = null; }} />
              <div className="flex justify-end gap-2">
                <Dialog.Close asChild><Button type="button" className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button></Dialog.Close>
                <Button type="submit">{pending ? "Đang lưu…" : "Lưu"}</Button>
              </div>
            </fieldset>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function InlineEquipmentParameters({ orderId, records }: { orderId: number; records?: EquipmentParameter[] }) {
  return (
    <section aria-labelledby="equipment-title" className="mx-auto mt-4 w-full max-w-4xl min-w-0 rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <div className="mb-4 flex items-center gap-3">
        <h2 id="equipment-title" className="text-sm font-semibold">Thông số thiết bị</h2>
        {records && <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700">{records.length}</span>}
      </div>
      {!records?.length ? (
        <p role={records ? undefined : "alert"} className="rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">
          {records ? "Chưa có thông số thiết bị." : "Không thể tải thông số thiết bị."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-labelledby="equipment-title" className={inlineTableClass}>
            <thead><tr>
              {["Thời điểm", "Thiết bị", "Thông số", "Hình ảnh", "Người nhập"].map(label => <th key={label} scope="col">{label}</th>)}
            </tr></thead>
            <tbody>{records.map(record => (
              <tr key={record.id}>
                <td><time dateTime={record.created_at}>{dateTime.format(new Date(record.created_at))}</time></td>
                <td>{equipmentNames[record.equipment_type]}</td>
                <td className="min-w-44 whitespace-pre-wrap wrap-anywhere">{record.parameters || "—"}</td>
                <td>
                  {!record.photos.length ? "—" : (
                    <div className="flex max-w-40 gap-2 overflow-auto">
                      {record.photos.map(({ id }, index) => {
                        const src = `/api/production-orders${equipmentParametersPath(orderId)}/${record.id}/photos/${id}`;
                        const title = `${equipmentNames[record.equipment_type]} · Ảnh ${index + 1}`;
                        return (
                          <ImagePreview key={id} src={src} title={title} filename={`thong-so-${id}`}>
                            <button type="button" aria-label={`Xem ${title}`} className="size-12 shrink-0 cursor-zoom-in">
                              <Image unoptimized alt="" width={48} height={48} src={`${src}?size=thumbnail`} className="size-12 rounded-md object-cover" />
                            </button>
                          </ImagePreview>
                        );
                      })}
                    </div>
                  )}
                </td>
                <td className="min-w-24 wrap-anywhere">{record.created_by_name}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
