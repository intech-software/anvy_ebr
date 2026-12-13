import { ChevronRight, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function SettingsDirectory({ list, detail }: { list: ReactNode; detail?: ReactNode }) {
  return (
    <div className={`grid h-full min-h-0 gap-2 ${detail ? "lg:grid-cols-[minmax(280px,30%)_minmax(0,1fr)]" : ""}`}>
      <div className={`min-h-0 min-w-0 ${detail ? "hidden lg:block" : ""}`}>{list}</div>
      {detail && <section className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white">{detail}</section>}
    </div>
  );
}

export function SettingsDirectoryItem({ href, selected, children }: { href: string; selected: boolean; children: ReactNode }) {
  return (
    <Link href={href} scroll={false} aria-current={selected ? "page" : undefined} className={`flex min-h-14 items-center gap-3 rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 ${selected ? "border-blue-200 bg-blue-50 text-blue-950" : "border-transparent border-b-gray-100 hover:bg-slate-50"}`}>
      {children}
    </Link>
  );
}

export function SettingsDetailHeader({ title, item, listHref, children }: {
  title: string;
  item?: string;
  listHref: string;
  children?: ReactNode;
}) {
  return (
    <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gray-200 px-3 py-2 sm:px-4">
      <nav aria-label={`Chi tiết ${title.toLocaleLowerCase("vi")}`} className="flex min-w-0 items-center gap-2 text-sm">
        <Link href={listHref} scroll={false} className="shrink-0 font-medium text-blue-700 hover:underline">{title}</Link>
        {item && <><ChevronRight aria-hidden="true" className="size-4 shrink-0 text-gray-500" /><span className="truncate" aria-current="page">{item}</span></>}
      </nav>
      <div className="flex shrink-0 items-center gap-2">
        {children}
        <Link href={listHref} scroll={false} aria-label="Đóng chi tiết" title="Đóng chi tiết" className="grid size-9 place-items-center rounded-md text-gray-600 hover:bg-gray-100 focus-visible:outline-2">
          <X aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </header>
  );
}
