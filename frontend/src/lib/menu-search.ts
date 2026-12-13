export const menuSearch = {
  "/": { parameter: "q", limit: 191 },
  "/items": { parameter: "q", limit: 191 },
  "/connection-history": { parameter: "q", limit: 100 },
  "/audit-logs": { parameter: "keyword", limit: 191 },
  "/setting": { parameter: "q", limit: 191 },
} as const;

export type SearchableMenu = keyof typeof menuSearch;

export function isSearchableMenu(path: string): path is SearchableMenu {
  return Object.hasOwn(menuSearch, path);
}

export function menuKeyword(value: unknown, limit = 191) {
  return typeof value === "string" ? value.normalize("NFC").trim().slice(0, limit) : "";
}
