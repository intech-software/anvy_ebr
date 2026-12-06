import { fetchItems } from "@/lib/items";

export async function GET() {
  const response = await fetchItems("/template");
  if (!response?.ok || !response.body) {
    return new Response("Không thể tải mẫu Excel.", { status: response?.status ?? 503 });
  }
  return new Response(response.body, {
    headers: {
      "Cache-Control": "no-store",
      "Content-Type": response.headers.get("Content-Type") ?? "application/octet-stream",
      "Content-Disposition": 'attachment; filename="mau-danh-muc-hang-hoa.xlsx"',
    },
  });
}
