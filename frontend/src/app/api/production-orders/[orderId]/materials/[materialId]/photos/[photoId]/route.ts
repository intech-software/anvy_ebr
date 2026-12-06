import { fetchProductionOrders } from "@/lib/production-orders";
import { weighingPhotosPath } from "@/lib/weighing-photos";

export async function GET(_request: Request, { params }: { params: Promise<{ orderId: string; materialId: string; photoId: string }> }) {
  const { orderId, materialId, photoId } = await params;
  const ids = [orderId, materialId, photoId].map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    return new Response(null, { status: 404 });
  }
  const response = await fetchProductionOrders(`${weighingPhotosPath(ids[0], ids[1])}/${ids[2]}`);
  if (!response?.ok || !response.body) return new Response(null, { status: response?.status ?? 503 });
  return new Response(response.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
