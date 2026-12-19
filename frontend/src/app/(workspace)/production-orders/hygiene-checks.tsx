"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Camera, ClipboardCheck, ImagePlus, SquarePen, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCallback, useEffect, useId, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ImagePreview } from "@/components/image-preview";
import { QrScanButton } from "@/components/qr-scan-button";
import { hygieneCheckSchema, hygieneChecksPath, hygieneStatuses, hygieneTypes, type HygieneCheck } from "@/lib/hygiene-checks";
import { uuid } from "@/lib/uuid";
import { readHygieneObjectQr } from "@/lib/hygiene-object-qr";
import { validateWeighingPhotos, weighingPhotoFormats } from "@/lib/weighing-photos";
import { inlineTableClass } from "./inline-table";

const outline = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";
const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
type DraftPhoto = { file: File; url: string };

export function HygieneCheckDialog({ orderId, check }: { orderId: number; check?: HygieneCheck }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {check ? (
          <Button type="button" className="h-8 px-3 text-xs" aria-label={`Sửa kiểm tra vệ sinh của ${check.object_name}`}>
            <SquarePen aria-hidden="true" className="size-3.5" />
            Sửa
          </Button>
        ) : (
          <button type="button" className="inline-flex flex-col items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-gray-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
            <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><ClipboardCheck aria-hidden="true" className="size-5" /></span>
            Kiểm tra vệ sinh
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <HygieneCheckForm orderId={orderId} check={check} onSaved={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function HygieneCheckForm({ orderId, check, onSaved }: { orderId: number; check?: HygieneCheck; onSaved: () => void }) {
  const router = useRouter();
  const objectInputId = useId();
  const [objectName, setObjectName] = useState(check?.object_name ?? "");
  const [objectError, setObjectError] = useState("");
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const [pending, startTransition] = useTransition();
  const queue = useRef<DraftPhoto[]>([]);
  const uploadId = useRef<string | null>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => { queue.current.forEach(({ url }) => URL.revokeObjectURL(url)); }, []);

  const scanObject = useCallback((decodedText: string) => {
    const result = readHygieneObjectQr(decodedText);
    setObjectError(result.error ?? "");
    if (result.name !== undefined) {
      uploadId.current = null;
      setObjectName(result.name);
    }
  }, []);

  function choosePhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    const message = validateWeighingPhotos([...queue.current.map(({ file }) => file), ...files]);
    if (message) {
      toast.error(message);
      return;
    }
    queue.current = [...queue.current, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))];
    uploadId.current = null;
    setPhotos(queue.current);
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    queue.current = queue.current.filter((photo) => photo.url !== url);
    uploadId.current = null;
    setPhotos(queue.current);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    uploadId.current ??= uuid();
    data.set("upload_id", uploadId.current);
    queue.current.forEach(({ file }) => data.append("photos", file));
    startTransition(async () => {
      try {
        const response = await fetch(`/api/production-orders${hygieneChecksPath(orderId)}${check ? `/${check.id}` : ""}`, { method: check ? "PATCH" : "POST", body: data });
        const result = await response.json().catch(() => null);
        if (!response.ok || !hygieneCheckSchema.safeParse(result).success) {
          const message = response.status === 413 ? "Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB."
            : response.status === 401 ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            : typeof result?.message === "string" ? result.message : "Không thể lưu kiểm tra vệ sinh. Vui lòng thử lại.";
          toast.error(message);
          return;
        }
        toast.success(check ? "Đã cập nhật kiểm tra vệ sinh." : "Đã lưu kiểm tra vệ sinh.");
        onSaved();
        router.refresh();
      } catch {
        toast.error("Không thể lưu kiểm tra vệ sinh. Vui lòng thử lại.");
      }
    });
  }

  return (
    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }} onInteractOutside={(event) => { if (pending) event.preventDefault(); }}>
      <Dialog.Title className="mb-4 text-center text-lg font-semibold">{check ? "Sửa kiểm tra vệ sinh" : "Kiểm tra vệ sinh"}</Dialog.Title>
      <Dialog.Description className="sr-only">Nhập kết quả vệ sinh của lô sản xuất.</Dialog.Description>
      <Dialog.Close asChild>
        <Button type="button" aria-label="Đóng" disabled={pending} className={`absolute top-3 right-3 size-8 p-0 has-[>svg]:px-0 ${outline}`}><X aria-hidden="true" className="size-4" /></Button>
      </Dialog.Close>
      <form onSubmit={submit} onChange={() => { uploadId.current = null; }}>
        <fieldset disabled={pending} className="space-y-4">
          <div className="grid gap-1">
            <label htmlFor={objectInputId} className="text-sm font-medium">Tên đối tượng</label>
            <div className="relative">
              <input id={objectInputId} name="object_name" required maxLength={191} value={objectName} className={`${field} pr-11`}
                onChange={(event) => { setObjectName(event.target.value); setObjectError(""); }} />
              <QrScanButton title="Quét QR đối tượng" disabled={pending} onScan={scanObject} />
            </div>
            {objectError && <p role="alert" className="text-sm text-red-700">{objectError}</p>}
          </div>
          <label className="grid gap-1 text-sm font-medium">Loại vệ sinh
            <select name="cleaning_type" required defaultValue={check?.cleaning_type ?? ""} className={field}>
              <option value="" disabled>Chọn loại vệ sinh</option>
              {Object.entries(hygieneTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Trạng thái vệ sinh</legend>
            <div className="flex flex-wrap gap-2">
              {Object.entries(hygieneStatuses).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm has-checked:border-blue-500 has-checked:bg-blue-50">
                  <input type="radio" name="status" value={value} required defaultChecked={check?.status === value} />{label}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="space-y-2">
            <p className="text-sm font-medium">Hình ảnh (tùy chọn)</p>
            <input ref={captureInput} type="file" accept={weighingPhotoFormats} capture="environment" onChange={choosePhotos} hidden />
            <input ref={filesInput} type="file" accept={weighingPhotoFormats} multiple onChange={choosePhotos} hidden />
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => captureInput.current?.click()} className={outline}><Camera aria-hidden="true" /> Chụp ảnh</Button>
              <Button type="button" onClick={() => filesInput.current?.click()} className={outline}><ImagePlus aria-hidden="true" /> Chọn ảnh</Button>
            </div>
            {photos.length > 0 && (
              <ul aria-label="Ảnh chờ lưu" className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {photos.map(({ url, file }, index) => (
                  <li key={url} className="relative">
                    <ImagePreview src={url} title={`Ảnh chờ lưu ${index + 1}`} filename={file.name}>
                      <button type="button" aria-label={`Xem ảnh chờ lưu ${index + 1}`} className="w-full cursor-zoom-in rounded-md">
                        <Image unoptimized src={url} alt="" width={96} height={72} className="aspect-[4/3] w-full rounded-md bg-gray-50 object-contain" />
                      </button>
                    </ImagePreview>
                    <Button type="button" onClick={() => removePhoto(url)} aria-label={`Bỏ ảnh ${index + 1}`} className="absolute top-1 right-1 size-6 p-0 has-[>svg]:px-0"><X aria-hidden="true" className="size-3.5" /></Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {check && (
            <dl className="space-y-1 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
              <div className="flex flex-wrap gap-x-2"><dt className="font-medium">Người kiểm tra</dt><dd className="wrap-anywhere">{check.checker_name}</dd></div>
              <div className="flex flex-wrap gap-x-2"><dt className="font-medium">Thời điểm tạo</dt><dd><time dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time></dd></div>
              <div className="flex flex-wrap gap-x-2"><dt className="font-medium">Thời điểm cập nhật</dt><dd><time dateTime={check.updated_at}>{dateTime.format(new Date(check.updated_at))}</time></dd></div>
            </dl>
          )}
          <div className="flex justify-end gap-2">
            <Dialog.Close asChild><Button type="button" className={outline}>Hủy</Button></Dialog.Close>
            <Button type="submit">{pending ? "Đang lưu…" : "Lưu"}</Button>
          </div>
        </fieldset>
      </form>
    </Dialog.Content>
  );
}

function HygienePhotos({ orderId, check, compact = false }: { orderId: number; check: HygieneCheck; compact?: boolean }) {
  if (!check.photos.length) return "—";
  return (
    <div className={compact ? "flex max-w-36 gap-1.5 overflow-auto pb-1" : "grid grid-cols-2 gap-2 sm:grid-cols-4"}>
      {check.photos.map(({ id }, index) => {
        const src = `/api/production-orders${hygieneChecksPath(orderId)}/${check.id}/photos/${id}`;
        const title = `Ảnh vệ sinh ${index + 1} · ${check.object_name}`;
        return (
          <ImagePreview key={id} src={src} title={title} filename={`anh-ve-sinh-${id}`}>
            <button type="button" aria-label={`Xem ${title}`} className={`cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-blue-600 ${compact ? "size-9 shrink-0" : "w-full"}`}>
              <Image unoptimized src={`${src}?size=thumbnail`} alt="" width={compact ? 36 : 160} height={compact ? 36 : 120}
                className={`w-full rounded-md bg-gray-50 ${compact ? "aspect-square object-cover" : "aspect-[4/3] object-contain"}`} />
            </button>
          </ImagePreview>
        );
      })}
    </div>
  );
}

export function HygieneCheckDetail({ orderId, check, closeHref, readOnly }: { orderId: number; check?: HygieneCheck; closeHref: string; readOnly: boolean }) {
  return (
    <article aria-labelledby="hygiene-check-detail-title" className="mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-4">
        <h2 id="hygiene-check-detail-title" className="text-xl font-bold text-blue-600 sm:text-2xl">
          {check ? `Kiểm tra vệ sinh #${check.id}` : "Kiểm tra vệ sinh"}
        </h2>
        <div className="flex items-center gap-2">
          {check && !readOnly && <HygieneCheckDialog orderId={orderId} check={check} />}
          <Link href={closeHref} aria-label="Đóng chi tiết kiểm tra vệ sinh" title="Đóng chi tiết kiểm tra vệ sinh" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
            <X aria-hidden="true" size={16} />
          </Link>
        </div>
      </header>
      {check ? (
        <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-3 gap-y-4 pt-4 text-sm md:grid-cols-[minmax(0,13.75rem)_minmax(0,1fr)] [&_dd]:wrap-anywhere [&_dt]:font-semibold [&_dt]:text-gray-600">
          <dt>Tên đối tượng</dt><dd>{check.object_name}</dd>
          <dt>Loại vệ sinh</dt><dd>{hygieneTypes[check.cleaning_type]}</dd>
          <dt>Trạng thái vệ sinh</dt><dd>{hygieneStatuses[check.status]}</dd>
          <dt>Hình ảnh</dt><dd><HygienePhotos orderId={orderId} check={check} /></dd>
          <dt>Người kiểm tra</dt><dd>{check.checker_name}</dd>
          <dt>Thời điểm tạo</dt><dd><time dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time></dd>
        </dl>
      ) : <p role="alert" className="mt-4 rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">Không thể tải chi tiết kiểm tra vệ sinh.</p>}
    </article>
  );
}

export function InlineHygieneChecks({ orderId, checks, orderHref }: { orderId: number; checks: HygieneCheck[] | undefined; orderHref: string }) {
  const router = useRouter();
  return (
    <section aria-labelledby="hygiene-checks-title" className="mx-auto mt-4 w-full max-w-4xl min-w-0 rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <div className="mb-4 flex items-center gap-3">
        <h2 id="hygiene-checks-title" className="text-sm font-semibold">Kiểm tra vệ sinh</h2>
        {checks && <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700">{checks.length}</span>}
      </div>
      {!checks?.length ? (
        <p role={checks ? undefined : "alert"} className="rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">{checks ? "Chưa có dữ liệu kiểm tra vệ sinh." : "Không thể tải dữ liệu kiểm tra vệ sinh."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-label="Các lần kiểm tra vệ sinh" className={`${inlineTableClass} min-w-[560px]`}>
            <thead><tr>
              {["Tên đối tượng", "Loại vệ sinh", "Trạng thái vệ sinh", "Hình ảnh", "Người kiểm tra"].map((label) => <th key={label} scope="col">{label}</th>)}
            </tr></thead>
            <tbody>{checks.map((check) => {
              const href = `${orderHref}&hygieneCheck=${check.id}`;
              return (
                <tr key={check.id} className="cursor-pointer"
                  onClick={(event) => {
                    if (event.target instanceof Element && !event.target.closest("a, button, [role='dialog']")) router.push(href);
                  }}>
                  <td className="min-w-32 wrap-anywhere">
                    <Link href={href} className="rounded-sm focus-visible:outline-2 focus-visible:outline-current">{check.object_name}</Link>
                  </td>
                  <td className="whitespace-nowrap">{hygieneTypes[check.cleaning_type]}</td>
                  <td>{hygieneStatuses[check.status]}</td>
                  <td><HygienePhotos orderId={orderId} check={check} compact /></td>
                  <td className="min-w-24 wrap-anywhere">{check.checker_name}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
