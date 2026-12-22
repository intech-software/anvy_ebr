"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SquarePen, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { appearanceKinds, type AppearanceKind, appearanceStatuses, appearanceUnitKeys, appearanceUnits, type AppearanceCheck } from "@/lib/appearance-checks";
import { CheckPhotos, ProductionCheckForm, dateTime } from "./production-check-form";
import { appearanceIcons, orderActionClass } from "./order-action";
import { inlineTableClass } from "./inline-table";

export function AppearanceCheckDialog({ orderId, kind, check }: { orderId: number; kind: AppearanceKind; check?: AppearanceCheck }) {
  const Icon = appearanceIcons[kind];
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {check ? (
          <Button type="button" className="h-8 px-3 text-xs" aria-label={`Sửa kiểm tra ${appearanceKinds[kind].subject} #${check.id}`}>
            <SquarePen aria-hidden="true" className="size-3.5" />
            Sửa
          </Button>
        ) : (
          <button type="button" className={orderActionClass}>
            <span className="grid size-10 place-items-center rounded-full bg-blue-500 text-white"><Icon aria-hidden="true" className="size-5" /></span>
            {kind === "DATE_PRINT" ? "Theo dõi in date" : kind === "FILM_COATED_TABLET" ? "Cảm quan viên bao phim" : `Kiểm tra ${appearanceKinds[kind].subject}`}
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
        <ProductionCheckForm appearance={kind} orderId={orderId} check={check} onSaved={() => setOpen(false)} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Result({ value }: { value: AppearanceCheck["status"] }) {
  return (
    <span className={value === "PASS" ? undefined : value === "FAIL" ? "text-red-700" : "text-gray-500"}>
      {value ? appearanceStatuses[value] : "—"}
    </span>
  );
}

export function AppearanceCheckDetail({ orderId, orderCode, check, closeHref, readOnly }: {
  orderId: number;
  orderCode: string | null;
  check?: AppearanceCheck;
  closeHref: string;
  readOnly: boolean;
}) {
  const kind = check && appearanceKinds[check.kind];
  const datePrint = check?.kind === "DATE_PRINT";
  return (
    <article aria-labelledby="appearance-check-detail-title" className="mx-auto w-full max-w-4xl rounded-md border border-gray-200 bg-white p-4 text-sm shadow-md">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-3">
        <div>
          <h2 id="appearance-check-detail-title" className="text-lg font-semibold text-gray-900">
            {check ? `${datePrint ? "Theo dõi in date" : "Kiểm tra " + appearanceKinds[check.kind].subject} #${check.id}` : "Kiểm tra hình thức"}
          </h2>
          {check && <time className="mt-1 block text-gray-500" dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time>}
        </div>
        <div className="flex items-center gap-2">
          {check && !readOnly && <AppearanceCheckDialog orderId={orderId} kind={check.kind} check={check} />}
          <Link href={closeHref} aria-label="Đóng chi tiết kiểm tra hình thức" title="Đóng chi tiết kiểm tra hình thức" className="grid size-8 place-items-center rounded-md hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-blue-600">
            <X aria-hidden="true" size={16} />
          </Link>
        </div>
      </header>
      {check && kind ? (
        <dl className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-x-4 gap-y-4 pt-4 md:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] [&_dd]:wrap-anywhere [&_dt]:font-semibold [&_dt]:text-gray-600">
          <dt>Mã lệnh sản xuất</dt><dd>{orderCode || `#${orderId}`}</dd>
          {!datePrint && <>
            <dt>Dạng bào chế</dt><dd>{appearanceKinds[check.kind].label}</dd>
            <dt>Yêu cầu</dt>
            <dd className="whitespace-pre-wrap">{check.requirement ?? "—"}</dd>
          </>}
          {check.status ? (
            <div className="contents"><dt>Kết quả chung</dt><dd><Result value={check.status} /></dd></div>
          ) : appearanceUnits(check.kind, check).map(({ key, number }) => (
            <div key={key} className="contents">
              <dt>{kind.unit} {number}</dt><dd><Result value={check[key]} /></dd>
            </div>
          ))}
          <dt>Thời điểm kiểm tra</dt><dd><time dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time></dd>
          <dt>Cập nhật</dt><dd><time dateTime={check.updated_at}>{dateTime.format(new Date(check.updated_at))}</time></dd>
          <dt>Người nhập</dt><dd>{check.checker_name}</dd>
          <dt>{datePrint ? "Ảnh in date" : "Ảnh kiểm tra"}</dt>
          <dd>{check.photos.length > 0 ? <CheckPhotos orderId={orderId} check={check} /> : (
            <p className="rounded-md border border-dashed border-gray-200 p-4 text-center text-gray-500">Không có ảnh.</p>
          )}</dd>
        </dl>
      ) : (
        <p role="alert" className="mt-4 rounded-md border border-dashed border-gray-200 p-6 text-center text-gray-600">
          Không tìm thấy lần kiểm tra hình thức.
        </p>
      )}
    </article>
  );
}

export function InlineAppearanceChecks({ checks, orderHref, datePrint = false }: { checks?: AppearanceCheck[]; orderHref: string; datePrint?: boolean }) {
  const title = datePrint ? "Theo dõi in date" : "Kiểm tra hình thức";
  const titleId = datePrint ? "date-checks-title" : "appearance-checks-title";
  const router = useRouter();
  const unitKeys = new Set(checks?.flatMap(check =>
    check.status ? [] : appearanceUnits(check.kind, check).map(({ key }) => key),
  ));
  const units = appearanceUnitKeys.filter(key => unitKeys.has(key));
  const showOverall = checks?.some(check => check.status !== null);
  return (
    <section aria-labelledby={titleId} className="mx-auto mt-4 w-full max-w-4xl min-w-0 overflow-hidden rounded-md border border-gray-200 bg-white p-4 shadow-md">
      <div className="mb-4 flex items-center gap-3">
        <h2 id={titleId} className="text-sm font-semibold">{title}</h2>
        {checks && <span className="rounded-full bg-gray-200 px-3 py-1 text-sm font-semibold text-gray-700">{checks.length}</span>}
      </div>
      {!checks?.length ? (
        <p role={checks ? undefined : "alert"} className="rounded-md border border-dashed border-gray-200 p-6 text-center text-sm text-gray-600">
          {checks ? "Chưa có dữ liệu" : "Không thể tải dữ liệu"} {title.toLowerCase()}.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table aria-labelledby={titleId} className={inlineTableClass}>
            <thead>
              <tr>
                <th scope="col">Thời điểm</th>
                <th scope="col">{datePrint ? "Số ảnh" : "Dạng bào chế"}</th>
                {showOverall && <th scope="col" className="text-center">Kết quả chung</th>}
                {units.map(key => (
                  <th key={key} scope="col" className="text-center">Đơn vị {appearanceUnitKeys.indexOf(key) + 1}</th>
                ))}
                <th scope="col">Người nhập</th>
              </tr>
            </thead>
            <tbody>
              {checks.map(check => {
                const href = `${orderHref}&appearanceCheck=${check.id}`;
                return (
                  <tr key={check.id} className="cursor-pointer" onClick={event => {
                    if (event.target instanceof Element && !event.target.closest("a")) router.push(href);
                  }}>
                    <td className="whitespace-nowrap">
                      <Link href={href} aria-label={`Xem chi tiết ${title.toLowerCase()} #${check.id}`} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-blue-600">
                        <time dateTime={check.created_at}>{dateTime.format(new Date(check.created_at))}</time>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{datePrint ? check.photos.length : appearanceKinds[check.kind].label}</td>
                    {showOverall && <td className="whitespace-nowrap text-center"><Result value={check.status} /></td>}
                    {units.map(key => (
                      <td key={key} className="whitespace-nowrap text-center"><Result value={check[key]} /></td>
                    ))}
                    <td className="min-w-24 max-w-44 wrap-anywhere">{check.checker_name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
