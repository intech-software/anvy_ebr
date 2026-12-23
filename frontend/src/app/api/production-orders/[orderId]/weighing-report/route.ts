import { fetchProductionOrders } from "@/lib/production-orders";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const orderId = Number((await params).orderId);
  if (!Number.isInteger(orderId) || orderId < 1 || orderId > 2_147_483_647) {
    return new Response("Lệnh sản xuất không hợp lệ.", { status: 404 });
  }
  const response = await fetchProductionOrders(`/${orderId}/weighing-report.pdf`, {
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(10 * 60_000)]),
  });
  if (!response?.ok || !response.body) {
    return new Response("Không thể xuất PDF ảnh sản xuất.", { status: response?.status ?? 503 });
  }
  const headers = new Headers({
    "Content-Type": "application/pdf",
    "Content-Disposition": response.headers.get("Content-Disposition") ?? 'attachment; filename="anh-san-xuat.pdf"',
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  });
  const length = response.headers.get("Content-Length");
  if (length) headers.set("Content-Length", length);
  return new Response(response.body, { headers });
}
