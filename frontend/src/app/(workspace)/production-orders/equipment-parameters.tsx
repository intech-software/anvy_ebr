"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Gauge, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ImagePreview } from "@/components/image-preview";
import { equipmentNames, equipmentParameterSchema, equipmentParametersPath, type EquipmentParameter } from "@/lib/equipment-parameters";
import { uuid } from "@/lib/uuid";
import { dateTime, ProductionPhotoPicker } from "./production-check-form";
import { orderActionClass } from "./order-action";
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
        <button type="button" className={orderActionClass}>
          <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><Gauge aria-hidden="true" className="size-5" /></span>
          Thông số {subject}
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

function EquipmentPhotos({ orderId, record, compact = false }: {
  orderId: number;
  record: EquipmentParameter;
  compact?: boolean;
}) {
  if (!record.photos.length) return compact ? "—" : "Không có ảnh.";
  return (
    <div className={compact ? "flex max-w-40 gap-2 overflow-auto" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
      {record.photos.map(({ id }, index) => {
        const src = `/api/production-orders${equipmentParametersPath(orderId)}/${record.id}/photos/${id}`;
        const title = `${equipmentNames[record.equipment_type]} · Ảnh ${index + 1}`;
        return (
          <ImagePreview key={id} src={src} title={title} filename={`thong-so-${id}`}>
            <button type="button" aria-label={`Xem ${title}`} className={compact ? "size-12 shrink-0 cursor-zoom-in" : "w-full cursor-zoom-in"}>
              <Image unoptimized alt="" width={320} height={240} src={`${src}?size=thumbnail`}
                className={compact ? "size-12 rounded-md object-cover" : "aspect-[4/3] w-full rounded-md bg-gray-50 object-contain"} />
            </button>
          </ImagePreview>
        );
      })}
    </div>
  );
}

export function EquipmentParameterDetail({ orderId, orderCode, batchNumber, record, closeHref }: {
  orderId: number;
  orderCode: string | null;
  batchNumber: string;
  record?: EquipmentParameter;
  closeHref: string;
}) {
  return (
    <article aria-labelledby="equipment-detail-title" className="mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 text-sm shadow-md">
      <header className="flex items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div>
          <h2 id="equipment-detail-title" className="text-lg font-semibold text-gray-900">
            {record ? `Thông số thiết bị #${record.id}` : "Thông số thiết bị"}
          </h2>
          {record && <time className="mt-1 block text-gray-500" dateTime={record.created_at}>{dateTime.format(new Date(record.created_at))}</time>}
        </div>
        <Link href={closeHref} aria-label="Đóng chi tiết thông số thiết bị" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
          <X aria-hidden="true" size={16} />
        </Link>
      </header>
      {record ? (
        <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-4 pt-4 md:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] [&_dd]:wrap-anywhere [&_dt]:font-semibold [&_dt]:text-gray-600">
          <dt>Mã lệnh sản xuất</dt><dd>{orderCode || `#${orderId}`}</dd>
          <dt>Số lô</dt><dd>{batchNumber}</dd>
          <dt>Thiết bị</dt><dd>{equipmentNames[record.equipment_type]}</dd>
          <dt>Thông số thiết bị</dt><dd className="whitespace-pre-wrap">{record.parameters || "—"}</dd>
          <dt>Người nhập</dt><dd>{record.created_by_name}</dd>
          <dt>Hình ảnh</dt><dd><EquipmentPhotos orderId={orderId} record={record} /></dd>
        </dl>
      ) : (
        <p role="alert" className="p-6 text-center text-gray-600">Không thể tải chi tiết thông số thiết bị.</p>
      )}
    </article>
  );
}

export function InlineEquipmentParameters({ orderId, records, orderHref }: { orderId: number; records?: EquipmentParameter[]; orderHref: string }) {
  const router = useRouter();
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
            <tbody>{records.map(record => {
              const href = `${orderHref}&equipmentParameter=${record.id}`;
              return (
                <tr key={record.id} className="cursor-pointer" onClick={event => {
                  if (event.target instanceof Element && !event.target.closest("a, button, [role='dialog']")) router.push(href);
                }}>
                  <td>
                    <Link href={href} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-blue-600">
                      <time dateTime={record.created_at}>{dateTime.format(new Date(record.created_at))}</time>
                    </Link>
                  </td>
                  <td>{equipmentNames[record.equipment_type]}</td>
                  <td className="min-w-44 whitespace-pre-wrap wrap-anywhere">{record.parameters || "—"}</td>
                  <td><EquipmentPhotos orderId={orderId} record={record} compact /></td>
                  <td className="min-w-24 wrap-anywhere">{record.created_by_name}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
