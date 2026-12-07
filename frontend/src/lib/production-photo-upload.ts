import { cookies } from "next/headers";
import { fetchBackend, accessTokenCookie } from "@/lib/auth";

export async function forwardProductionPhotoUpload(request: Request, path: string) {
  const token = (await cookies()).get(accessTokenCookie)?.value;
  if (!token) return new Response(null, { status: 401 });
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return new Response(null, { status: 403 });

  const contentType = request.headers.get("content-type");
  if (!request.body || !contentType?.startsWith("multipart/form-data;")) {
    return Response.json({ message: "Yêu cầu tải ảnh không hợp lệ." }, { status: 400 });
  }

  const upload: RequestInit & { duplex: "half" } = {
    method: request.method,
    body: request.body,
    duplex: "half",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": contentType },
    signal: AbortSignal.any([request.signal, AbortSignal.timeout(15 * 60_000)]),
    redirect: "error",
  };
  const response = await fetchBackend(path, upload).catch(() => null);
  if (!response) return Response.json({ message: "Không thể gửi dữ liệu đến máy chủ. Vui lòng thử lại." }, { status: 502 });
  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "private, no-store" },
  });
}
