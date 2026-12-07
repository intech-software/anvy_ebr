"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { Download, FileText, MoreVertical, SquarePen } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

const menuItem = "flex cursor-pointer items-center gap-2 rounded-sm px-2.5 py-2 text-sm outline-none data-highlighted:bg-gray-100";

export function OrderRowMenu({ batchNumber, editHref, materialsHref, reportHref }: {
  batchNumber: string;
  editHref: string;
  materialsHref: string;
  reportHref: string;
}) {
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger asChild>
        <Button type="button" aria-label={`Thao tác lô ${batchNumber}`} title="Thao tác lô"
          className="size-8 bg-transparent p-0 text-gray-700 hover:bg-gray-200/70 has-[>svg]:px-0">
          <MoreVertical aria-hidden="true" className="size-4" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={5} className="z-30 min-w-44 rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
          <Dropdown.Item asChild>
            <Link href={editHref} scroll={false} className={menuItem}><SquarePen aria-hidden="true" className="size-4 text-blue-600" />Sửa lệnh sản xuất</Link>
          </Dropdown.Item>
          <Dropdown.Item asChild>
            <Link href={materialsHref} scroll={false} className={menuItem}><FileText aria-hidden="true" className="size-4 text-blue-600" />Chụp ảnh cân</Link>
          </Dropdown.Item>
          <Dropdown.Item asChild>
            <a href={reportHref} download className={menuItem}><Download aria-hidden="true" className="size-4 text-blue-600" />Xuất PDF ảnh cân</a>
          </Dropdown.Item>
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}
