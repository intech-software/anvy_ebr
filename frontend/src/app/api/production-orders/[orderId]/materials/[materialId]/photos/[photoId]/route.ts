import { fetchProductionOrders } from "@/lib/production-orders";
import { weighingPhotosPath } from "@/lib/weighing-photos";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string; materialId: string; photoId: string }> }) {
  const { orderId, materialId, photoId } = await params;
  const ids = [orderId, materialId, photoId].map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    return new Response(null, { status: 404 });
  }
  const query = new URL(request.url).searchParams.get("size") === "thumbnail" ? "?size=thumbnail" : "";
  const response = await fetchProductionOrders(`${weighingPhotosPath(ids[0], ids[1])}/${ids[2]}${query}`, { signal: AbortSignal.timeout(30_000) });
  if (!response?.ok || !response.body) return new Response(null, { status: response?.status ?? 503 });
  return new Response(response.body, {
    headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "image/webp",
      "Content-Disposition": response.headers.get("Content-Disposition") ?? "inline",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
