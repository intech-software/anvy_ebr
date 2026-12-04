"use client";

import type { ReactNode } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";

export function ItemDetailLayout({ list, children }: { list: ReactNode; children: ReactNode }) {
  return (
    <Group
      orientation="horizontal"
      className="h-full max-lg:[&>#item-list-pane]:hidden! max-lg:[&>#item-detail-pane]:flex-1!"
    >
      <Panel id="item-list-pane" defaultSize="30%" minSize="24%" maxSize="45%">
        {list}
      </Panel>
      <Separator
        aria-label="Điều chỉnh chiều rộng danh mục"
        className="hidden w-px bg-gray-200 hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600 data-[separator=active]:bg-blue-500 lg:block"
      />
      <Panel id="item-detail-pane" defaultSize="70%">
        {children}
      </Panel>
    </Group>
  );
}
