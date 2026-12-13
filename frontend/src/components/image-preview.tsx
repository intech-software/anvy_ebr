"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Download, Loader2, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type PointerEvent, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

const minZoom = 0.25;
const maxZoom = 4;
const zoomStep = 0.25;
const iconButton = "grid size-8 place-items-center rounded-md border border-gray-200 bg-white p-0 text-slate-900 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-blue-600 has-[>svg]:px-0";

export function ImagePreview({ src, title, filename, children, renderActions }: {
  src: string; title: string; filename: string; children: ReactElement;
  renderActions?: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/55" />
        <PreviewContent src={src} title={title} filename={filename} actions={renderActions?.(() => setOpen(false))} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PreviewContent({ src, title, filename, actions }: { src: string; title: string; filename: string; actions?: ReactNode }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [status, setStatus] = useState<"loading" | "loaded" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setViewportSize({ width: element.clientWidth, height: element.clientHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const changeZoom = useCallback((next: number) => {
    const element = viewport.current;
    const centerX = element ? (element.scrollLeft + element.clientWidth / 2) / Math.max(element.scrollWidth, 1) : 0.5;
    const centerY = element ? (element.scrollTop + element.clientHeight / 2) / Math.max(element.scrollHeight, 1) : 0.5;
    setZoom(Math.min(maxZoom, Math.max(minZoom, next)));
    if (element) requestAnimationFrame(() => {
      element.scrollLeft = centerX * element.scrollWidth - element.clientWidth / 2;
      element.scrollTop = centerY * element.scrollHeight - element.clientHeight / 2;
    });
  }, []);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    function zoomWheel(event: WheelEvent) {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      changeZoom(zoom + (event.deltaY < 0 ? zoomStep : -zoomStep));
    }
    element.addEventListener("wheel", zoomWheel, { passive: false });
    return () => element.removeEventListener("wheel", zoomWheel);
  }, [changeZoom, zoom]);

  function rotate() {
    setRotation((current) => (current + 90) % 360);
  }

  function reset() {
    changeZoom(1);
    setRotation(0);
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (zoom <= 1 || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    const element = event.currentTarget;
    element.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: element.scrollLeft, top: element.scrollTop };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;
    if (pointer?.id !== event.pointerId) return;
    event.currentTarget.scrollLeft = pointer.left + pointer.x - event.clientX;
    event.currentTarget.scrollTop = pointer.top + pointer.y - event.clientY;
  }

  const turned = rotation % 180 !== 0;
  const fit = imageSize.width && imageSize.height
    ? Math.min(viewportSize.width / (turned ? imageSize.height : imageSize.width), viewportSize.height / (turned ? imageSize.width : imageSize.height))
    : 0;
  const width = imageSize.width * fit * zoom;
  const height = imageSize.height * fit * zoom;

  return (
    <Dialog.Content
      className="fixed top-1/2 left-1/2 z-[70] grid h-[calc(100dvh-1rem)] max-h-[900px] w-[calc(100vw-1rem)] max-w-6xl -translate-1/2 grid-rows-[auto_auto_minmax(0,1fr)] gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-xl sm:h-[90dvh] sm:p-5"
      onKeyDown={(event) => {
        switch (event.key.toLowerCase()) {
          case "+": case "=": event.preventDefault(); changeZoom(zoom + zoomStep); break;
          case "-": event.preventDefault(); changeZoom(zoom - zoomStep); break;
          case "0": event.preventDefault(); reset(); break;
          case "r": event.preventDefault(); rotate(); break;
        }
      }}
    >
      <Dialog.Title className="truncate pr-9 text-lg font-semibold">{title}</Dialog.Title>
      <Dialog.Description className="sr-only">Xem ảnh kích thước đầy đủ.</Dialog.Description>
      <Dialog.Close asChild>
        <Button type="button" aria-label="Đóng ảnh" className={`${iconButton} absolute top-3 right-3 border-transparent sm:top-5 sm:right-5`}>
          <X aria-hidden="true" />
        </Button>
      </Dialog.Close>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-gray-200 px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-1">
          <Button type="button" aria-label="Thu nhỏ ảnh" title="Thu nhỏ (-)" disabled={zoom <= minZoom} className={iconButton} onClick={() => changeZoom(zoom - zoomStep)}><ZoomOut aria-hidden="true" /></Button>
          <span className="min-w-14 text-center text-sm font-medium tabular-nums text-gray-700" aria-live="polite">{Math.round(zoom * 100)}%</span>
          <Button type="button" aria-label="Phóng to ảnh" title="Phóng to (+)" disabled={zoom >= maxZoom} className={iconButton} onClick={() => changeZoom(zoom + zoomStep)}><ZoomIn aria-hidden="true" /></Button>
          <Button type="button" aria-label="Đặt lại kích thước và hướng ảnh" title="Đặt lại ảnh (0)" disabled={zoom === 1 && rotation === 0} className={`${iconButton} border-transparent`} onClick={reset}><RotateCcw aria-hidden="true" /></Button>
          <Button type="button" aria-label="Xoay ảnh sang phải 90 độ" title="Xoay ảnh 90° (R)" className={iconButton} onClick={rotate}><RotateCw aria-hidden="true" /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {status === "loaded" ? (
            <a href={src} download={filename} aria-label="Tải ảnh xuống" title="Tải ảnh xuống" className={iconButton}><Download aria-hidden="true" className="size-4" /></a>
          ) : (
            <Button type="button" aria-label="Tải ảnh xuống" disabled className={iconButton}><Download aria-hidden="true" /></Button>
          )}
          {actions}
        </div>
      </div>
      <div
        ref={viewport}
        role="region"
        aria-label="Khung xem ảnh, kéo để di chuyển khi đã phóng to"
        className={`relative min-h-0 overflow-auto overscroll-contain rounded-md bg-black/5 ${zoom > 1 ? "cursor-grab touch-none select-none active:cursor-grabbing" : ""}`}
        onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest("button")) changeZoom(zoom === 1 ? 2 : 1); }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onLostPointerCapture={() => { drag.current = null; }}
      >
        <div className="relative grid min-h-full min-w-full place-items-center overflow-hidden" style={{ width: Math.max(viewportSize.width, turned ? height : width), height: Math.max(viewportSize.height, turned ? width : height) }}>
          {status !== "error" && (
            <Image key={attempt} src={src} alt={title} unoptimized loading="eager" draggable={false} width={1} height={1}
              className="pointer-events-none absolute top-1/2 left-1/2 max-w-none"
              style={{ width, height, transform: `translate(-50%, -50%) rotate(${rotation}deg)`, visibility: status === "loaded" ? "visible" : "hidden" }}
              onLoad={(event) => { setImageSize({ width: event.currentTarget.naturalWidth, height: event.currentTarget.naturalHeight }); setStatus("loaded"); }}
              onError={() => setStatus("error")}
            />
          )}
          {status === "loading" && <p role="status" className="flex items-center gap-2 text-sm text-gray-600"><Loader2 aria-hidden="true" className="size-4 animate-spin" /> Đang tải ảnh…</p>}
          {status === "error" && (
            <div role="alert" className="flex flex-wrap items-center justify-center gap-2 p-3 text-sm text-gray-700">
              <span>Không thể tải ảnh.</span>
              <Button type="button" className="h-8" onClick={() => { setStatus("loading"); setAttempt((value) => value + 1); }}>Thử lại</Button>
            </div>
          )}
        </div>
      </div>
    </Dialog.Content>
  );
}
