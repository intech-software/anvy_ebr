import { z } from "zod";
import { fetchProductionOrders } from "@/lib/production-orders";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const orderId = z.coerce.number().int().min(1).max(2_147_483_647).safeParse((await params).orderId);
  if (!orderId.success) return new Response("Lệnh sản xuất không hợp lệ.", { status: 404 });

  const response = await fetchProductionOrders(`/${orderId.data}/materials/template`, {
    signal: request.signal,
  });
  if (!response?.ok || !response.body) {
    return new Response("Không thể tải biểu mẫu Excel phiếu cân.", { status: response?.status ?? 503 });
  }
  return new Response(response.body, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": 'attachment; filename="mau-phieu-can.xlsx"',
      "X-Content-Type-Options": "nosniff",
    },
  });
}
