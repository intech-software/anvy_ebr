import { forwardProductionPhotoUpload } from "@/lib/production-photo-upload";
import { weighingPhotosPath } from "@/lib/weighing-photos";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string; materialId: string }> }) {
  const { orderId, materialId } = await params;
  const ids = [orderId, materialId].map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    return new Response(null, { status: 404 });
  }
  return forwardProductionPhotoUpload(request, `/production-orders${weighingPhotosPath(ids[0], ids[1])}`);
}
