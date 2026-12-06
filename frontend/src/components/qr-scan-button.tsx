"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { Html5Qrcode } from "html5-qrcode";
import { QrCode, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

function cameraError(error: unknown) {
  const detail = error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (/NotAllowedError|Permission denied/i.test(detail)) return "Bạn chưa cấp quyền camera. Vui lòng cho phép camera trong trình duyệt.";
  if (/NotFoundError|DevicesNotFoundError/i.test(detail)) return "Không tìm thấy camera trên thiết bị.";
  if (/NotReadableError|TrackStartError/i.test(detail)) return "Không thể truy cập camera. Kiểm tra xem camera có đang được ứng dụng khác sử dụng không.";
  return "Không thể mở camera. Vui lòng kiểm tra quyền camera.";
}

export function QrScanButton({ title, disabled, onScan }: { title: string; disabled?: boolean; onScan: (decodedText: string) => void }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button type="button" disabled={disabled} aria-label="Quét QR" title="Quét QR" className="absolute top-1/2 right-1 size-8 -translate-y-1/2 bg-transparent p-0 text-gray-600 hover:bg-gray-100 hover:text-gray-900 has-[>svg]:px-0">
          <QrCode aria-hidden="true" className="size-4" />
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/45" />
        <ScannerContent title={title} close={close} onScan={onScan} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ScannerContent({ title, close, onScan }: { title: string; close: () => void; onScan: (decodedText: string) => void }) {
  const reader = useRef<HTMLDivElement>(null);
  const readerId = `qr-reader-${useId().replace(/[^\w-]/g, "")}`;
  const [state, setState] = useState({ status: "Đang mở camera…", error: "" });

  useEffect(() => {
    const element = reader.current;
    let active = true;
    let handled = false;
    let scanner: Html5Qrcode | undefined;

    async function start() {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import("html5-qrcode");
        if (!active || !element) return;
        if (!window.isSecureContext) {
          setState({ status: "", error: "Camera chỉ hoạt động trên HTTPS hoặc localhost." });
          return;
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          setState({ status: "", error: "Trình duyệt không hỗ trợ camera." });
          return;
        }

        scanner = new Html5Qrcode(readerId, { verbose: false, formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE] });
        await scanner.start({ facingMode: "environment" }, {
          fps: 15,
          qrbox: (width, height) => {
            const size = Math.floor(Math.min(240, width * 0.8, height * 0.8));
            return { width: size, height: size };
          },
        }, (text) => {
          if (!active || handled) return;
          handled = true;
          onScan(text);
          close();
        }, undefined);
        if (active) setState({ status: "", error: "" });
      } catch (error) {
        if (active) setState({ status: "", error: cameraError(error) });
      }
    }

    const started = start();
    return () => {
      active = false;
      void started.then(async () => {
        const video = element?.querySelector("video");
        try {
          if (scanner?.isScanning) await scanner.stop();
        } catch {
          const stream = video?.srcObject;
          if (stream instanceof MediaStream) stream.getTracks().forEach((track) => track.stop());
        }
      });
    };
  }, [close, onScan, readerId]);

  return (
    <Dialog.Content className="fixed top-1/2 left-1/2 z-[70] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
      <Dialog.Title className="pr-8 text-lg font-semibold">{title}</Dialog.Title>
      <Dialog.Description className="mt-1 text-sm text-gray-600">Đưa mã QR vào khung camera để tự động điền tên đối tượng.</Dialog.Description>
      <Dialog.Close asChild>
        <Button type="button" aria-label="Đóng máy quét QR" className="absolute top-3 right-3 size-8 bg-transparent p-0 text-gray-600 hover:bg-gray-100 has-[>svg]:px-0"><X aria-hidden="true" className="size-4" /></Button>
      </Dialog.Close>
      <div ref={reader} id={readerId} className="mt-4 min-h-[280px] overflow-hidden rounded-md border border-gray-200 bg-gray-50" />
      {state.status && <p role="status" className="mt-2 text-sm text-gray-600">{state.status}</p>}
      {state.error && <p role="alert" className="mt-2 text-sm text-red-700">{state.error}</p>}
    </Dialog.Content>
  );
}
