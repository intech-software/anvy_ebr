import { mixingRecordId, mixingStepPhotosPath } from "@/lib/mixing-records";
import { forwardProductionPhotoUpload } from "@/lib/production-photo-upload";
import { fetchProductionOrders } from "@/lib/production-orders";

type Context = { params: Promise<{ orderId: string; recordId: string; stepId: string; photo?: string[] }> };

function photoPath(orderId: string, recordId: string, stepId: string) {
  const ids = [orderId, recordId, stepId].map(Number);
  if (ids.some((id) => !mixingRecordId.safeParse(id).success)) return;
  return mixingStepPhotosPath(ids[0], ids[1], ids[2]);
}

export async function POST(request: Request, { params }: Context) {
  const { orderId, recordId, stepId, photo } = await params;
  const path = photoPath(orderId, recordId, stepId);
  if (!path || photo?.length) return new Response(null, { status: 404 });
  return forwardProductionPhotoUpload(request, `/production-orders${path}`);
}

export async function GET(request: Request, { params }: Context) {
  const { orderId, recordId, stepId, photo } = await params;
  const path = photoPath(orderId, recordId, stepId);
  const id = mixingRecordId.safeParse(Number(photo?.[0])).data;
  if (!path || photo?.length !== 1 || id === undefined) return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams.get("size") === "thumbnail" ? "?size=thumbnail" : "";
  const response = await fetchProductionOrders(`${path}/${id}${query}`, { signal: AbortSignal.timeout(30_000) });
  if (!response?.ok || !response.body) return new Response(null, { status: response?.status ?? 503 });
  return new Response(response.body, { headers: {
    "Content-Type": response.headers.get("Content-Type") ?? "image/webp",
    "Content-Disposition": response.headers.get("Content-Disposition") ?? "inline",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  } });
}
