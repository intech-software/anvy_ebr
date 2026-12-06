"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Camera, ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { ImagePreview } from "@/components/image-preview";
import { uuid } from "@/lib/uuid";
import { saveWeighingPhotos, validateWeighingPhotos, weighingPhotoFormats, weighingPhotosPath, type WeighingPhoto } from "@/lib/weighing-photos";
import { listWeighingPhotos } from "./actions";

const secondaryButton = "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50";
const photoButton = `${secondaryButton} text-slate-900 shadow-xs`;

type Material = { id: number; material_name: string; batch_number: string | null };
type QueuedPhoto = { file: File; url: string };

export function WeighingPhotosDialog({ orderId, material, morePhotos }: { orderId: number; material: Material; morePhotos?: number }) {
  const galleryOnly = morePhotos !== undefined;
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        {galleryOnly ? (
          <Button type="button" aria-label={`Xem tất cả ảnh của ${material.material_name}`} className={`h-9 px-2 text-xs ${secondaryButton}`}>+{morePhotos}</Button>
        ) : (
          <Button type="button" className="h-auto justify-start gap-1.5 bg-transparent p-0 text-left font-medium whitespace-normal text-blue-700 hover:bg-transparent hover:underline has-[>svg]:px-0" title="Chụp ảnh cân">
            <Camera aria-hidden="true" className="size-4" />
            <span className="wrap-anywhere">{material.material_name}</span>
          </Button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <WeighingPhotosForm key={material.id} orderId={orderId} material={material} galleryOnly={galleryOnly} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function WeighingPhotosForm({ orderId, material, galleryOnly }: { orderId: number; material: Material; galleryOnly: boolean }) {
  const router = useRouter();
  const [queued, setQueued] = useState<QueuedPhoto[]>([]);
  const queue = useRef<QueuedPhoto[]>([]);
  const weighingId = useRef<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [pending, startTransition] = useTransition();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const captureInput = useRef<HTMLInputElement>(null);
  const filesInput = useRef<HTMLInputElement>(null);
  const materialId = material.id;

  useEffect(() => () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    queue.current.forEach(({ url }) => URL.revokeObjectURL(url));
  }, []);

  function addFiles(files: File[]) {
    if (!files.length) return;
    const message = validateWeighingPhotos([...queue.current.map(({ file }) => file), ...files]);
    setError(message);
    if (message) return;
    queue.current = [...queue.current, ...files.map((file) => ({ file, url: URL.createObjectURL(file) }))];
    weighingId.current = null;
    setQueued(queue.current);
    setNotice("");
  }

  function chooseFiles(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function removePhoto(photo: QueuedPhoto) {
    URL.revokeObjectURL(photo.url);
    queue.current = queue.current.filter(({ url }) => url !== photo.url);
    weighingId.current = null;
    setQueued(queue.current);
    setError("");
  }

  async function startCamera() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      captureInput.current?.click();
      return;
    }
    setStartingCamera(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      if (!video.current) {
        media.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
      setCameraOpen(true);
    } catch {
      setError("Không mở được camera. Kiểm tra quyền camera hoặc chọn ảnh có sẵn.");
    } finally {
      setStartingCamera(false);
    }
  }

  function stopCamera() {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    setCameraOpen(false);
  }

  function capturePhoto() {
    const source = video.current;
    if (!source?.videoWidth || !source.videoHeight) {
      setError("Camera đang khởi động. Hãy chụp lại sau khi thấy hình ảnh.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 2048 / Math.max(source.videoWidth, source.videoHeight));
    canvas.width = Math.round(source.videoWidth * scale);
    canvas.height = Math.round(source.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Không thể chụp từ camera. Vui lòng chọn ảnh có sẵn.");
      return;
    }
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    setCapturing(true);
    canvas.toBlob((blob) => {
      if (!video.current) return;
      setCapturing(false);
      if (blob) addFiles([new File([blob], `anh-can-${Date.now()}.jpg`, { type: "image/jpeg" })]);
      else setError("Không thể chụp ảnh. Vui lòng thử lại.");
    }, "image/jpeg", 0.92);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || capturing || !queue.current.length) return;
    const data = new FormData();
    weighingId.current ??= uuid();
    data.set("weighing_id", weighingId.current);
    queue.current.forEach(({ file }) => data.append("photos", file));
    stopCamera();
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        const result = await saveWeighingPhotos(orderId, materialId, data);
        if (!result.photos) {
          setError(result.error);
          return;
        }
        queue.current.forEach(({ url }) => URL.revokeObjectURL(url));
        queue.current = [];
        weighingId.current = null;
        setQueued([]);
        setNotice(`Đã lưu ${result.photos.length} ảnh cho lần cân này.`);
        router.refresh();
      } catch {
        setError("Không thể lưu ảnh cân. Vui lòng thử lại.");
      }
    });
  }

  return (
    <Dialog.Content
      onEscapeKeyDown={(event) => { if (pending) event.preventDefault(); }}
      onInteractOutside={(event) => { if (pending) event.preventDefault(); }}
      className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-2xl -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg"
    >
      <Dialog.Title className="pr-8 text-lg font-semibold">{galleryOnly ? "Ảnh đã chụp" : "Chụp ảnh cân"}</Dialog.Title>
      <Dialog.Description className="mt-1 text-sm wrap-anywhere text-gray-600">
        {material.material_name}{material.batch_number ? ` · Số lô ${material.batch_number}` : ""}
      </Dialog.Description>
      <Dialog.Close asChild>
        <button type="button" disabled={pending} aria-label="Đóng hộp thoại" className="absolute top-3 right-3 grid size-8 place-items-center rounded-md text-gray-600 hover:bg-gray-100 disabled:opacity-50">
          <X aria-hidden="true" className="size-4" />
        </button>
      </Dialog.Close>
      {!galleryOnly && <form onSubmit={submit} className="mt-4 space-y-4">
        <input ref={captureInput} type="file" accept={weighingPhotoFormats} capture="environment" onChange={chooseFiles} hidden />
        <input ref={filesInput} type="file" accept={weighingPhotoFormats} multiple onChange={chooseFiles} hidden />
        <video ref={video} autoPlay muted playsInline aria-label="Camera chụp ảnh cân" className={cameraOpen ? "max-h-72 w-full rounded-md bg-black" : "hidden"} />
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={pending || startingCamera || capturing} onClick={cameraOpen ? capturePhoto : startCamera} className={photoButton}>
            <Camera aria-hidden="true" /> {startingCamera ? "Đang mở camera…" : "Chụp ảnh"}
          </Button>
          <Button type="button" disabled={pending} onClick={() => filesInput.current?.click()} className={photoButton}>
            <ImagePlus aria-hidden="true" /> Chọn ảnh
          </Button>
          {cameraOpen && <Button type="button" onClick={stopCamera} className={secondaryButton}>Tắt camera</Button>}
        </div>
        {queued.length > 0 && (
          <ul aria-label="Ảnh chờ lưu" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {queued.map((photo, index) => (
              <li key={photo.url} className="relative">
                <ImagePreview src={photo.url} title={`Ảnh chờ lưu ${index + 1}`} filename={photo.file.name}>
                  <button type="button" className="block w-full cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-blue-600" aria-label={`Xem ảnh chờ lưu ${index + 1}`}>
                    <Image unoptimized src={photo.url} alt="" width={200} height={150} className="aspect-[4/3] w-full rounded-md bg-gray-50 object-contain" />
                  </button>
                </ImagePreview>
                <Button type="button" disabled={pending} onClick={() => removePhoto(photo)} aria-label={`Bỏ ảnh ${index + 1}`} className="absolute top-1 right-1 size-7 rounded-full p-0 has-[>svg]:px-0">
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
        <div className="flex justify-end gap-2">
          <Dialog.Close asChild><Button type="button" disabled={pending} className={secondaryButton}>Đóng</Button></Dialog.Close>
          <Button type="submit" disabled={pending || startingCamera || capturing || !queued.length}>{pending ? "Đang lưu…" : `Lưu ảnh${queued.length ? ` (${queued.length})` : ""}`}</Button>
        </div>
      </form>}
      {galleryOnly && <SavedWeighingPhotos orderId={orderId} materialId={materialId} />}
    </Dialog.Content>
  );
}

export function WeighingPhotoThumbnail({ orderId, materialId, photoId, title, compact }: { orderId: number; materialId: number; photoId: number; title: string; compact?: boolean }) {
  const src = `/api/production-orders${weighingPhotosPath(orderId, materialId)}/${photoId}`;
  return (
    <ImagePreview src={src} title={title} filename={`anh-can-${photoId}.webp`}>
      <button type="button" className={`block cursor-zoom-in rounded-md focus-visible:outline-2 focus-visible:outline-blue-600 ${compact ? "size-9 shrink-0" : "w-full"}`} aria-label={`Xem ${title}`}>
        <Image unoptimized src={src} alt="" width={compact ? 36 : 200} height={compact ? 36 : 150}
          className={`w-full rounded-md bg-gray-50 ${compact ? "aspect-square object-cover" : "aspect-[4/3] object-contain"}`} />
      </button>
    </ImagePreview>
  );
}

const weighingDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

function SavedWeighingPhotos({ orderId, materialId }: { orderId: number; materialId: number }) {
  const [photos, setPhotos] = useState<WeighingPhoto[] | null>();

  useEffect(() => {
    let active = true;
    listWeighingPhotos(orderId, materialId).then(
      (result) => { if (active) setPhotos(result); },
      () => { if (active) setPhotos(null); },
    );
    return () => { active = false; };
  }, [orderId, materialId]);

  const groups = new Map<string, WeighingPhoto[]>();
  for (const photo of photos ?? []) {
    const group = groups.get(photo.weighing_id);
    if (group) group.push(photo);
    else groups.set(photo.weighing_id, [photo]);
  }
  return (
    <section className="mt-4 space-y-3 border-t border-gray-200 pt-4" aria-label="Ảnh cân đã lưu">
      {photos === undefined && <p role="status" className="text-sm text-gray-600">Đang tải ảnh…</p>}
      {photos === null && <p role="alert" className="text-sm text-red-700">Không thể tải ảnh đã lưu.</p>}
      {photos?.length === 0 && <p className="text-sm text-gray-600">Nguyên liệu này chưa có ảnh cân.</p>}
      {Array.from(groups, ([id, group]) => (
        <div key={id}>
          <p className="mb-2 text-sm wrap-anywhere text-gray-600">
            <time dateTime={group[0].created_at}>{weighingDate.format(new Date(group[0].created_at))}</time>
            {` · ${group.length} ảnh · Người chụp: ${group[0].photographer_name ?? "Chưa ghi nhận"}`}
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {group.map(({ id }, index) => <WeighingPhotoThumbnail key={id} orderId={orderId} materialId={materialId} photoId={id} title={`Ảnh cân ${index + 1}`} />)}
          </div>
        </div>
      ))}
    </section>
  );
}
