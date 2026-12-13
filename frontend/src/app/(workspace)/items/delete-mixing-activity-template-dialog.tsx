"use client";

import { Trash2 } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertDialog } from "radix-ui";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { MixingActivityTemplate } from "@/lib/mixing-activity-templates";
import { deleteMixingActivityTemplate } from "./actions";

export function DeleteMixingActivityTemplateDialog({ itemId, itemCode, template, listPage }: {
  itemId: number;
  itemCode: string;
  template: MixingActivityTemplate;
  listPage?: number;
}) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const keyword = useSearchParams().get("q");

  function confirmDelete() {
    startTransition(async () => {
      try {
        const result = await deleteMixingActivityTemplate(itemId, template.id, listPage, keyword);
        if (typeof result === "string" && result) toast.error(result);
        else {
          toast.success("Đã xoá biểu mẫu pha chế.");
          setOpen(false);
          if (typeof result !== "string") router.push(result.href);
        }
      } catch {
        toast.error("Không thể xoá biểu mẫu pha chế. Vui lòng thử lại.");
      }
    });
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => {
      if (pending) return;
      setOpen(next);
    }}>
      <AlertDialog.Trigger asChild>
        <Button type="button" aria-label="Xóa biểu mẫu pha chế" title="Xóa biểu mẫu pha chế"
          className="size-8 bg-transparent p-0 text-red-700 hover:bg-red-50 has-[>svg]:px-0">
          <Trash2 aria-hidden="true" />
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md -translate-1/2 overflow-y-auto rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
          <AlertDialog.Title className="text-lg font-semibold">Xóa biểu mẫu pha chế</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm wrap-anywhere text-gray-600">
            Biểu mẫu phiên bản {template.version} của mã hàng {itemCode} sẽ bị xóa cùng các giai đoạn và bước tiến hành. Thao tác này không thể hoàn tác.
          </AlertDialog.Description>
          <p className="mt-4 rounded-md border border-gray-200 bg-gray-50 p-3 text-sm font-medium whitespace-pre-wrap wrap-anywhere">{template.description}</p>
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button type="button" disabled={pending} className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button>
            </AlertDialog.Cancel>
            <Button type="button" disabled={pending} onClick={confirmDelete} className="bg-red-600 text-white hover:bg-red-700">
              <Trash2 aria-hidden="true" />
              {pending ? "Đang xóa…" : "Xóa biểu mẫu"}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
