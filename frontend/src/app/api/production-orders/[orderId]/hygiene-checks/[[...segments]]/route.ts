import { fetchProductionOrders } from "@/lib/production-orders";
import { hygieneChecksPath, hygieneIdSchema } from "@/lib/hygiene-checks";
import { forwardProductionPhotoUpload } from "@/lib/production-photo-upload";

type Context = { params: Promise<{ orderId: string; segments?: string[] }> };

export async function POST(request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = hygieneIdSchema.safeParse(Number(orderId));
  if (!order.success || segments?.length) return new Response(null, { status: 404 });
  return forwardProductionPhotoUpload(request, `/production-orders${hygieneChecksPath(order.data)}`);
}

export async function PATCH(request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = hygieneIdSchema.safeParse(Number(orderId));
  const check = hygieneIdSchema.safeParse(Number(segments?.[0]));
  if (!order.success || !check.success || segments?.length !== 1) return new Response(null, { status: 404 });
  return forwardProductionPhotoUpload(request, `/production-orders${hygieneChecksPath(order.data)}/${check.data}`);
}

export async function GET(_request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = hygieneIdSchema.safeParse(Number(orderId));
  const check = hygieneIdSchema.safeParse(Number(segments?.[0]));
  const photo = hygieneIdSchema.safeParse(Number(segments?.[2]));
  if (!order.success || !check.success || !photo.success || segments?.length !== 3 || segments[1] !== "photos") return new Response(null, { status: 404 });
  const response = await fetchProductionOrders(`${hygieneChecksPath(order.data)}/${check.data}/photos/${photo.data}`);
  if (!response?.ok || !response.body) return new Response(null, { status: response?.status ?? 503 });
  return new Response(response.body, {
    headers: { "Content-Type": "image/webp", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
