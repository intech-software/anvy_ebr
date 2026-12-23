"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changeNetwork } from "./actions";

type Range = { id: number; name: string; cidr: string };
type NetworkData = {
  ip: string | null;
  ranges: Range[];
  users: { id: number; username: string; name: string | null; ipRestricted: boolean }[];
};

export function NetworkPanel({ data }: { data: NetworkData }) {
  const [editing, setEditing] = useState<Range>();
  const [query, setQuery] = useState("");
  const [pending, start] = useTransition();
  const users = data.users.filter(user =>
    [user.name, user.username].some(value => value?.toLowerCase().includes(query.trim().toLowerCase()))
  );

  function save(change: Record<string, unknown>, form?: HTMLFormElement) {
    start(async () => {
      const error = await changeNetwork(change);
      if (error) {
        toast.error(error);
        return;
      }
      if (form || change.id === editing?.id && change.action === "delete") {
        form?.reset();
        setEditing(undefined);
      }
      toast.success("Đã lưu cài đặt IP.");
    });
  }

  return (
    <div className="h-full overflow-y-auto p-3 text-sm">
      <div className="mx-auto max-w-4xl space-y-4">
        <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <header className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">IP truy cập</h2>
            <span className="text-gray-600">IP hiện tại <strong>{data.ip ?? "Chưa xác định"}</strong></span>
          </header>
          <form key={editing?.id ?? "new"} className="flex flex-wrap items-end gap-3" onSubmit={event => {
            event.preventDefault();
            const form = event.currentTarget;
            const fields = new FormData(form);
            save({action: "save", id: editing?.id, name: fields.get("name"), cidr: fields.get("cidr")}, form);
          }}>
            <label className="min-w-40 flex-1 space-y-1 font-medium">Tên mạng
              <Input name="name" required maxLength={191} placeholder="Nhà máy" defaultValue={editing?.name} />
            </label>
            <label className="min-w-52 flex-1 space-y-1 font-medium">Địa chỉ IP hoặc CIDR
              <Input name="cidr" required maxLength={64} placeholder="192.168.1.0/24" defaultValue={editing?.cidr} />
            </label>
            {editing && <button type="button" className="h-9 px-2" onClick={() => setEditing(undefined)}>Hủy</button>}
            <Button disabled={pending} type="submit">{editing ? "Lưu" : "Thêm IP"}</Button>
          </form>
          {!data.ranges.length && <p className="rounded-md bg-amber-50 p-3 text-amber-900">Danh sách trống. Tài khoản bật giới hạn sẽ bị chặn trên mọi mạng.</p>}
          <ul className="divide-y divide-gray-200">
            {data.ranges.map(range => (
              <li key={range.id} className="flex flex-wrap items-center gap-3 py-2">
                <div className="min-w-32 flex-1 wrap-anywhere">
                  <p className="font-medium">{range.name}</p>
                  <code className="text-gray-600">{range.cidr}</code>
                </div>
                <button disabled={pending} className="p-2 text-blue-700" onClick={() => setEditing(range)}>Sửa</button>
                <button disabled={pending} className="p-2 text-red-700" onClick={() => {
                  if (window.confirm(`Xóa ${range.name} (${range.cidr}) khỏi danh sách IP được phép?`)) {
                    save({action:"delete", id:range.id});
                  }
                }}>Xóa</button>
              </li>
            ))}
          </ul>
        </section>
        <section className="space-y-3 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold">Giới hạn theo người dùng</h2>
          <p className="text-gray-600">Người được chọn chỉ có thể truy cập Mã hàng và Lệnh sản xuất từ các IP trong danh sách trên.</p>
          <Input type="search" aria-label="Tìm người dùng" placeholder="Tìm theo họ tên hoặc tên đăng nhập" value={query} onChange={event => setQuery(event.target.value)} />
          {!users.length && <p>Không tìm thấy người dùng.</p>}
          <div className="divide-y divide-gray-200">
            {users.map(user => (
              <label key={user.id} className="flex cursor-pointer items-center justify-between gap-3 py-3">
                <span className="min-w-0 wrap-anywhere">
                  <strong>{user.name || user.username}</strong>
                  {user.name && <span className="block text-xs text-gray-600">{user.username}</span>}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  Giới hạn IP
                  <input type="checkbox" className="size-4 accent-blue-600" disabled={pending} checked={user.ipRestricted}
                    onChange={event => save({action:"policy", id:user.id, restricted:event.target.checked})} />
                </span>
              </label>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
