"use client";

import * as Dropdown from "@radix-ui/react-dropdown-menu";
import { ArrowDown, ArrowUp, Copy, EllipsisVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { AlertDialog } from "radix-ui";
import { Fragment, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { MixingActivityStage, MixingActivityStep, MixingStageOperation, MixingStageStepMutation } from "@/lib/mixing-activity-templates";
import { uuid } from "@/lib/uuid";
import { addMixingStageStep, changeMixingStage, changeMixingStageStep } from "./actions";

type Editor = { stage?: MixingActivityStage; before?: MixingActivityStage };
type StepEditor = { stageId: number; step?: MixingActivityStep };
type DeleteTarget = { stage: MixingActivityStage; step?: MixingActivityStep };
const menuItem = "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-highlighted:bg-gray-100 data-disabled:pointer-events-none data-disabled:opacity-40";
const cancelButton = "h-8 border border-gray-300 bg-white text-gray-700 hover:bg-gray-50";
const field = "h-8 rounded-sm border-black px-2";
const addButton = "absolute z-10 size-6 rounded-full border border-blue-500 bg-white p-0 text-blue-600 opacity-30 shadow-sm hover:bg-blue-50 hover:opacity-100 focus-visible:opacity-100 disabled:opacity-10 has-[>svg]:px-0";
const headingCell = "h-20 border border-black px-1 py-2 text-center align-middle font-sans text-sm font-semibold leading-tight wrap-anywhere sm:px-2 sm:text-base sm:leading-6";
const stageSuccess = {
  create: "Đã thêm giai đoạn.",
  update: "Đã cập nhật giai đoạn.",
  delete: "Đã xoá giai đoạn.",
  move: "Đã thay đổi thứ tự giai đoạn.",
  duplicate: "Đã nhân bản giai đoạn.",
};
const stepSuccess = {
  update: "Đã cập nhật bước tiến hành.",
  delete: "Đã xóa bước tiến hành.",
  move: "Đã thay đổi thứ tự bước tiến hành.",
  duplicate: "Đã nhân bản bước ngay phía dưới.",
};

function focusWithoutScrolling(field: HTMLElement | null) {
  field?.focus({ preventScroll: true });
}

function RowMenu({ label, disabled, focusTransferred, children }: {
  label: string;
  disabled: boolean;
  focusTransferred: boolean;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Dropdown.Root modal={false}>
      <Dropdown.Trigger asChild>
        <Button ref={trigger} type="button" disabled={disabled} aria-label={label}
          className="size-7 shrink-0 bg-transparent p-0 text-gray-700 hover:bg-gray-100 has-[>svg]:px-0">
          <EllipsisVertical aria-hidden="true" className="size-4" />
        </Button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="end" sideOffset={4} className="z-30 min-w-44 rounded-md border border-gray-200 bg-white p-1 font-sans text-gray-900 shadow-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (!focusTransferred) focusWithoutScrolling(trigger.current);
          }}>
          {children}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

export function MixingActivityStageTable({ itemId, templateId, stages: initialStages }: {
  itemId: number;
  templateId: number;
  stages: MixingActivityStage[];
}) {
  const [updated, setUpdated] = useState<{ base: MixingActivityStage[]; stages: MixingActivityStage[] } | null>(null);
  const stages = updated?.base === initialStages ? updated.stages : initialStages;
  const [editor, setEditor] = useState<Editor | null>(null);
  const [stepEditor, setStepEditor] = useState<StepEditor | null>(null);
  const [deleting, setDeleting] = useState<DeleteTarget | null>(null);
  const [pending, startTransition] = useTransition();
  const submission = useRef<string | null>(null);
  const inFlight = useRef(false);
  const editing = editor !== null || stepEditor !== null;

  function perform(request: () => Promise<string | MixingActivityStage[] | null>, success: string, done?: () => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    startTransition(async () => {
      try {
        const result = await request();
        if (typeof result === "string") toast.error(result);
        else {
          if (result) setUpdated({ base: initialStages, stages: result });
          else setUpdated(null);
          toast.success(success);
          done?.();
        }
      } catch {
        toast.error("Không thể lưu thay đổi biểu mẫu. Vui lòng thử lại.");
      } finally {
        inFlight.current = false;
      }
    });
  }

  function run(operation: MixingStageOperation, done?: () => void) {
    perform(() => changeMixingStage(itemId, templateId, operation), stageSuccess[operation.operation], done);
  }

  function runStep(stageId: number, operation: MixingStageStepMutation, done?: () => void) {
    perform(() => changeMixingStageStep(itemId, templateId, stageId, operation), stepSuccess[operation.operation], done);
  }

  function startEditing(next: Editor) {
    submission.current = null;
    setEditor(next);
  }

  function save(event: FormEvent<HTMLFormElement>, current: Editor) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const stage_name = String(fields.get("stage_name") ?? "").trim();
    if (!stage_name) {
      toast.error("Vui lòng nhập tên giai đoạn.");
      return;
    }
    submission.current ??= uuid();
    const operation: MixingStageOperation = current.stage
      ? { operation: "update", stage_id: current.stage.id, stage_name, stage_order: Number(fields.get("stage_order")) }
      : { operation: "create", stage_name, before_id: current.before?.id, submission_id: submission.current };
    run(operation, () => setEditor(null));
  }

  function renderEditor(current: Editor) {
    const order = current.stage?.stage_order ?? current.before?.stage_order ?? stages.length + 1;
    return (
      <tr>
        <td colSpan={3} className="h-11 border border-black bg-blue-50/40 px-2 py-1 align-middle">
          <form className="flex flex-wrap items-center gap-2" onSubmit={(event) => save(event, current)}
            onChange={() => { submission.current = null; }}
            onKeyDown={(event) => { if (event.key === "Escape" && !pending) { event.preventDefault(); setEditor(null); } }}>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-medium">Giai đoạn</span>
              <Input className={`${field} w-16 text-center read-only:bg-gray-100`} type="number" name="stage_order" aria-label="Thứ tự giai đoạn"
                min={1} max={current.stage ? stages.length : undefined} step={1} inputMode="numeric" defaultValue={order} readOnly={!current.stage} disabled={pending} required />
              <span aria-hidden="true" className="font-medium">:</span>
            </div>
            <Input className={`${field} min-w-28 flex-1`} name="stage_name" aria-label="Tên giai đoạn" placeholder="Nhập tên giai đoạn"
              ref={focusWithoutScrolling} defaultValue={current.stage?.stage_name} maxLength={255} disabled={pending} required />
            <div className="ml-auto flex shrink-0 gap-2 font-sans">
              <Button type="submit" className="h-8 text-xs" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
              <Button type="button" className={cancelButton} disabled={pending} onClick={() => setEditor(null)}>Hủy</Button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

  function move(stage: MixingActivityStage, target: MixingActivityStage, direction: "up" | "down") {
    run({ operation: "move", stage_id: stage.id, target_id: target.id, direction });
  }

  function startStepEditor(stageId: number, step?: MixingActivityStep) {
    submission.current = null;
    setStepEditor({ stageId, step });
  }

  function closeStepEditor() {
    setStepEditor(null);
  }

  function saveStep(event: FormEvent<HTMLFormElement>, stageId: number, step?: MixingActivityStep) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const step_name = String(fields.get("step_name") ?? "").trim();
    if (!step_name) {
      toast.error("Vui lòng nhập tên bước.");
      return;
    }
    if (step) {
      runStep(stageId, { operation: "update", step_id: step.id, step_name, step_order: Number(fields.get("step_order")) }, closeStepEditor);
      return;
    }
    submission.current ??= uuid();
    fields.set("submission_id", submission.current);
    perform(() => addMixingStageStep(itemId, templateId, stageId, fields), "Đã thêm bước tiến hành.", closeStepEditor);
  }

  function renderStepEditor(stage: MixingActivityStage, step?: MixingActivityStep) {
    return (
      <tr key={step?.id}>
        <td colSpan={3} className="h-11 border border-black bg-amber-50/50 px-2 py-1 align-middle">
          <form className="flex flex-wrap items-start gap-2" onSubmit={(event) => saveStep(event, stage.id, step)}
            onChange={() => { submission.current = null; }}
            onKeyDown={(event) => { if (event.key === "Escape" && !pending) { event.preventDefault(); closeStepEditor(); } }}>
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-medium">Bước</span>
              <Input className={`${field} w-16 text-center`} type="number" name="step_order" aria-label="Thứ tự bước" min={1}
                max={2_147_483_647} step={1} inputMode="numeric" defaultValue={step?.step_order ?? (stage.steps.at(-1)?.step_order ?? 0) + 1} disabled={pending} required />
              <span aria-hidden="true" className="font-medium">:</span>
            </div>
            <Textarea className="min-h-8 min-w-28 flex-1 resize-y rounded-sm border-black px-2 py-1 leading-6"
              name="step_name" aria-label="Tên bước" placeholder="Nhập tên bước" ref={focusWithoutScrolling} defaultValue={step?.step_name} rows={1} maxLength={255} disabled={pending} required />
            <div className="ml-auto flex shrink-0 gap-2 font-sans">
              <Button type="submit" className="h-8 text-xs" disabled={pending}>{pending ? "Đang lưu…" : "Lưu"}</Button>
              <Button type="button" className={cancelButton} disabled={pending} onClick={closeStepEditor}>Hủy</Button>
            </div>
          </form>
        </td>
      </tr>
    );
  }

  function confirmDelete() {
    if (!deleting) return;
    const { stage, step } = deleting;
    const close = () => setDeleting(null);
    if (step) runStep(stage.id, { operation: "delete", step_id: step.id }, close);
    else run({ operation: "delete", stage_id: stage.id }, close);
  }

  return (
    <>
      <div className="relative mt-6 pb-3">
        <table aria-label="Các giai đoạn pha chế" className="w-full table-fixed border-collapse border border-black font-serif">
          <colgroup><col className="w-3/5" /><col className="w-1/5" /><col className="w-1/5" /></colgroup>
          <thead>
            <tr>
              <th scope="col" className={headingCell}>Bước tiến hành</th>
              <th scope="col" className={headingCell}>Hình ảnh</th>
              <th scope="col" className={headingCell}>Người<br />thực hiện</th>
            </tr>
          </thead>
          <tbody>
            {stages.map((stage, index) => (
              <Fragment key={stage.id}>
                {editor?.before?.id === stage.id && renderEditor(editor)}
                {editor?.stage?.id === stage.id ? renderEditor(editor) : (
                  <tr>
                    <td colSpan={3} className="h-8 border border-black px-2 py-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 wrap-anywhere font-medium">Giai đoạn {stage.stage_order}: {stage.stage_name}</span>
                        <RowMenu label={`Thao tác giai đoạn ${stage.stage_order}`} disabled={pending || editing} focusTransferred={editing || deleting !== null}>
                          <Dropdown.Item className={menuItem} onSelect={() => startStepEditor(stage.id)}><Plus aria-hidden="true" size={16} /> Thêm bước</Dropdown.Item>
                          <Dropdown.Item className={menuItem} onSelect={() => run({ operation: "duplicate", stage_id: stage.id, submission_id: uuid() })}><Copy aria-hidden="true" size={16} /> Nhân bản</Dropdown.Item>
                          <Dropdown.Item className={menuItem} disabled={index === 0} onSelect={() => move(stage, stages[index - 1], "up")}><ArrowUp aria-hidden="true" size={16} /> Di chuyển lên trên</Dropdown.Item>
                          <Dropdown.Item className={menuItem} disabled={index === stages.length - 1} onSelect={() => move(stage, stages[index + 1], "down")}><ArrowDown aria-hidden="true" size={16} /> Di chuyển xuống dưới</Dropdown.Item>
                          <Dropdown.Item className={menuItem} onSelect={() => startEditing({ stage })}><Pencil aria-hidden="true" size={16} /> Sửa</Dropdown.Item>
                          <Dropdown.Item className={`${menuItem} text-red-700`} onSelect={() => setDeleting({ stage })}><Trash2 aria-hidden="true" size={16} /> Xóa</Dropdown.Item>
                        </RowMenu>
                      </div>
                    </td>
                  </tr>
                )}
                {stepEditor?.stageId === stage.id && !stepEditor.step && renderStepEditor(stage)}
                {stage.steps.map((step, stepIndex) => stepEditor?.step?.id === step.id ? renderStepEditor(stage, step) : (
                  <tr key={step.id}>
                    <td className="border border-black px-2 py-1.5 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 whitespace-pre-wrap wrap-anywhere">Bước {step.step_order}: {step.step_name}</span>
                        <RowMenu label={`Thao tác bước ${step.step_order}, giai đoạn ${stage.stage_order}`} disabled={pending || editing} focusTransferred={editing || deleting !== null}>
                          <Dropdown.Item className={menuItem} onSelect={() => runStep(stage.id, { operation: "duplicate", step_id: step.id, submission_id: uuid() })}><Copy aria-hidden="true" size={16} /> Nhân bản</Dropdown.Item>
                          <Dropdown.Item className={menuItem} disabled={stepIndex === 0}
                            onSelect={() => runStep(stage.id, { operation: "move", step_id: step.id, target_id: stage.steps[stepIndex - 1].id, direction: "up" })}><ArrowUp aria-hidden="true" size={16} /> Di chuyển lên trên</Dropdown.Item>
                          <Dropdown.Item className={menuItem} disabled={stepIndex === stage.steps.length - 1}
                            onSelect={() => runStep(stage.id, { operation: "move", step_id: step.id, target_id: stage.steps[stepIndex + 1].id, direction: "down" })}><ArrowDown aria-hidden="true" size={16} /> Di chuyển xuống dưới</Dropdown.Item>
                          <Dropdown.Item className={menuItem} onSelect={() => startStepEditor(stage.id, step)}><Pencil aria-hidden="true" size={16} /> Sửa</Dropdown.Item>
                          <Dropdown.Item className={`${menuItem} text-red-700`} onSelect={() => setDeleting({ stage, step })}><Trash2 aria-hidden="true" size={16} /> Xóa</Dropdown.Item>
                        </RowMenu>
                      </div>
                    </td>
                    <td className="border border-black" />
                    <td className="border border-black" />
                  </tr>
                ))}
                {index + 1 < stages.length && !editing && (
                  <tr className="h-0"><td colSpan={3} className="relative h-0 p-0">
                    <Button type="button" disabled={pending} title={`Thêm giai đoạn trước giai đoạn ${index + 2}`} aria-label={`Thêm giai đoạn trước giai đoạn ${index + 2}`}
                      onClick={() => startEditing({ before: stages[index + 1] })}
                      className={`${addButton} -top-3 -left-3`}>
                      <Plus aria-hidden="true" className="size-4" />
                    </Button>
                  </td></tr>
                )}
              </Fragment>
            ))}
            {editor && !editor.stage && !editor.before && renderEditor(editor)}
            {!stages.length && !editor && <tr><td colSpan={3} className="border border-black p-3 text-center text-sm italic text-gray-600">Chưa có giai đoạn pha chế</td></tr>}
          </tbody>
        </table>
        <Button type="button" disabled={pending || editing} onClick={() => startEditing({})} className={`${addButton} bottom-0 -left-3`}
          title="Thêm giai đoạn pha chế" aria-label="Thêm giai đoạn pha chế">
          <Plus aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <AlertDialog.Root open={deleting !== null} onOpenChange={(open) => { if (!open && !pending) setDeleting(null); }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="fixed inset-0 z-40 bg-black/45" />
          <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%_-_2rem)] max-w-md -translate-1/2 rounded-lg border border-gray-200 bg-white p-6 shadow-lg">
            <AlertDialog.Title className="text-lg font-semibold">{deleting?.step ? "Xóa bước pha chế" : "Xóa giai đoạn pha chế"}</AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm text-gray-600">
              {deleting?.step ? <>Xác nhận xóa bước {deleting.step.step_order}: <strong>{deleting.step.step_name}</strong>.</>
                : <>Xác nhận xóa giai đoạn {deleting?.stage.stage_order}: <strong>{deleting?.stage.stage_name}</strong>.</>}
            </AlertDialog.Description>
            <div className="mt-4 flex justify-end gap-2">
              <AlertDialog.Cancel asChild><Button disabled={pending} className={cancelButton}>Hủy</Button></AlertDialog.Cancel>
              <Button type="button" disabled={pending} className="h-8 bg-red-700 hover:bg-red-800"
                onClick={confirmDelete}>
                {pending ? "Đang xóa…" : "Xóa"}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  );
}
