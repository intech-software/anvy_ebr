"use client";

import { Check, Loader2 } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { completeMixingRecord } from "./mixing-record-actions";

export function MixingRecordCompletion({ orderId, recordId, signer, signedAt, signedLabel }: {
  orderId: number;
  recordId: number;
  signer: string | null;
  signedAt: string | null;
  signedLabel: string | null;
}) {
  const [pending, startTransition] = useTransition();

  function sign() {
    startTransition(async () => {
      try {
        const error = await completeMixingRecord(orderId, recordId);
        if (error) toast.error(error);
        else toast.success("Đã ký hoàn thành phiếu pha chế.");
      } catch {
        toast.error("Không thể ký hoàn thành phiếu pha chế. Vui lòng thử lại.");
      }
    });
  }

  return (
    <footer aria-label="Ký xác nhận phiếu pha chế" className="mt-6 flex justify-end border-t border-gray-200 pt-4">
      <div className="max-w-full min-w-0 text-center sm:w-1/2">
        <Button type="button" aria-pressed={signedAt !== null} disabled={pending || signedAt !== null} onClick={sign}
          className="h-auto max-w-full gap-2 bg-transparent whitespace-normal text-gray-900 hover:bg-gray-100 disabled:opacity-100">
          {pending ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : (
            <span aria-hidden="true" className={`grid size-4 shrink-0 place-items-center rounded-sm border ${signedAt ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-600 bg-white"}`}>
              {signedAt && <Check className="size-3" strokeWidth={3} />}
            </span>
          )}
          Hoàn thành giai đoạn pha chế
        </Button>
        {signedAt && (
          <div role="status" className="mt-2 text-sm">
            <p className="font-semibold">{signer}</p>
            <time dateTime={signedAt} className="mt-1 block text-xs text-gray-600">{signedLabel}</time>
          </div>
        )}
      </div>
    </footer>
  );
}
