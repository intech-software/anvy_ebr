"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { mixingRecordId, mixingRecordSummary, mixingRecordsPath } from "@/lib/mixing-records";
import { fetchProductionOrders } from "@/lib/production-orders";

export async function createMixingRecord(orderId: number, templateId: number, submissionId: string) {
  if (!mixingRecordId.safeParse(orderId).success || !mixingRecordId.safeParse(templateId).success || !z.uuid().safeParse(submissionId).success)
    return { error: "Vui lòng chọn biểu mẫu pha chế." };
  const response = await fetchProductionOrders(mixingRecordsPath(orderId), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ template_id: templateId, submission_id: submissionId }),
    signal: AbortSignal.timeout(35_000),
  });
  const payload: unknown = await response?.json().catch(() => null);
  const record = mixingRecordSummary.safeParse(payload).data;
  if (response?.ok && record) return { id: record.id };
  return { error: z.object({ message: z.string() }).safeParse(payload).data?.message ?? "Không thể tạo phiếu pha chế. Vui lòng thử lại." };
}

export async function completeMixingRecord(orderId: number, recordId: number) {
  if (!mixingRecordId.safeParse(orderId).success || !mixingRecordId.safeParse(recordId).success) return "Không tìm thấy phiếu pha chế.";
  const response = await fetchProductionOrders(`${mixingRecordsPath(orderId)}/${recordId}/complete`, { method: "PATCH" });
  if (response?.status === 204) {
    refresh();
    return "";
  }
  const payload: unknown = await response?.json().catch(() => null);
  return z.object({ message: z.string() }).safeParse(payload).data?.message ?? "Không thể ký hoàn thành phiếu pha chế. Vui lòng thử lại.";
}

export async function deleteMixingRecord(orderId: number, recordId: number) {
  if (!mixingRecordId.safeParse(orderId).success || !mixingRecordId.safeParse(recordId).success)
    return "Không tìm thấy phiếu pha chế.";
  const response = await fetchProductionOrders(`${mixingRecordsPath(orderId)}/${recordId}`, { method: "DELETE" });
  if (response?.status === 204) {
    refresh();
    return "";
  }
  const payload: unknown = await response?.json().catch(() => null);
  return z.object({ message: z.string() }).safeParse(payload).data?.message ?? "Không thể xóa phiếu pha chế. Vui lòng thử lại.";
}
