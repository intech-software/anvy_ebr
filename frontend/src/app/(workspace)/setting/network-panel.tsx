"use client";

import { Dialog, Switch } from "radix-ui";
import { Globe, Network, Pencil, Plus, Search, Trash2, TriangleAlert, Users, X } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import { changeNetwork } from "./actions";

type Range = { id: number; name: string; cidr: string };
type NetworkData = {
  ip: string | null;
  ranges: Range[];
  users: { id: number; username: string; name: string | null; ipRestricted: boolean }[];
};
type NetworkDialog = { action: "save"; range?: Range } | { action: "delete"; range: Range };

const panel = "flex min-h-0 min-w-0 flex-col rounded-lg border border-gray-200 bg-white";
const row = "flex items-center gap-3 px-4 py-3 hover:bg-gray-50";
const iconButton = "grid size-9 shrink-0 place-items-center rounded-md text-gray-500 focus-visible:outline-blue-600";

export function NetworkPanel({ data }: { data: NetworkData }) {
  const [dialog, setDialog] = useState<NetworkDialog>();
  const [query, setQuery] = useState("");
  const [restrictedOnly, setRestrictedOnly] = useState(false);
  const [pending, start] = useTransition();
  const restrictedCount = data.users.filter(user => user.ipRestricted).length;
  const keyword = query.trim().toLowerCase();
  const users = data.users.filter(user =>
    (!restrictedOnly || user.ipRestricted) &&
    [user.name, user.username].some(value => value?.toLowerCase().includes(keyword))
  );
  const ip = data.ip?.replace(/^::ffff:(?=\d+\.)/i, "");

  function save(change: Parameters<typeof changeNetwork>[0]) {
    start(async () => {
      const error = await changeNetwork(change).catch(() => "Không thể lưu cài đặt IP. Vui lòng thử lại.");
      if (error) {
        toast.error(error);
        return;
      }
      setDialog(undefined);
      toast.success("Đã lưu cài đặt IP.");
    });
  }

  return (
    <div className="@container h-full overflow-auto p-2 text-sm text-gray-900">
      <div className="grid gap-2 @min-[54rem]:h-full @min-[54rem]:grid-cols-[2fr_3fr] @min-[54rem]:grid-rows-1">
        <section className={panel} aria-label="Mạng được phép">
          <header className="space-y-3 border-b border-gray-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold">
                <Network className="size-4 text-blue-600" /> Mạng được phép
                <span className="rounded bg-gray-100 px-1.5 text-xs leading-5 text-gray-600">{data.ranges.length}</span>
              </h2>
              <Button disabled={pending} onClick={() => setDialog({ action: "save" })}><Plus />Thêm IP</Button>
            </div>
            <div className="flex items-center gap-2 rounded-md bg-blue-50 px-3 py-2.5 text-blue-900">
              <Globe className="size-4 shrink-0" />
              <div className="flex min-w-0 flex-wrap gap-x-2">
                IP hiện tại
                <strong className="font-mono break-all">{ip || "Chưa xác định"}</strong>
              </div>
            </div>
          </header>
          {!data.ranges.length && (
            <div className="m-4 flex items-start gap-2 rounded-md bg-amber-50 p-3 text-amber-900">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              <p><strong className="mb-1 block">Chưa có mạng được phép</strong>
                Tài khoản bật giới hạn IP sẽ không thể truy cập Mã hàng và Lệnh sản xuất từ bất kỳ mạng nào.</p>
            </div>
          )}
          <ul className="min-h-0 divide-y divide-gray-100 overflow-auto">
            {data.ranges.map(range => (
              <li key={range.id} className={row}>
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600"><Network className="size-4" /></span>
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p className="font-semibold">{range.name}</p>
                  <code className="text-xs text-gray-600">{range.cidr}</code>
                </div>
                <div className="flex">
                  <button disabled={pending} title="Sửa mạng" aria-label={`Sửa mạng ${range.name}`} className={`${iconButton} hover:bg-blue-50 hover:text-blue-700`} onClick={() => setDialog({ action: "save", range })}><Pencil className="size-4" /></button>
                  <button disabled={pending} title="Xóa mạng" aria-label={`Xóa mạng ${range.name}`} className={`${iconButton} hover:bg-red-50 hover:text-red-700`} onClick={() => setDialog({ action: "delete", range })}><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={panel} aria-label="Giới hạn theo người dùng">
          <header className="space-y-3 border-b border-gray-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-semibold"><Users className="size-4 text-blue-600" />Giới hạn theo người dùng</h2>
              <span className="text-xs text-gray-600">{restrictedCount}/{data.users.length} tài khoản đang giới hạn</span>
            </div>
            <p className="text-sm text-gray-600">Khi bật giới hạn IP, người dùng chỉ có thể truy cập Mã hàng và Lệnh sản xuất từ các mạng được phép.</p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative min-w-0 flex-[1_1_14rem]">
                <Search className="absolute top-2.5 left-3 size-4 text-gray-400" />
                <Input type="search" className="pl-9" aria-label="Tìm người dùng" placeholder="Họ tên hoặc tên đăng nhập" value={query} onChange={event => setQuery(event.target.value)} />
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" className="size-4 accent-blue-600" checked={restrictedOnly} onChange={event => setRestrictedOnly(event.target.checked)} />
                Chỉ hiện tài khoản bị giới hạn
              </label>
            </div>
          </header>
          <ul className="min-h-0 divide-y divide-gray-100 overflow-auto">
            {!users.length && <li className="p-6 text-center text-gray-500">Không có người dùng phù hợp.</li>}
            {users.map(user => (
              <li key={user.id} className={row}>
                <UserAvatar user={{ ...user, avatar: null }} className="size-9 text-xs" />
                <div className="min-w-0 flex-1 wrap-anywhere">
                  <p className="font-semibold">{user.name || user.username}</p>
                  {user.name && <p className="text-xs text-gray-600">{user.username}</p>}
                </div>
                <span className={`hidden text-xs @min-[30rem]:block ${user.ipRestricted ? "font-medium text-blue-700" : "text-gray-500"}`}>
                  {user.ipRestricted ? "Giới hạn IP" : "Không giới hạn"}
                </span>
                <Switch.Root aria-label={`Giới hạn IP cho ${user.username}`} disabled={pending} checked={user.ipRestricted}
                  onCheckedChange={restricted => save({ action: "policy", id: user.id, restricted })}
                  className="h-6 w-11 shrink-0 rounded-full bg-gray-300 p-0.5 transition-colors focus-visible:outline-blue-600 disabled:opacity-60 data-[state=checked]:bg-blue-600">
                  <Switch.Thumb className="block size-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5" />
                </Switch.Root>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <Dialog.Root open={!!dialog} onOpenChange={open => { if (!open && !pending) setDialog(undefined); }}>
        {dialog && (
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/40" />
            <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-xl bg-white p-5 text-sm shadow-xl">
              <div className="mb-4 flex items-center justify-between">
                <Dialog.Title className="text-lg font-semibold">
                  {dialog.action === "delete" ? "Xóa mạng được phép?" : dialog.range ? "Sửa IP truy cập" : "Thêm IP truy cập"}
                </Dialog.Title>
                <Dialog.Close disabled={pending} className={iconButton} aria-label="Đóng"><X className="size-5" /></Dialog.Close>
              </div>
              <form className="space-y-4" onSubmit={event => {
                event.preventDefault();
                if (pending) return;
                if (dialog.action === "delete") {
                  save({ action: "delete", id: dialog.range.id });
                } else {
                  const fields = new FormData(event.currentTarget);
                  save({ action: "save", id: dialog.range?.id, name: fields.get("name"), cidr: fields.get("cidr") });
                }
              }}>
                {dialog.action === "delete" ? (
                  <Dialog.Description className="wrap-anywhere text-gray-600">
                    Xóa <strong>{dialog.range.name}</strong> ({dialog.range.cidr}) khỏi danh sách mạng được phép?
                    {data.ranges.length === 1 && <span className="mt-3 block font-medium text-amber-800">Đây là mạng cuối cùng. Tài khoản bật giới hạn IP sẽ bị chặn trên mọi mạng.</span>}
                  </Dialog.Description>
                ) : (
                  <>
                    <Dialog.Description className="text-gray-600">Cho phép truy cập từ một địa chỉ IP hoặc một dải mạng IPv4/IPv6.</Dialog.Description>
                    <label className="block space-y-1.5">
                      <span className="font-medium">Tên mạng</span>
                      <Input name="name" required maxLength={191} placeholder="Nhà máy" defaultValue={dialog.range?.name} />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="font-medium">Địa chỉ IP hoặc CIDR</span>
                      <Input name="cidr" required maxLength={64} placeholder="192.168.1.10 hoặc 192.168.1.0/24" defaultValue={dialog.range?.cidr} />
                    </label>
                  </>
                )}
                <div className="flex justify-end gap-2 pt-2">
                  <Dialog.Close asChild><Button disabled={pending} type="button" className="border border-gray-200 bg-white text-gray-700 hover:bg-gray-50">Hủy</Button></Dialog.Close>
                  <Button type="submit" disabled={pending} className={dialog.action === "delete" ? "bg-red-600 hover:bg-red-700" : undefined}>
                    {pending ? "Đang lưu…" : dialog.action === "delete" ? "Xóa mạng" : dialog.range ? "Lưu thay đổi" : "Thêm IP"}
                  </Button>
                </div>
              </form>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </div>
  );
}
