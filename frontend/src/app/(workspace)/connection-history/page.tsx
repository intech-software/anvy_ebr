import { menuKeyword, menuSearch } from "@/lib/menu-search";
import { ConnectionHistory } from "./connection-history";

export default async function ConnectionHistoryPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  return <ConnectionHistory keyword={menuKeyword(q, menuSearch["/connection-history"].limit)} />;
}
