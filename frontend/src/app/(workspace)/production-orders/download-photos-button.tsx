"use client";

import { Download, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { orderActionClass } from "./order-action";

export function DownloadPhotosButton({ orderId, label }: { orderId: number; label: string }) {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    if (downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(`/api/production-orders/${orderId}/weighing-report`);
      if (!response.ok || !response.headers.get("content-type")?.startsWith("application/pdf")) {
        throw new Error("Không thể xuất PDF ảnh sản xuất.");
      }
      const blob = await response.blob();
      const link = document.createElement("a");
      link.download = response.headers.get("content-disposition")?.match(/filename="?([^";]+)"?/i)?.[1]
        ?? `anh-san-xuat-${orderId}.pdf`;
      link.href = URL.createObjectURL(blob);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      toast.success("Đã tải xuống PDF ảnh sản xuất.");
    } catch {
      toast.error("Không thể tải ảnh xuống. Vui lòng thử lại.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <button type="button" onClick={download} disabled={downloading} aria-busy={downloading}
      title={downloading ? "Đang tải xuống…" : "Xuất PDF ảnh của các mục được bật trong lệnh sản xuất"}
      className={`${orderActionClass} disabled:cursor-wait`}>
      <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white">
        {downloading
          ? <Loader2 aria-hidden="true" className="size-5 animate-spin" />
          : <Download aria-hidden="true" className="size-5" />}
      </span>
      {downloading ? "Đang tải xuống…" : label}
    </button>
  );
}
