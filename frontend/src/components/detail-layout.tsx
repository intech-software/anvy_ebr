"use client";

import type { ReactNode } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";

export function DetailLayout({ list, children }: { list: ReactNode; children: ReactNode }) {
  return (
    <Group
      orientation="horizontal"
      className="h-full max-lg:[&>#list-pane]:hidden! max-lg:[&>#detail-pane]:flex-1!"
    >
      <Panel id="list-pane" defaultSize="30%" minSize="24%" maxSize="45%">
        {list}
      </Panel>
      <Separator
        aria-label="Điều chỉnh chiều rộng danh sách"
        className="hidden w-px bg-gray-200 hover:bg-blue-400 focus-visible:outline-2 focus-visible:outline-blue-600 data-[separator=active]:bg-blue-500 lg:block"
      />
      <Panel id="detail-pane" defaultSize="70%">
        {children}
      </Panel>
    </Group>
  );
}
