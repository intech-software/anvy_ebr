import { fetchProductionOrders } from "@/lib/production-orders";
import { appearanceChecksPath, appearanceIdSchema } from "@/lib/appearance-checks";
import { forwardProductionPhotoUpload } from "@/lib/production-photo-upload";

type Context = { params: Promise<{ orderId: string; segments?: string[] }> };

export async function POST(request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = appearanceIdSchema.safeParse(Number(orderId));
  if (!order.success || segments?.length) return new Response(null, { status: 404 });
  return forwardProductionPhotoUpload(request, `/production-orders${appearanceChecksPath(order.data)}`);
}

export async function PATCH(request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = appearanceIdSchema.safeParse(Number(orderId));
  const check = appearanceIdSchema.safeParse(Number(segments?.[0]));
  if (!order.success || !check.success || segments?.length !== 1) return new Response(null, { status: 404 });
  return forwardProductionPhotoUpload(request, `/production-orders${appearanceChecksPath(order.data)}/${check.data}`);
}

export async function GET(request: Request, { params }: Context) {
  const { orderId, segments } = await params;
  const order = appearanceIdSchema.safeParse(Number(orderId));
  const check = appearanceIdSchema.safeParse(Number(segments?.[0]));
  const photo = appearanceIdSchema.safeParse(Number(segments?.[2]));
  if (!order.success || !check.success || !photo.success || segments?.length !== 3 || segments[1] !== "photos") return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams.get("size") === "thumbnail" ? "?size=thumbnail" : "";
  const response = await fetchProductionOrders(`${appearanceChecksPath(order.data)}/${check.data}/photos/${photo.data}${query}`, { signal: AbortSignal.timeout(30_000) });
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
