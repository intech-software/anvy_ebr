"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Camera, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCallback, useEffect, useId, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ImagePreview } from "@/components/image-preview";
import { QrScanButton } from "@/components/qr-scan-button";
import { hygieneCheckSchema, hygieneChecksPath, hygieneStatuses, hygieneTypes, type HygieneCheck } from "@/lib/hygiene-checks";
import { appearanceCheckSchema, appearanceChecksPath, appearanceKinds, type AppearanceKind, appearanceStatuses, appearanceUnits, type AppearanceCheck } from "@/lib/appearance-checks";
import { uuid } from "@/lib/uuid";
import { readHygieneObjectQr } from "@/lib/hygiene-object-qr";
import { validateWeighingPhotos, weighingPhotoFormats } from "@/lib/weighing-photos";

const outline = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";
const field = "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600";
export const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });
type DraftPhoto = { file: File; url: string };

export function ProductionPhotoPicker({ label, onChange, uploadLabel = "Chọn ảnh" }: {
  label: string;
  onChange: (files: File[]) => void;
  uploadLabel?: string;
}) {
  const [photos, setPhotos] = useState<DraftPhoto[]>([]);
  const queue = useRef<DraftPhoto[]>([]);
  const captureInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);

  useEffect(() => () => { queue.current.forEach(({ url }) => URL.revokeObjectURL(url)); }, []);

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
    setPhotos(queue.current);
    onChange(queue.current.map(({ file }) => file));
  }

  function removePhoto(url: string) {
    URL.revokeObjectURL(url);
    queue.current = queue.current.filter((photo) => photo.url !== url);
    setPhotos(queue.current);
    onChange(queue.current.map(({ file }) => file));
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <input ref={captureInput} type="file" accept={weighingPhotoFormats} capture="environment" onChange={choosePhotos} hidden />
      <input ref={filesInput} type="file" accept={weighingPhotoFormats} multiple onChange={choosePhotos} hidden />
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => captureInput.current?.click()} className={outline}><Camera aria-hidden="true" /> Chụp ảnh</Button>
        <Button type="button" onClick={() => filesInput.current?.click()} className={outline}><ImagePlus aria-hidden="true" /> {uploadLabel}</Button>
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
  );
}

type CheckProps = { orderId: number } & (
  | { appearance?: undefined; check?: HygieneCheck }
  | { appearance: AppearanceKind; check?: AppearanceCheck }
);

export function ProductionCheckForm({ orderId, check, appearance, onSaved }: CheckProps & { onSaved: () => void }) {
  const subject = appearance ? appearanceKinds[appearance].subject : "vệ sinh";
  const datePrint = appearance === "DATE_PRINT";
  const schema = appearance ? appearanceCheckSchema : hygieneCheckSchema;
  const path = appearance ? appearanceChecksPath(orderId) : hygieneChecksPath(orderId);
  const router = useRouter();
  const objectInputId = useId();
  const [objectName, setObjectName] = useState(appearance ? "" : check?.object_name ?? "");
  const [objectError, setObjectError] = useState("");
  const [pending, startTransition] = useTransition();
  const uploadId = useRef<string | null>(null);
  const files = useRef<File[]>([]);

  const scanObject = useCallback((decodedText: string) => {
    const result = readHygieneObjectQr(decodedText);
    setObjectError(result.error ?? "");
    if (result.name !== undefined) {
      uploadId.current = null;
      setObjectName(result.name);
    }
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    if (datePrint && !files.current.length && !check?.photos.length) {
      toast.error("Vui lòng chụp ít nhất một ảnh in date.");
      return;
    }
    uploadId.current ??= uuid();
    data.set("upload_id", uploadId.current);
    if (appearance && !check) {
      data.set("kind", appearance);
      if (!datePrint) data.set("requirement", appearanceKinds[appearance].requirement);
    }
    files.current.forEach((file) => data.append("photos", file));
    startTransition(async () => {
      try {
        const response = await fetch(`/api/production-orders${path}${check ? `/${check.id}` : ""}`, { method: check ? "PATCH" : "POST", body: data });
        const result = await response.json().catch(() => null);
        if (!response.ok || !schema.safeParse(result).success) {
          const message = response.status === 413 ? "Chọn tối đa 20 ảnh, mỗi ảnh không vượt quá 20 MB."
            : response.status === 401 ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            : typeof result?.message === "string" ? result.message : `Không thể lưu kiểm tra ${subject}. Vui lòng thử lại.`;
          toast.error(message);
          return;
        }
        toast.success(`Đã ${check ? "cập nhật" : "lưu"} kiểm tra ${subject}.`);
        onSaved();
        router.refresh();
      } catch {
        toast.error(`Không thể lưu kiểm tra ${subject}. Vui lòng thử lại.`);
      }
    });
  }

  return (
    <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-1/2 overflow-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }} onInteractOutside={(event) => { if (pending) event.preventDefault(); }}>
      <Dialog.Title className="mb-4 text-center text-lg font-semibold">{datePrint ? "Theo dõi in date" : `${check ? "Sửa kiểm tra" : "Kiểm tra"} ${subject}`}</Dialog.Title>
      <Dialog.Description className="sr-only">Nhập kết quả {subject} của lô sản xuất.</Dialog.Description>
      <Dialog.Close asChild>
        <Button type="button" aria-label="Đóng" disabled={pending} className={`absolute top-3 right-3 size-8 p-0 has-[>svg]:px-0 ${outline}`}><X aria-hidden="true" className="size-4" /></Button>
      </Dialog.Close>
      <form onSubmit={submit} onChange={() => { uploadId.current = null; }}>
        <fieldset disabled={pending} className="space-y-4">
          {!appearance && <>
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
          </>}
          {appearance && !datePrint && (
            <div className="space-y-2">
              <p className="text-sm font-medium">Yêu cầu{check && !check.requirement ? " (mẫu hiện tại)" : ""}</p>
              <div className="whitespace-pre-line rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-sm leading-5 text-gray-900">
                {check?.requirement ?? appearanceKinds[appearance].requirement}
              </div>
            </div>
          )}
          {(appearance && !datePrint && !check?.status
            ? appearanceUnits(appearance, check).map(({ key, number }) => {
                const required = number === 1 || appearance === "FILM_COATED_TABLET";
                return {
                  name: key,
                  label: `${appearanceKinds[appearance].unit} ${number}${required ? " *" : ""}`,
                  selected: check?.[key],
                  required,
                };
              })
            : [{ name: "status", label: datePrint ? "Kết quả in date" : appearance ? "Kết quả chung" : "Trạng thái vệ sinh", selected: check?.status, required: true }]
          ).map(({ name, label, selected, required }) => (
            <fieldset key={name} className="space-y-2">
              <legend className="text-sm font-medium">{label}</legend>
              <div className={appearance ? "grid grid-cols-2 gap-2" : "flex flex-wrap gap-2"}>
                {Object.entries(appearance ? appearanceStatuses : hygieneStatuses).map(([value, label]) => (
                  <label key={value} className={appearance
                    ? `flex h-9 cursor-pointer items-center justify-center rounded-md border border-gray-200 bg-white text-sm font-medium text-gray-900 shadow-sm transition-colors hover:bg-gray-50 has-focus-visible:ring-2 has-focus-visible:ring-blue-500 ${value === "PASS"
                      ? "has-checked:border-green-600 has-checked:bg-green-50 has-checked:text-green-700 has-checked:hover:bg-green-100"
                      : "has-checked:border-red-600 has-checked:bg-red-50 has-checked:text-red-700 has-checked:hover:bg-red-100"}`
                    : "flex items-center gap-2 rounded-md border border-gray-300 px-3 py-2 text-sm has-checked:border-blue-500 has-checked:bg-blue-50"}>
                    <input className={datePrint ? "mr-2 size-4 accent-current" : appearance ? "sr-only" : undefined} type="radio" name={name} value={value} required={required} defaultChecked={selected === value} />{label}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <ProductionPhotoPicker
            label={datePrint ? (check ? "Bổ sung ảnh in date" : "Ảnh in date") : appearance ? `Ảnh kiểm tra ${subject} (tùy chọn)` : "Hình ảnh (tùy chọn)"}
            onChange={selected => { files.current = selected; uploadId.current = null; }}
          />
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

export function CheckPhotos({ orderId, check, compact = false }: { orderId: number; check: HygieneCheck | AppearanceCheck; compact?: boolean }) {
  const hygiene = "object_name" in check;
  const path = hygiene ? hygieneChecksPath(orderId) : appearanceChecksPath(orderId);
  if (!check.photos.length) return "—";
  return (
    <div className={compact ? "flex max-w-36 gap-1.5 overflow-auto pb-1" : "grid grid-cols-2 gap-2 sm:grid-cols-4"}>
      {check.photos.map(({ id }, index) => {
        const src = `/api/production-orders${path}/${check.id}/photos/${id}`;
        const title = hygiene ? `Ảnh vệ sinh ${index + 1} · ${check.object_name}` : `Ảnh kiểm tra ${appearanceKinds[check.kind].subject} ${index + 1}`;
        return (
          <ImagePreview key={id} src={src} title={title} filename={`anh-${hygiene ? "ve-sinh" : "hinh-thuc"}-${id}`}>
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

