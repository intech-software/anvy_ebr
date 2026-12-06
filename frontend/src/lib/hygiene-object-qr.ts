const objectKeys = [
  "object_name", "room_or_equipment", "room", "phong", "phòng", "room_name", "room_code",
  "equipment", "equipment_name", "equipment_code", "thiet_bi", "thiết_bị", "device", "name", "code",
];

function findObject(entries: Array<[string, unknown]>) {
  const fields = new Map(entries.map(([key, value]) => [key.toLowerCase(), value]));
  for (const key of objectKeys) {
    const value = fields.get(key);
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number" && Number.isFinite(value)) return String(value);
  }
  return "";
}

export function readHygieneObjectQr(decodedText: string): { name: string; error?: never } | { error: string; name?: never } {
  const text = decodedText.trim();
  let name = text;

  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const data: unknown = JSON.parse(text);
      name = data && typeof data === "object" && !Array.isArray(data) ? findObject(Object.entries(data)) : "";
    } catch {
      name = "";
    }
  } else {
    let params: URLSearchParams;
    try {
      params = new URL(text).searchParams;
    } catch {
      params = new URLSearchParams(text);
    }
    name = findObject(Array.from(params.entries())) || text;
  }

  if (!name) return { error: "Không đọc được tên đối tượng từ mã QR." };
  if (/http/i.test(name) || name.includes("$")) return { error: "Mã QR cần chứa tên hoặc mã đối tượng hợp lệ." };
  if (name.length > 191) return { error: "Tên đối tượng từ mã QR vượt quá 191 ký tự." };
  return { name };
}
