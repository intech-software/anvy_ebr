"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { ClipboardCheck, SquarePen, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { hygieneStatuses, hygieneTypes, type HygieneCheck } from "@/lib/hygiene-checks";
import { CheckPhotos, ProductionCheckForm, dateTime } from "./production-check-form";
import { inlineTableClass } from "./inline-table";

export function HygieneCheckDialog({ orderId, check }: { orderId: number; check?: HygieneCheck }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {check ? (
          <Button type="button" className="h-8 px-3 text-xs" aria-label={`Sửa kiểm tra vệ sinh của ${check.object_name}`}>
            <SquarePen aria-hidden="true" className="size-3.5" />
            Sửa
          </Button>
        ) : (
          <button type="button" className="inline-flex flex-col items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-gray-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600">
            <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><ClipboardCheck aria-hidden="true" className="size-5" /></span>
            Kiểm tra vệ sinh
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <ProductionCheckForm orderId={orderId} check={check} onSaved={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function HygieneCheckDetail({ orderId, check, closeHref, readOnly }: { orderId: number; check?: HygieneCheck; closeHref: string; readOnly: boolean }) {
  return (
    <article aria-labelledby="hygiene-check-detail-title" className="mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-4">
        <h2 id="hygiene-check-detail-title" className="text-xl font-bold text-blue-600 sm:text-2xl">
          {check ? `Kiểm tra vệ sinh #${check.id}` : "Kiểm tra vệ sinh"}
        </h2>
        <div className="flex items-center gap-2">
          {check && !readOnly && <HygieneCheckDialog orderId={orderId} check={check} />}
          <Link href={closeHref} aria-label="Đóng chi tiết kiểm tra vệ sinh" title="Đóng chi tiết kiểm tra vệ sinh" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
            <X aria-hidden="true" size={16} />
          </Link>
        </div>
      </header>
      {check ? (
        <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-3 gap-y-4 pt-4 text-sm md:grid-cols-[minmax(0,13.75rem)_minmax(0,1fr)] [&_dd]:wrap-anywhere [&_dt]:font-semibold [&_dt]:text-gray-600">
          <dt>Tên đối tượng</dt><dd>{check.object_name}</dd>
          <dt>Loại vệ sinh</dt><dd>{hygieneTypes[check.cleaning_type]}</dd>
          <dt>Trạng thái vệ sinh</dt><dd>{hygieneStatuses[check.status]}</dd>
          <dt>Hình ảnh</dt><dd><CheckPhotos orderId={orderId} check={check} /></dd>
          <dt>Người kiểm tra</dt><dd>{check.checker_name}</dd>
          <dt>Thời điểm tạo</dt><dd><time dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time></dd>
        </dl>
      ) : <p role="alert" className="mt-4 rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">Không thể tải chi tiết kiểm tra vệ sinh.</p>}
    </article>
  );
}

export function InlineHygieneChecks({ orderId, checks, orderHref }: { orderId: number; checks: HygieneCheck[] | undefined; orderHref: string }) {
  const router = useRouter();
  return (
    <section aria-labelledby="hygiene-checks-title" className="mx-auto mt-4 w-full max-w-4xl min-w-0 rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <div className="mb-4 flex items-center gap-3">
        <h2 id="hygiene-checks-title" className="text-sm font-semibold">Kiểm tra vệ sinh</h2>
        {checks && <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700">{checks.length}</span>}
      </div>
      {!checks?.length ? (
        <p role={checks ? undefined : "alert"} className="rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">{checks ? "Chưa có dữ liệu kiểm tra vệ sinh." : "Không thể tải dữ liệu kiểm tra vệ sinh."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-label="Các lần kiểm tra vệ sinh" className={`${inlineTableClass} min-w-[560px]`}>
            <thead><tr>
              {["Tên đối tượng", "Loại vệ sinh", "Trạng thái vệ sinh", "Hình ảnh", "Người kiểm tra"].map((label) => <th key={label} scope="col">{label}</th>)}
            </tr></thead>
            <tbody>{checks.map((check) => {
              const href = `${orderHref}&hygieneCheck=${check.id}`;
              return (
                <tr key={check.id} className="cursor-pointer"
                  onClick={(event) => {
                    if (event.target instanceof Element && !event.target.closest("a, button, [role='dialog']")) router.push(href);
                  }}>
                  <td className="min-w-32 wrap-anywhere">
                    <Link href={href} className="rounded-sm focus-visible:outline-2 focus-visible:outline-current">{check.object_name}</Link>
                  </td>
                  <td className="whitespace-nowrap">{hygieneTypes[check.cleaning_type]}</td>
                  <td>{hygieneStatuses[check.status]}</td>
                  <td><CheckPhotos orderId={orderId} check={check} compact /></td>
                  <td className="min-w-24 wrap-anywhere">{check.checker_name}</td>
                </tr>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
