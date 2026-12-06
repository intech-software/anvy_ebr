import { cookies } from "next/headers";
import { fetchBackend, sessionCookie } from "@/lib/auth";
import { weighingPhotosPath } from "@/lib/weighing-photos";

export async function POST(request: Request, { params }: { params: Promise<{ orderId: string; materialId: string }> }) {
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return new Response(null, { status: 401 });
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return new Response(null, { status: 403 });

  const { orderId, materialId } = await params;
  const ids = [orderId, materialId].map(Number);
  if (ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)) {
    return new Response(null, { status: 404 });
  }
  const contentType = request.headers.get("content-type");
  if (!request.body || !contentType?.startsWith("multipart/form-data;")) {
    return Response.json({ message: "Yêu cầu tải ảnh không hợp lệ." }, { status: 400 });
  }

  // Forward multipart data without buffering it or using the Server Action body limit.
  const upload: RequestInit & { duplex: "half" } = {
    method: "POST",
    body: request.body,
    duplex: "half",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": contentType },
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15 * 60_000)]),
    redirect: "error",
  };
  const response = await fetchBackend(`/production-orders${weighingPhotosPath(ids[0], ids[1])}`, upload).catch(() => null);
  if (!response) return Response.json({ message: "Không thể gửi ảnh cân đến máy chủ. Vui lòng thử lại." }, { status: 502 });
  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "private, no-store" },
  });
}
