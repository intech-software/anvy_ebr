import { cookies } from "next/headers";
import { accessTokenCookie, fetchBackend } from "@/lib/auth";

export async function GET(request: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const orderId = Number((await params).orderId);
  if (!Number.isInteger(orderId) || orderId < 1 || orderId > 2_147_483_647) return new Response(null, { status: 404 });
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) return new Response(null, { status: 401 });
  const response = await fetchBackend(`/audit-logs/production-orders/${orderId}${new URL(request.url).search}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15_000)]),
  }).catch(() => null);
  return new Response(response?.body ?? null, {
    status: response?.status ?? 503,
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
  });
}
